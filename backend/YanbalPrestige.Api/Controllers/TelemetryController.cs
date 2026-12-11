using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using YanbalPrestige.Api.Common.Security;
using YanbalPrestige.Api.Services.Interfaces;

namespace YanbalPrestige.Api.Controllers;

public record TelemetryBatchRequest(List<TelemetryEventInput>? Events);

[ApiController]
[Route("api/[controller]")]
public class TelemetryController : ControllerBase
{
    private readonly ITelemetryService _telemetry;
    private readonly IAuditService _audit;

    public TelemetryController(ITelemetryService telemetry, IAuditService audit)
    {
        _telemetry = telemetry;
        _audit = audit;
    }

    /// <summary>
    /// Registra eventos de navegación, descargas, facturas, publicaciones y errores JS/API.
    /// Extrae el usuario real del JWT si existe; nunca confía en identidad enviada por el cliente.
    /// </summary>
    [HttpPost("events")]
    [AllowAnonymous]
    [EnableRateLimiting("TelemetryLimiter")]
    public async Task<IActionResult> PostEvents([FromBody] TelemetryBatchRequest? request)
    {
        var events = request?.Events;
        if (events == null || events.Count == 0)
            return Ok(new { recorded = 0 });

        var actorId = User.FindFirstValue(ClaimTypes.NameIdentifier);
        var ip = HttpContext.Connection.RemoteIpAddress?.ToString();
        var userAgent = Request.Headers.UserAgent.ToString();

        var count = await _telemetry.IngestBatchAsync(
            events,
            actorId,
            ip,
            userAgent,
            HttpContext.RequestAborted
        );
        return Ok(new { recorded = count });
    }

    [HttpGet("logs")]
    [Authorize(Roles = AuthRoles.Owners)]
    public async Task<IActionResult> GetLogs(
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 50,
        [FromQuery] string? category = null,
        [FromQuery] string? severity = null,
        [FromQuery] string? role = null,
        [FromQuery] string? q = null)
    {
        var (total, items, summary) = await _telemetry.GetLogsAsync(
            page, pageSize, category, severity, role, q, HttpContext.RequestAborted
        );
        return Ok(new { total, page, pageSize, summary, data = items });
    }

    [HttpDelete("purge")]
    [Authorize(Roles = AuthRoles.Developer)]
    public async Task<IActionResult> PurgeOldLogs([FromQuery] int daysOlderThan = 30)
    {
        var deleted = await _telemetry.PurgeOlderThanDaysAsync(daysOlderThan, HttpContext.RequestAborted);
        var actorId = User.FindFirstValue(ClaimTypes.NameIdentifier);
        var ip = HttpContext.Connection.RemoteIpAddress?.ToString();
        await _audit.LogAsync(actorId, "PURGAR_TELEMETRIA", "registro_actividad_usuarios", null, new { daysOlderThan, deleted }, ip);
        return Ok(new { deleted, daysOlderThan });
    }

    [HttpDelete("errors")]
    [Authorize(Roles = AuthRoles.Developer)]
    public async Task<IActionResult> PurgeResolvedErrors()
    {
        var deleted = await _telemetry.PurgeErrorsAsync(HttpContext.RequestAborted);
        var actorId = User.FindFirstValue(ClaimTypes.NameIdentifier);
        var ip = HttpContext.Connection.RemoteIpAddress?.ToString();
        await _audit.LogAsync(actorId, "DEPURAR_ERRORES_TELEMETRIA", "registro_actividad_usuarios", null, new { deleted }, ip);
        return Ok(new { deleted });
    }
}
