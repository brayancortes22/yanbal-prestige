using System.Net.Sockets;
using Microsoft.EntityFrameworkCore;
using MySql.Data.MySqlClient;

namespace YanbalPrestige.Api.Middleware;

/// <summary>
/// Manejador global de excepciones: evita respuestas HTML crudas (HTTP 500) y devuelve
/// contratos JSON uniformes, incluyendo HTTP 503 cuando MySQL no está disponible.
/// </summary>
public class GlobalExceptionMiddleware
{
    private readonly RequestDelegate _next;
    private readonly ILogger<GlobalExceptionMiddleware> _logger;
    private readonly IHostEnvironment _env;

    public GlobalExceptionMiddleware(
        RequestDelegate next,
        ILogger<GlobalExceptionMiddleware> logger,
        IHostEnvironment env)
    {
        _next = next;
        _logger = logger;
        _env = env;
    }

    public async Task InvokeAsync(HttpContext context)
    {
        try
        {
            await _next(context);
        }
        catch (OperationCanceledException) when (context.RequestAborted.IsCancellationRequested)
        {
            // Cliente abortó la conexión; no es un fallo de servidor.
        }
        catch (Exception ex)
        {
            if (context.Response.HasStarted)
            {
                _logger.LogWarning(ex, "Excepción después de iniciar la respuesta en {Path}", context.Request.Path);
                throw;
            }

            await HandleExceptionAsync(context, ex);
        }
    }

    private async Task HandleExceptionAsync(HttpContext context, Exception ex)
    {
        if (IsDatabaseUnavailable(ex))
        {
            _logger.LogError(ex, "Base de datos MySQL no disponible en {Path}", context.Request.Path);
            context.Response.StatusCode = StatusCodes.Status503ServiceUnavailable;
            context.Response.Headers.RetryAfter = "10";
            await context.Response.WriteAsJsonAsync(new
            {
                status = 503,
                databaseUnavailable = true,
                code = "DB_UNAVAILABLE",
                message = "La base de datos no está disponible temporalmente. Reintenta en unos segundos.",
            });
            return;
        }

        if (ex is DbUpdateConcurrencyException)
        {
            _logger.LogWarning(ex, "Conflicto de concurrencia en {Path}", context.Request.Path);
            context.Response.StatusCode = StatusCodes.Status409Conflict;
            await context.Response.WriteAsJsonAsync(new
            {
                status = 409,
                code = "CONCURRENCY_CONFLICT",
                message = "El registro fue modificado por otro usuario al mismo tiempo. Recarga e intenta de nuevo.",
            });
            return;
        }

        if (ex is DbUpdateException dbEx)
        {
            var (statusCode, code, message) = MapDbUpdateError(dbEx);
            _logger.LogWarning(ex, "Error de integridad SQL ({Code}) en {Path}", code, context.Request.Path);
            context.Response.StatusCode = statusCode;
            await context.Response.WriteAsJsonAsync(new { status = statusCode, code, message });
            return;
        }

        _logger.LogError(ex, "Excepción no controlada en {Path}", context.Request.Path);
        context.Response.StatusCode = StatusCodes.Status500InternalServerError;
        await context.Response.WriteAsJsonAsync(new
        {
            status = 500,
            code = "INTERNAL_ERROR",
            message = _env.IsDevelopment()
                ? $"Error interno del servidor: {ex.Message}"
                : "Ocurrió un error interno en el servidor. Intenta de nuevo en unos instantes.",
        });
    }

    private static bool IsDatabaseUnavailable(Exception ex)
    {
        for (var cur = ex; cur != null; cur = cur.InnerException)
        {
            if (cur is SocketException or TimeoutException) return true;
            if (cur is MySqlException mysqlEx && mysqlEx.Number is 1042 or 1043 or 1049 or 2002 or 2003 or 2006 or 2013 or 0)
                return true;
            if (cur is MySqlException && cur.Message.Contains("Unable to connect", StringComparison.OrdinalIgnoreCase))
                return true;
        }
        return false;
    }

    private static (int Status, string Code, string Message) MapDbUpdateError(DbUpdateException ex)
    {
        for (var cur = ex.InnerException; cur != null; cur = cur.InnerException)
        {
            if (cur is MySqlException mysqlEx)
            {
                if (mysqlEx.Number == 1062)
                    return (StatusCodes.Status409Conflict, "DUPLICATE_KEY", "Ya existe un registro con ese código o identificador único.");
                if (mysqlEx.Number is 1451 or 1452)
                    return (StatusCodes.Status409Conflict, "FOREIGN_KEY_CONSTRAINT", "No se puede completar la operación porque otros registros dependen de este dato.");
            }
        }
        return (StatusCodes.Status500InternalServerError, "DB_TRANSACTION_ERROR", "No se pudo completar la transacción en la base de datos.");
    }
}
