using YanbalPrestige.Api.Common.Security;
using YanbalPrestige.Api.Services.Interfaces;

namespace YanbalPrestige.Api.Middleware;

/// <summary>
/// Cortacircuitos operativo activado por el rol Developer: bloquea peticiones públicas
/// y operativas con HTTP 503 cuando hay mantenimiento en curso, conservando siempre el acceso
/// completo del Desarrollador, autenticación y consulta de estado.
/// </summary>
public class MaintenanceModeMiddleware
{
    private readonly RequestDelegate _next;

    private static readonly string[] ExemptPrefixes =
    {
        "/health",
        "/uploads",
        "/openapi",
        "/api/Auth/login",
        "/api/Auth/me",
        "/api/Auth/request-pin",
        "/api/Auth/reset-password",
        "/api/Maintenance/status",
        "/api/Maintenance/toggle",
        "/api/Telemetry/events",
    };

    public MaintenanceModeMiddleware(RequestDelegate next)
    {
        _next = next;
    }

    public async Task InvokeAsync(HttpContext context, IMaintenanceService maintenanceService)
    {
        if (HttpMethods.IsOptions(context.Request.Method))
        {
            await _next(context);
            return;
        }

        var path = context.Request.Path;
        if (ExemptPrefixes.Any(prefix => path.StartsWithSegments(prefix, StringComparison.OrdinalIgnoreCase)))
        {
            await _next(context);
            return;
        }

        var snapshot = await maintenanceService.GetStatusAsync(context.RequestAborted);
        if (!snapshot.Active || context.User.IsInRole(AuthRoles.Developer))
        {
            await _next(context);
            return;
        }

        context.Response.StatusCode = StatusCodes.Status503ServiceUnavailable;
        context.Response.Headers.RetryAfter = "300";
        await context.Response.WriteAsJsonAsync(new
        {
            maintenance = true,
            message = snapshot.Message,
            estimatedReturnAt = snapshot.EstimatedReturnAt,
            updatedAt = snapshot.UpdatedAt,
        });
    }
}
