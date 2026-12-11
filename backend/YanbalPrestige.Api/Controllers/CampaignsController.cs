using System.ComponentModel.DataAnnotations;
using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.OutputCaching;
using Microsoft.EntityFrameworkCore;
using YanbalPrestige.Api.Common.Security;
using YanbalPrestige.Api.Data;
using YanbalPrestige.Api.Entities;
using YanbalPrestige.Api.Services.Implementations;
using YanbalPrestige.Api.Services.Interfaces;

namespace YanbalPrestige.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class CampaignsController : ControllerBase
{
    private readonly AppDbContext _db;
    private readonly IOutputCacheStore _cache;
    private readonly IAuditService _audit;

    public CampaignsController(AppDbContext db, IOutputCacheStore cache, IAuditService audit)
    {
        _db = db;
        _cache = cache;
        _audit = audit;
    }

    public record SaveCampaignDto(
        string? Id,
        [Required, MaxLength(30)] string Code,
        [Required, MaxLength(150)] string Name,
        [MaxLength(1000)] string Description,
        DateTime StartDate,
        DateTime EndDate,
        bool IsActive = true,
        bool AutoDeactivateOnEnd = true,
        bool? ReactivatePausedProducts = null
    );

    [HttpGet]
    [AllowAnonymous]
    public async Task<IActionResult> GetAll([FromQuery] bool onlyActive = false)
    {
        var query = _db.Campaigns.AsNoTracking().AsQueryable();
        if (onlyActive) query = query.Where(c => c.IsActive);
        var list = await query.OrderByDescending(c => c.EndDate).ToListAsync();
        return Ok(list);
    }

    [HttpPost]
    [Authorize(Roles = AuthRoles.ContentManagers)]
    public async Task<IActionResult> Save([FromBody] SaveCampaignDto dto)
    {
        var colombiaNow = DateTime.UtcNow.AddHours(-5);
        var colombiaToday = colombiaNow.Date;
        var startDate = CampaignLifecycleHelper.NormalizeColombiaDateTime(dto.StartDate);
        var endDate = CampaignLifecycleHelper.NormalizeColombiaDateTime(dto.EndDate);

        if (endDate <= startDate)
            return BadRequest(new { message = "La fecha de cierre de la campaña debe ser posterior al inicio." });

        if (endDate.Date < colombiaToday || endDate <= colombiaNow)
            return BadRequest(new { message = "No se puede guardar una campaña con fecha de cierre en el pasado." });

        if (string.IsNullOrWhiteSpace(dto.Id) && startDate.Date < colombiaToday)
            return BadRequest(new { message = "Una campaña nueva no puede iniciar en una fecha anterior a hoy." });

        var cleanCode = dto.Code.Trim().ToUpperInvariant();
        Campaign? entity = null;
        if (!string.IsNullOrWhiteSpace(dto.Id))
            entity = await _db.Campaigns.FirstOrDefaultAsync(c => c.Id == dto.Id);

        var reactivatedCount = 0;

        if (entity == null)
        {
            if (await _db.Campaigns.AnyAsync(c => c.Code == cleanCode))
                return Conflict(new { message = $"Ya existe una campaña con el código {cleanCode}." });

            entity = new Campaign
            {
                Id = string.IsNullOrWhiteSpace(dto.Id) ? $"camp-{cleanCode.ToLowerInvariant()}" : dto.Id.Trim(),
                Code = cleanCode,
                Name = dto.Name.Trim(),
                Description = dto.Description?.Trim() ?? string.Empty,
                StartDate = startDate,
                EndDate = endDate,
                IsActive = dto.IsActive,
                AutoDeactivateOnEnd = dto.AutoDeactivateOnEnd,
                CreatedAt = DateTime.UtcNow,
                UpdatedAt = DateTime.UtcNow
            };
            await _db.Campaigns.AddAsync(entity);
        }
        else
        {
            var wasInactiveOrDue = !entity.IsActive || entity.EndDate <= colombiaNow;
            var extendedFromPast = entity.EndDate <= colombiaNow && endDate > entity.EndDate;
            var latestLifecycleType = await _db.Notifications.AsNoTracking()
                .Where(n => n.ReferenceId == entity.Id &&
                    (n.Type == "campana_vencida" || n.Type == "campana_reactivada"))
                .OrderByDescending(n => n.CreatedAt)
                .Select(n => n.Type)
                .FirstOrDefaultAsync(HttpContext.RequestAborted);
            var hadUnclosedExpire = latestLifecycleType == "campana_vencida";

            entity.Code = cleanCode;
            entity.Name = dto.Name.Trim();
            entity.Description = dto.Description?.Trim() ?? string.Empty;
            entity.StartDate = startDate;
            entity.EndDate = endDate;
            entity.IsActive = dto.IsActive || extendedFromPast;
            entity.AutoDeactivateOnEnd = dto.AutoDeactivateOnEnd;
            entity.UpdatedAt = DateTime.UtcNow;

            var shouldReactivate =
                dto.ReactivatePausedProducts == true ||
                (dto.ReactivatePausedProducts != false && (wasInactiveOrDue || hadUnclosedExpire));

            reactivatedCount = await CampaignLifecycleHelper.ReactivateCampaignProductsAsync(
                _db,
                entity,
                shouldReactivate,
                HttpContext.RequestAborted);
        }

        await _db.SaveChangesAsync();
        entity.ReactivatedProductsCount = reactivatedCount;
        await _cache.EvictByTagAsync("catalog", HttpContext.RequestAborted);
        var actor = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? "admin";
        await _audit.LogAsync(actor, "GUARDAR_CAMPANA", "campanas", entity.Id,
            new { entity.Code, entity.EndDate, reactivatedProducts = reactivatedCount },
            HttpContext.Connection.RemoteIpAddress?.ToString());

        return Ok(entity);
    }

    [HttpPost("expire-due")]
    [Authorize(Roles = AuthRoles.ContentManagers)]
    public async Task<IActionResult> ExpireDue()
    {
        var (expired, deactivated) = await CampaignLifecycleHelper.ExpireDueCampaignsAsync(_db, _cache, HttpContext.RequestAborted);
        return Ok(new { expiredCampaigns = expired, deactivatedProducts = deactivated });
    }
}
