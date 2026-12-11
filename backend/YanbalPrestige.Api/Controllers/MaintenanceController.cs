using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.OutputCaching;
using Microsoft.EntityFrameworkCore;
using YanbalPrestige.Api.Common.Security;
using YanbalPrestige.Api.Data;
using YanbalPrestige.Api.Services.Implementations;
using YanbalPrestige.Api.Services.Interfaces;

namespace YanbalPrestige.Api.Controllers;

public record MaintenanceToggleRequest(bool Active, string? Message, DateTime? EstimatedReturnAt);

/// <summary>
/// Diagnóstico técnico y control de ventana de mantenimiento:
/// salud de MySQL, inventario en riesgo, respaldos e interruptor exclusivo del rol Developer.
/// </summary>
[ApiController]
[Route("api/[controller]")]
public class MaintenanceController : ControllerBase
{
    private readonly AppDbContext _db;
    private readonly IOutputCacheStore _cache;
    private readonly IWebHostEnvironment _env;
    private readonly IMaintenanceService _maintenance;
    private readonly IAuditService _audit;
    private readonly ITelemetryService _telemetry;

    public MaintenanceController(
        AppDbContext db,
        IOutputCacheStore cache,
        IWebHostEnvironment env,
        IMaintenanceService maintenance,
        IAuditService audit,
        ITelemetryService telemetry)
    {
        _db = db;
        _cache = cache;
        _env = env;
        _maintenance = maintenance;
        _audit = audit;
        _telemetry = telemetry;
    }

    [HttpGet("status")]
    [AllowAnonymous]
    public async Task<IActionResult> GetMaintenanceStatus()
    {
        var snap = await _maintenance.GetStatusAsync(HttpContext.RequestAborted);
        return Ok(new
        {
            active = snap.Active,
            message = snap.Message,
            estimatedReturnAt = snap.EstimatedReturnAt,
            updatedByName = snap.UpdatedByName,
            updatedByEmail = snap.UpdatedByEmail,
            updatedAt = snap.UpdatedAt,
        });
    }

    [HttpPut("toggle")]
    [Authorize(Roles = AuthRoles.Developer)]
    public async Task<IActionResult> ToggleMaintenance([FromBody] MaintenanceToggleRequest request)
    {
        if (request.Active && request.EstimatedReturnAt.HasValue && request.EstimatedReturnAt.Value < DateTime.UtcNow.AddMinutes(-5))
        {
            return BadRequest(new { message = "La hora estimada de retorno no puede ser anterior al momento actual." });
        }

        var actorId = User.FindFirstValue(ClaimTypes.NameIdentifier);
        var user = string.IsNullOrWhiteSpace(actorId)
            ? null
            : await _db.Users.AsNoTracking()
                .Where(u => u.Id == actorId)
                .Select(u => new { u.FullName, u.Email })
                .FirstOrDefaultAsync(HttpContext.RequestAborted);

        var snap = await _maintenance.SetStatusAsync(
            request.Active,
            request.Message,
            request.EstimatedReturnAt,
            actorId,
            user?.FullName ?? "Desarrollador",
            user?.Email,
            HttpContext.RequestAborted
        );

        await _cache.EvictByTagAsync("catalog", HttpContext.RequestAborted);

        var ip = HttpContext.Connection.RemoteIpAddress?.ToString();
        var actionName = snap.Active ? "MODO_MANTENIMIENTO_ACTIVADO" : "MODO_MANTENIMIENTO_DESACTIVADO";
        await _audit.LogAsync(actorId, actionName, "configuracion_mantenimiento", "1", new { snap.Message, snap.EstimatedReturnAt }, ip);
        await _telemetry.RecordServerEventAsync(
            actorId,
            "maintenance",
            snap.Active ? "warning" : "info",
            "/admin/mantenimiento",
            actionName,
            snap.Message,
            ip,
            HttpContext.RequestAborted
        );

        return Ok(new
        {
            active = snap.Active,
            message = snap.Message,
            estimatedReturnAt = snap.EstimatedReturnAt,
            updatedByName = snap.UpdatedByName,
            updatedByEmail = snap.UpdatedByEmail,
            updatedAt = snap.UpdatedAt,
        });
    }

    [HttpGet("health-summary")]
    [Authorize(Roles = AuthRoles.Owners)]
    public async Task<IActionResult> GetHealthSummary()
    {
        var backupDir = Path.Combine(AppContext.BaseDirectory, "backups");
        var backups = Directory.Exists(backupDir)
            ? Directory.GetFiles(backupDir, "*.sql")
                .Select(f => new FileInfo(f))
                .OrderByDescending(f => f.LastWriteTimeUtc)
                .Take(5)
                .Select(f => new { name = f.Name, sizeKb = Math.Round(f.Length / 1024.0, 1), updatedAt = f.LastWriteTimeUtc })
                .ToList<object>()
            : new List<object>();

        var dbOk = await _db.Database.CanConnectAsync(HttpContext.RequestAborted);
        if (!dbOk)
        {
            return Ok(new
            {
                status = "degraded",
                environment = _env.EnvironmentName,
                serverTimeUtc = DateTime.UtcNow,
                colombiaTime = DateTime.UtcNow.AddHours(-5),
                databaseConnected = false,
                metrics = new
                {
                    totalProducts = 0,
                    activeProducts = 0,
                    outOfStock = 0,
                    lowStock = 0,
                    activeCampaigns = 0,
                    activeZones = 0,
                    totalUsers = 0,
                    totalOrders = 0
                },
                backups
            });
        }

        var totalProducts = await _db.Products.CountAsync(HttpContext.RequestAborted);
        var activeProducts = await _db.Products.CountAsync(p => p.IsActive, HttpContext.RequestAborted);
        var outOfStock = await _db.Products.CountAsync(p => p.IsActive && p.Stock != null && p.Stock <= 0, HttpContext.RequestAborted);
        var lowStock = await _db.Products.CountAsync(p => p.IsActive && p.Stock != null && p.Stock > 0 && p.Stock <= p.MinStockAlert, HttpContext.RequestAborted);
        var activeCampaigns = await _db.Campaigns.CountAsync(c => c.IsActive, HttpContext.RequestAborted);
        var activeZones = await _db.CoverageZones.CountAsync(z => z.IsActive, HttpContext.RequestAborted);
        var totalUsers = await _db.Users.CountAsync(u => u.IsActive, HttpContext.RequestAborted);
        var totalOrders = await _db.Orders.CountAsync(HttpContext.RequestAborted);

        return Ok(new
        {
            status = "healthy",
            environment = _env.EnvironmentName,
            serverTimeUtc = DateTime.UtcNow,
            colombiaTime = DateTime.UtcNow.AddHours(-5),
            databaseConnected = true,
            metrics = new
            {
                totalProducts,
                activeProducts,
                outOfStock,
                lowStock,
                activeCampaigns,
                activeZones,
                totalUsers,
                totalOrders
            },
            backups
        });
    }

    [HttpPost("run-campaign-check")]
    [Authorize(Roles = AuthRoles.Owners)]
    public async Task<IActionResult> RunCampaignCheck()
    {
        var (expired, deactivated) = await CampaignLifecycleHelper.ExpireDueCampaignsAsync(_db, _cache, HttpContext.RequestAborted);
        return Ok(new { expiredCampaigns = expired, deactivatedProducts = deactivated });
    }
}
