namespace YanbalPrestige.Api.Services.Interfaces;

public record AuditLogDto(
    long Id,
    string? ActorId,
    string ActorName,
    string? ActorEmail,
    string ActorRole,
    string Action,
    string Entity,
    string? EntityId,
    string? IpAddress,
    string? DetailsJson,
    DateTime CreatedAt
);

public interface IAuditService
{
    Task LogAsync(string? actorId, string action, string entity, string? entityId, object? details = null, string? ip = null);
    Task<(int total, List<AuditLogDto> data)> GetLogsAsync(int page = 1, int pageSize = 50, string? entity = null, string? action = null, string? query = null);
}
