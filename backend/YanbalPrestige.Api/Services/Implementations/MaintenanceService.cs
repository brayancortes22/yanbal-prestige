using Microsoft.EntityFrameworkCore;
using YanbalPrestige.Api.Data;
using YanbalPrestige.Api.Entities;
using YanbalPrestige.Api.Services.Interfaces;

namespace YanbalPrestige.Api.Services.Implementations;

public class MaintenanceService : IMaintenanceService
{
    private const string DefaultMessage =
        "Estamos realizando mejoras técnicas en ZORVELA para garantizar tu experiencia. Volvemos en breve.";

    private readonly IServiceScopeFactory _scopeFactory;
    private readonly SemaphoreSlim _initLock = new(1, 1);
    private volatile MaintenanceStatusSnapshot? _cached;

    public MaintenanceService(IServiceScopeFactory scopeFactory)
    {
        _scopeFactory = scopeFactory;
    }

    public async ValueTask<MaintenanceStatusSnapshot> GetStatusAsync(CancellationToken ct = default)
    {
        var current = _cached;
        if (current != null) return current;

        await _initLock.WaitAsync(ct);
        try
        {
            if (_cached != null) return _cached;
            using var scope = _scopeFactory.CreateScope();
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            var row = await db.MaintenanceStates.AsNoTracking().FirstOrDefaultAsync(x => x.Id == 1, ct);
            _cached = ToSnapshot(row);
            return _cached;
        }
        finally
        {
            _initLock.Release();
        }
    }

    public async Task<MaintenanceStatusSnapshot> SetStatusAsync(
        bool active,
        string? message,
        DateTime? estimatedReturnAt,
        string? actorId,
        string? actorName,
        string? actorEmail,
        CancellationToken ct = default)
    {
        await _initLock.WaitAsync(ct);
        try
        {
            using var scope = _scopeFactory.CreateScope();
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            var row = await db.MaintenanceStates.FirstOrDefaultAsync(x => x.Id == 1, ct);
            if (row == null)
            {
                row = new SiteMaintenanceState { Id = 1 };
                db.MaintenanceStates.Add(row);
            }

            row.IsActive = active;
            row.Message = string.IsNullOrWhiteSpace(message) ? DefaultMessage : message.Trim();
            if (row.Message.Length > 400) row.Message = row.Message[..400];
            row.EstimatedReturnAt = active ? estimatedReturnAt : null;
            row.UpdatedById = actorId;
            row.UpdatedByName = actorName;
            row.UpdatedByEmail = actorEmail;
            row.UpdatedAt = DateTime.UtcNow;

            await db.SaveChangesAsync(ct);
            _cached = ToSnapshot(row);
            return _cached;
        }
        finally
        {
            _initLock.Release();
        }
    }

    private static MaintenanceStatusSnapshot ToSnapshot(SiteMaintenanceState? row) =>
        row == null
            ? new MaintenanceStatusSnapshot(false, DefaultMessage, null, null, null, DateTime.UtcNow)
            : new MaintenanceStatusSnapshot(
                row.IsActive,
                string.IsNullOrWhiteSpace(row.Message) ? DefaultMessage : row.Message,
                row.EstimatedReturnAt,
                row.UpdatedByName,
                row.UpdatedByEmail,
                row.UpdatedAt
            );
}
