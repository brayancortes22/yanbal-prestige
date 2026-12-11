using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using YanbalPrestige.Api.Common.Enums;
using YanbalPrestige.Api.Data;
using YanbalPrestige.Api.Entities;
using YanbalPrestige.Api.Services.Interfaces;

namespace YanbalPrestige.Api.Services.Implementations;

public class AuditService : IAuditService
{
    private readonly AppDbContext _db;
    private readonly IServiceScopeFactory _scopeFactory;
    private readonly ILogger<AuditService> _logger;

    public AuditService(AppDbContext db, IServiceScopeFactory scopeFactory, ILogger<AuditService> logger)
    {
        _db = db;
        _scopeFactory = scopeFactory;
        _logger = logger;
    }

    public async Task LogAsync(string? actorId, string action, string entity, string? entityId, object? details = null, string? ip = null)
    {
        try
        {
            // Scope aislado para nunca hacer commit prematuro ni ensuciar el
            // ChangeTracker de la transacción de negocio en curso.
            using var scope = _scopeFactory.CreateScope();
            var auditDb = scope.ServiceProvider.GetRequiredService<AppDbContext>();

            var audit = new AuditEvent
            {
                ActorId = string.IsNullOrWhiteSpace(actorId) ? "sistema" : actorId,
                Action = action.Trim().ToUpperInvariant(),
                Entity = entity.Trim().ToLowerInvariant(),
                EntityId = entityId,
                Ip = ip,
                DetailsJson = details == null ? null : JsonSerializer.Serialize(details),
                CreatedAt = DateTime.UtcNow,
            };

            auditDb.AuditEvents.Add(audit);
            await auditDb.SaveChangesAsync();
        }
        catch (Exception ex)
        {
            // La auditoría nunca debe romper la operación principal
            _logger.LogError(ex, "Error al registrar evento de auditoría: {Action} en {Entity}:{EntityId}", action, entity, entityId);
        }
    }

    public async Task<(int total, List<AuditLogDto> data)> GetLogsAsync(int page = 1, int pageSize = 50, string? entity = null, string? action = null, string? query = null)
    {
        var q = _db.AuditEvents.AsNoTracking().AsQueryable();

        if (!string.IsNullOrWhiteSpace(entity))
            q = q.Where(a => a.Entity == entity.ToLowerInvariant());

        if (!string.IsNullOrWhiteSpace(action))
            q = q.Where(a => a.Action == action.ToUpperInvariant());

        if (!string.IsNullOrWhiteSpace(query))
        {
            var term = query.Trim();
            var matchedUserIds = await _db.Users.AsNoTracking()
                .Where(u => u.FullName.Contains(term) || u.Email.Contains(term))
                .Select(u => u.Id)
                .Take(50)
                .ToListAsync();

            q = q.Where(a =>
                (a.ActorId != null && (a.ActorId.Contains(term) || matchedUserIds.Contains(a.ActorId))) ||
                a.Action.Contains(term) ||
                a.Entity.Contains(term) ||
                (a.EntityId != null && a.EntityId.Contains(term)) ||
                (a.DetailsJson != null && a.DetailsJson.Contains(term)));
        }

        var total = await q.CountAsync();
        var events = await q.OrderByDescending(a => a.CreatedAt)
            .Skip((Math.Max(1, page) - 1) * Math.Clamp(pageSize, 1, 100))
            .Take(Math.Clamp(pageSize, 1, 100))
            .ToListAsync();

        var actorIds = events
            .Select(e => e.ActorId)
            .Where(id => !string.IsNullOrWhiteSpace(id) && id != "sistema" && id != "visitante")
            .Distinct()
            .Cast<string>()
            .ToList();

        var usersById = actorIds.Count == 0
            ? new Dictionary<string, (string FullName, string Email, UserRole Role)>()
            : (await _db.Users.AsNoTracking()
                .Where(u => actorIds.Contains(u.Id))
                .Select(u => new { u.Id, u.FullName, u.Email, u.Role })
                .ToListAsync())
              .ToDictionary(u => u.Id, u => (u.FullName, u.Email, u.Role));

        var data = events.Select(e => ResolveActor(e, usersById)).ToList();
        return (total, data);
    }

    private static AuditLogDto ResolveActor(AuditEvent e, Dictionary<string, (string FullName, string Email, UserRole Role)> usersById)
    {
        if (!string.IsNullOrWhiteSpace(e.ActorId) && usersById.TryGetValue(e.ActorId, out var u))
        {
            return new AuditLogDto(
                e.Id, e.ActorId, u.FullName, u.Email, u.Role.ToDisplayLabel(),
                e.Action, e.Entity, e.EntityId, e.Ip, e.DetailsJson, e.CreatedAt
            );
        }

        var isSystem = string.IsNullOrWhiteSpace(e.ActorId) || e.ActorId == "sistema";
        return new AuditLogDto(
            e.Id,
            e.ActorId,
            isSystem ? "Sistema Automático" : (e.ActorId == "visitante" ? "Visitante Web" : $"Usuario ({e.ActorId})"),
            null,
            isSystem ? "Sistema" : "Público",
            e.Action, e.Entity, e.EntityId, e.Ip, e.DetailsJson, e.CreatedAt
        );
    }
}
