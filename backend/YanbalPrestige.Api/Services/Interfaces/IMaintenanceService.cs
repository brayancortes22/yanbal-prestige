namespace YanbalPrestige.Api.Services.Interfaces;

public record MaintenanceStatusSnapshot(
    bool Active,
    string Message,
    DateTime? EstimatedReturnAt,
    string? UpdatedByName,
    string? UpdatedByEmail,
    DateTime UpdatedAt
);

/// <summary>
/// Gestiona el estado global de modo mantenimiento en memoria + MySQL para
/// respuesta inmediata del middleware HTTP 503 sin latencia por consulta.
/// </summary>
public interface IMaintenanceService
{
    ValueTask<MaintenanceStatusSnapshot> GetStatusAsync(CancellationToken ct = default);
    Task<MaintenanceStatusSnapshot> SetStatusAsync(
        bool active,
        string? message,
        DateTime? estimatedReturnAt,
        string? actorId,
        string? actorName,
        string? actorEmail,
        CancellationToken ct = default
    );
}
