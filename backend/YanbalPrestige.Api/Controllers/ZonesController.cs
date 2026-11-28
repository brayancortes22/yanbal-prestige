using System.ComponentModel.DataAnnotations;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using YanbalPrestige.Api.Common.Security;
using YanbalPrestige.Api.Data;
using YanbalPrestige.Api.Entities;

namespace YanbalPrestige.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class ZonesController : ControllerBase
{
    private readonly AppDbContext _db;

    public ZonesController(AppDbContext db)
    {
        _db = db;
    }

    public record SaveZoneDto(
        string? Id,
        [Required, MaxLength(100)] string Name,
        [Required, MaxLength(100)] string City,
        [MaxLength(100)] string Department = "",
        bool IsActive = true,
        int Order = 0
    );

    [HttpGet]
    [AllowAnonymous]
    public async Task<IActionResult> GetZones([FromQuery] bool onlyActive = true)
    {
        var q = _db.CoverageZones.AsNoTracking().AsQueryable();
        if (onlyActive) q = q.Where(z => z.IsActive);
        return Ok(await q.OrderBy(z => z.Order).ThenBy(z => z.Name).ToListAsync());
    }

    [HttpPost]
    [Authorize(Roles = AuthRoles.Owners)]
    public async Task<IActionResult> SaveZone([FromBody] SaveZoneDto dto)
    {
        CoverageZone? zone = null;
        if (!string.IsNullOrWhiteSpace(dto.Id))
            zone = await _db.CoverageZones.FirstOrDefaultAsync(z => z.Id == dto.Id);

        if (zone == null)
        {
            zone = new CoverageZone
            {
                Id = string.IsNullOrWhiteSpace(dto.Id) ? $"zona-{DateTimeOffset.UtcNow.ToUnixTimeMilliseconds()}" : dto.Id.Trim(),
                Name = dto.Name.Trim(),
                City = dto.City.Trim(),
                Department = dto.Department?.Trim() ?? string.Empty,
                IsActive = dto.IsActive,
                Order = dto.Order
            };
            await _db.CoverageZones.AddAsync(zone);
        }
        else
        {
            zone.Name = dto.Name.Trim();
            zone.City = dto.City.Trim();
            zone.Department = dto.Department?.Trim() ?? string.Empty;
            zone.IsActive = dto.IsActive;
            zone.Order = dto.Order;
        }

        await _db.SaveChangesAsync();
        return Ok(zone);
    }
}
