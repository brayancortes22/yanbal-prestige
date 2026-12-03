using System.ComponentModel.DataAnnotations;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using YanbalPrestige.Api.Common.Enums;
using YanbalPrestige.Api.Common.Security;
using YanbalPrestige.Api.Data;
using YanbalPrestige.Api.Entities;
using YanbalPrestige.Api.Services.Implementations;

namespace YanbalPrestige.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class ZonesController : ControllerBase
{
    private static readonly HashSet<string> AllowedZoneTypes =
        new(StringComparer.OrdinalIgnoreCase) { "urbana", "periferica", "rural", "municipio" };

    private readonly AppDbContext _db;

    public ZonesController(AppDbContext db)
    {
        _db = db;
    }

    public record SaveZoneDto(
        string? Id,
        [Required, MaxLength(100)] string Name,
        [Required, MaxLength(100)] string City,
        [MaxLength(100)] string Department = "Huila",
        [MaxLength(30)] string ZoneType = "urbana",
        [MaxLength(50)] string? ResponsibleLeaderId = null,
        [MaxLength(30)] string? FallbackWhatsapp = null,
        bool IsActive = true,
        int Order = 10
    );

    [HttpGet]
    [AllowAnonymous]
    public async Task<IActionResult> GetZones([FromQuery] bool onlyActive = true)
    {
        var q = _db.CoverageZones.AsNoTracking().AsQueryable();
        if (onlyActive) q = q.Where(z => z.IsActive);

        var zones = await q
            .OrderBy(z => z.City)
            .ThenBy(z => z.Order)
            .ThenBy(z => z.Name)
            .ToListAsync();

        var activeUsers = await _db.Users.AsNoTracking()
            .Where(u => u.IsActive && (u.Role == UserRole.Consultant || u.Role == UserRole.Leader))
            .ToListAsync();

        var validSalesIds = activeUsers
            .Where(u => ZoneOrderAssignmentHelper.HasValidWhatsapp(u.Phone))
            .Select(u => u.Id)
            .ToHashSet();

        var links = await _db.UserCoverageZones.AsNoTracking().ToListAsync();
        var countByZone = links
            .Where(l => validSalesIds.Contains(l.UserId))
            .GroupBy(l => l.ZoneId)
            .ToDictionary(g => g.Key, g => g.Count());

        return Ok(zones.Select(z => new
        {
            z.Id,
            z.Name,
            z.City,
            z.Department,
            ZoneType = string.IsNullOrWhiteSpace(z.ZoneType) ? "urbana" : z.ZoneType,
            z.ResponsibleLeaderId,
            z.FallbackWhatsapp,
            z.IsActive,
            z.LastAssignedConsultantId,
            z.Order,
            ActiveConsultantCount = countByZone.GetValueOrDefault(z.Id, 0)
        }));
    }

    [HttpPost]
    [Authorize(Roles = AuthRoles.ContentManagers)]
    public async Task<IActionResult> SaveZone([FromBody] SaveZoneDto dto)
    {
        var cleanType = string.IsNullOrWhiteSpace(dto.ZoneType) ? "urbana" : dto.ZoneType.Trim().ToLowerInvariant();
        if (!AllowedZoneTypes.Contains(cleanType))
            return BadRequest(new { message = "Tipo de zona inválido. Usa urbana, periferica, rural o municipio." });

        var cleanFallbackPhone = string.IsNullOrWhiteSpace(dto.FallbackWhatsapp) ? null : dto.FallbackWhatsapp.Trim();
        if (cleanFallbackPhone != null && !ZoneOrderAssignmentHelper.HasValidWhatsapp(cleanFallbackPhone))
            return BadRequest(new { message = "El WhatsApp de respaldo debe tener al menos 10 dígitos válidos." });

        CoverageZone? zone = null;
        if (!string.IsNullOrWhiteSpace(dto.Id))
            zone = await _db.CoverageZones.FirstOrDefaultAsync(z => z.Id == dto.Id);

        var duplicateName = await _db.CoverageZones.AsNoTracking()
            .AnyAsync(z => z.Name.ToLower() == dto.Name.Trim().ToLower() && z.Id != (zone != null ? zone.Id : ""));
        if (duplicateName)
            return Conflict(new { message = $"Ya existe un sector registrado como \"{dto.Name.Trim()}\"." });

        if (zone == null)
        {
            zone = new CoverageZone
            {
                Id = string.IsNullOrWhiteSpace(dto.Id) ? $"zona-{DateTimeOffset.UtcNow.ToUnixTimeMilliseconds()}" : dto.Id.Trim(),
                Name = dto.Name.Trim(),
                City = dto.City.Trim(),
                Department = dto.Department?.Trim() ?? "Huila",
                ZoneType = cleanType,
                ResponsibleLeaderId = string.IsNullOrWhiteSpace(dto.ResponsibleLeaderId) ? null : dto.ResponsibleLeaderId.Trim(),
                FallbackWhatsapp = cleanFallbackPhone,
                IsActive = dto.IsActive,
                Order = dto.Order
            };
            await _db.CoverageZones.AddAsync(zone);
        }
        else
        {
            zone.Name = dto.Name.Trim();
            zone.City = dto.City.Trim();
            zone.Department = dto.Department?.Trim() ?? "Huila";
            zone.ZoneType = cleanType;
            zone.ResponsibleLeaderId = string.IsNullOrWhiteSpace(dto.ResponsibleLeaderId) ? null : dto.ResponsibleLeaderId.Trim();
            zone.FallbackWhatsapp = cleanFallbackPhone;
            zone.IsActive = dto.IsActive;
            zone.Order = dto.Order;
        }

        await _db.SaveChangesAsync();
        return Ok(zone);
    }

    [HttpPatch("{id}/toggle")]
    [Authorize(Roles = AuthRoles.ContentManagers)]
    public async Task<IActionResult> ToggleZone(string id)
    {
        var zone = await _db.CoverageZones.FirstOrDefaultAsync(z => z.Id == id);
        if (zone == null) return NotFound(new { message = "Sector de cobertura no encontrado." });

        zone.IsActive = !zone.IsActive;
        await _db.SaveChangesAsync();
        return Ok(new { success = true, zone.Id, zone.IsActive });
    }

    [HttpDelete("{id}")]
    [Authorize(Roles = AuthRoles.Owners)]
    public async Task<IActionResult> DeleteZone(string id)
    {
        var zone = await _db.CoverageZones.FirstOrDefaultAsync(z => z.Id == id);
        if (zone == null) return NotFound(new { message = "Sector de cobertura no encontrado." });

        var links = await _db.UserCoverageZones.Where(uz => uz.ZoneId == id).ToListAsync();
        if (links.Count > 0) _db.UserCoverageZones.RemoveRange(links);

        _db.CoverageZones.Remove(zone);
        await _db.SaveChangesAsync();
        return Ok(new { success = true });
    }
}
