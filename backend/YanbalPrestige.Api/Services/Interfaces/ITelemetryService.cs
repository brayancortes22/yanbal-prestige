using YanbalPrestige.Api.Entities;

namespace YanbalPrestige.Api.Services.Interfaces;

public record TelemetryEventInput(
    string? SessionId,
    string? Category,
    string? Severity,
    string? Route,
    string? ActionName,
    string? Detail,
    string? MetadataJson
);

public record TelemetrySummaryDto(
    int Total24h,
    int Errors24h,
    int UniqueSessions24h,
    int Downloads24h,
    int Invoices24h,
    int Publications24h
);

public interface ITelemetryService
{
    Task<int> IngestBatchAsync(
        IEnumerable<TelemetryEventInput> events,
        string? actorId,
        string? ipAddress,
        string? userAgent,
        CancellationToken ct = default
    );

    Task RecordServerEventAsync(
        string? actorId,
        string category,
        string severity,
        string route,
        string actionName,
        string? detail,
        string? ipAddress = null,
        CancellationToken ct = default
    );

    Task<(int total, List<ActivityLog> items, TelemetrySummaryDto summary)> GetLogsAsync(
        int page = 1,
        int pageSize = 50,
        string? category = null,
        string? severity = null,
        string? role = null,
        string? query = null,
        CancellationToken ct = default
    );

    Task<int> PurgeOlderThanDaysAsync(int daysOlderThan = 30, CancellationToken ct = default);
    Task<int> PurgeErrorsAsync(CancellationToken ct = default);
}
