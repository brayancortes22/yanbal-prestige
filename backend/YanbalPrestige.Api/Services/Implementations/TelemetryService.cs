using System.Text.RegularExpressions;
using Microsoft.EntityFrameworkCore;
using YanbalPrestige.Api.Common.Enums;
using YanbalPrestige.Api.Data;
using YanbalPrestige.Api.Entities;
using YanbalPrestige.Api.Services.Interfaces;

namespace YanbalPrestige.Api.Services.Implementations;

public partial class TelemetryService : ITelemetryService
{
    private static readonly HashSet<string> AllowedCategories = new(StringComparer.OrdinalIgnoreCase)
    {
        "navigation", "action", "download", "invoice", "publish", "js_error", "api_error", "maintenance"
    };

    private static readonly HashSet<string> AllowedSeverities = new(StringComparer.OrdinalIgnoreCase)
    {
        "info", "warning", "error", "critical"
    };

    private readonly AppDbContext _db;
    private readonly ILogger<TelemetryService> _logger;

    public TelemetryService(AppDbContext db, ILogger<TelemetryService> logger)
    {
        _db = db;
        _logger = logger;
    }

    public async Task<int> IngestBatchAsync(
        IEnumerable<TelemetryEventInput> events,
        string? actorId,
        string? ipAddress,
        string? userAgent,
        CancellationToken ct = default)
    {
        var list = events.Take(25).ToList();
        if (list.Count == 0) return 0;

        var actor = await ResolveActorAsync(actorId, ct);
        var cleanIp = Truncate(ipAddress, 45);
        var cleanUa = Truncate(userAgent, 220);
        var now = DateTime.UtcNow;

        var rows = new List<ActivityLog>(list.Count);
        foreach (var item in list)
        {
            if (string.IsNullOrWhiteSpace(item.ActionName)) continue;
            var category = NormalizeCategory(item.Category);
            var severity = NormalizeSeverity(item.Severity);

            rows.Add(new ActivityLog
            {
                SessionId = Sanitize(item.SessionId, 64, "anon"),
                ActorId = actor.ActorId,
                ActorName = actor.ActorName,
                ActorEmail = actor.ActorEmail,
                ActorRole = actor.ActorRole,
                Category = category,
                Severity = severity,
                Route = Sanitize(item.Route, 200, "/"),
                ActionName = Sanitize(item.ActionName, 100, "EVENT"),
                Detail = MaskSensitiveText(item.Detail, 800),
                MetadataJson = MaskSensitiveText(item.MetadataJson, 2000),
                IpAddress = cleanIp,
                UserAgent = cleanUa,
                CreatedAt = now,
            });
        }

        if (rows.Count == 0) return 0;
        try
        {
            _db.ActivityLogs.AddRange(rows);
            await _db.SaveChangesAsync(ct);
            return rows.Count;
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "No se pudo persistir el lote de telemetría ({Count} eventos).", rows.Count);
            return 0;
        }
    }

    public async Task RecordServerEventAsync(
        string? actorId,
        string category,
        string severity,
        string route,
        string actionName,
        string? detail,
        string? ipAddress = null,
        CancellationToken ct = default)
    {
        try
        {
            var actor = await ResolveActorAsync(actorId, ct);
            _db.ActivityLogs.Add(new ActivityLog
            {
                SessionId = "server",
                ActorId = actor.ActorId,
                ActorName = actor.ActorName,
                ActorEmail = actor.ActorEmail,
                ActorRole = actor.ActorRole,
                Category = NormalizeCategory(category),
                Severity = NormalizeSeverity(severity),
                Route = Sanitize(route, 200, "/api"),
                ActionName = Sanitize(actionName, 100, "SERVER_EVENT"),
                Detail = MaskSensitiveText(detail, 800),
                IpAddress = Truncate(ipAddress, 45),
                CreatedAt = DateTime.UtcNow,
            });
            await _db.SaveChangesAsync(ct);
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Error registrando telemetría de servidor: {Action}", actionName);
        }
    }

    public async Task<(int total, List<ActivityLog> items, TelemetrySummaryDto summary)> GetLogsAsync(
        int page = 1,
        int pageSize = 50,
        string? category = null,
        string? severity = null,
        string? role = null,
        string? query = null,
        CancellationToken ct = default)
    {
        var q = _db.ActivityLogs.AsNoTracking().AsQueryable();

        if (!string.IsNullOrWhiteSpace(category))
            q = q.Where(x => x.Category == category.Trim().ToLowerInvariant());

        if (!string.IsNullOrWhiteSpace(severity))
            q = q.Where(x => x.Severity == severity.Trim().ToLowerInvariant());

        if (!string.IsNullOrWhiteSpace(role))
            q = q.Where(x => x.ActorRole == role.Trim());

        if (!string.IsNullOrWhiteSpace(query))
        {
            var term = query.Trim();
            q = q.Where(x =>
                (x.ActorName != null && x.ActorName.Contains(term)) ||
                (x.ActorEmail != null && x.ActorEmail.Contains(term)) ||
                x.Route.Contains(term) ||
                x.ActionName.Contains(term) ||
                (x.Detail != null && x.Detail.Contains(term)) ||
                x.SessionId.Contains(term));
        }

        var total = await q.CountAsync(ct);
        var items = await q
            .OrderByDescending(x => x.CreatedAt)
            .Skip((Math.Max(1, page) - 1) * Math.Clamp(pageSize, 1, 100))
            .Take(Math.Clamp(pageSize, 1, 100))
            .ToListAsync(ct);

        var since = DateTime.UtcNow.AddHours(-24);
        var last24 = _db.ActivityLogs.AsNoTracking().Where(x => x.CreatedAt >= since);
        var total24h = await last24.CountAsync(ct);
        var errors24h = await last24.CountAsync(x => x.Severity == "error" || x.Severity == "critical" || x.Category == "js_error" || x.Category == "api_error", ct);
        var uniqueSessions24h = await last24.Select(x => x.SessionId).Distinct().CountAsync(ct);
        var downloads24h = await last24.CountAsync(x => x.Category == "download", ct);
        var invoices24h = await last24.CountAsync(x => x.Category == "invoice", ct);
        var publications24h = await last24.CountAsync(x => x.Category == "publish", ct);

        return (total, items, new TelemetrySummaryDto(total24h, errors24h, uniqueSessions24h, downloads24h, invoices24h, publications24h));
    }

    public async Task<int> PurgeOlderThanDaysAsync(int daysOlderThan = 30, CancellationToken ct = default)
    {
        var days = Math.Clamp(daysOlderThan, 1, 365);
        var cutoff = DateTime.UtcNow.AddDays(-days);
        return await _db.ActivityLogs.Where(x => x.CreatedAt < cutoff).ExecuteDeleteAsync(ct);
    }

    public async Task<int> PurgeErrorsAsync(CancellationToken ct = default)
    {
        return await _db.ActivityLogs
            .Where(x => x.Category == "js_error" || x.Category == "api_error" || x.Severity == "error" || x.Severity == "critical")
            .ExecuteDeleteAsync(ct);
    }

    private async Task<(string? ActorId, string ActorName, string? ActorEmail, string ActorRole)> ResolveActorAsync(string? actorId, CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(actorId))
            return (null, "Visitante Web", null, "Visitante");

        var user = await _db.Users.AsNoTracking()
            .Where(u => u.Id == actorId)
            .Select(u => new { u.Id, u.FullName, u.Email, u.Role })
            .FirstOrDefaultAsync(ct);

        if (user == null)
            return (actorId, $"Usuario ({actorId})", null, "Desconocido");

        return (user.Id, user.FullName, user.Email, user.Role.ToDisplayLabel());
    }

    private static string NormalizeCategory(string? raw)
    {
        var clean = (raw ?? "navigation").Trim().ToLowerInvariant();
        return AllowedCategories.Contains(clean) ? clean : "action";
    }

    private static string NormalizeSeverity(string? raw)
    {
        var clean = (raw ?? "info").Trim().ToLowerInvariant();
        return AllowedSeverities.Contains(clean) ? clean : "info";
    }

    private static string Sanitize(string? raw, int maxLen, string fallback)
    {
        var s = string.IsNullOrWhiteSpace(raw) ? fallback : raw.Trim();
        return s.Length > maxLen ? s[..maxLen] : s;
    }

    private static string? Truncate(string? raw, int maxLen) =>
        string.IsNullOrWhiteSpace(raw) ? null : (raw.Trim().Length > maxLen ? raw.Trim()[..maxLen] : raw.Trim());

    // Enmascara tokens JWT, cabeceras Bearer o claves antes de guardar cualquier traza (Ley 1581 / OWASP).
    private static string? MaskSensitiveText(string? raw, int maxLen)
    {
        if (string.IsNullOrWhiteSpace(raw)) return null;
        var clean = BearerRegex().Replace(raw.Trim(), "Bearer [REDACTADO]");
        clean = SecretFieldRegex().Replace(clean, "$1=[REDACTADO]");
        return clean.Length > maxLen ? clean[..maxLen] : clean;
    }

    [GeneratedRegex(@"Bearer\s+[A-Za-z0-9\-_\.]+", RegexOptions.IgnoreCase)]
    private static partial Regex BearerRegex();

    [GeneratedRegex(@"\b(password|clave|token|secret|jwt|pin)\s*[:=]\s*[^\s,;""\}]+", RegexOptions.IgnoreCase)]
    private static partial Regex SecretFieldRegex();
}
