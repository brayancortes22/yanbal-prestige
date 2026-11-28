using Microsoft.EntityFrameworkCore;
using YanbalPrestige.Api.Common.Enums;
using YanbalPrestige.Api.Common.Security;
using YanbalPrestige.Api.Data;
using YanbalPrestige.Api.Entities;

namespace YanbalPrestige.Api.Services.Implementations;

/// <summary>
/// Encapsula la asignación automática y rotativa (round-robin) por zona de cobertura
/// y la emisión de notificaciones al equipo y administración sin acoplar `OrdersController`.
/// </summary>
public static class ZoneOrderAssignmentHelper
{
    public static async Task<(User? consultant, CoverageZone? matchedZone)> PickRotatingConsultantByZoneAsync(
        AppDbContext db,
        string? coverageZoneName,
        string? cityName)
    {
        var cleanZone = (coverageZoneName ?? string.Empty).Trim();
        var cleanCity = (cityName ?? string.Empty).Trim();

        CoverageZone? zone = null;
        if (!string.IsNullOrEmpty(cleanZone))
        {
            zone = await db.CoverageZones.FirstOrDefaultAsync(z =>
                z.IsActive && z.Name.ToLower() == cleanZone.ToLower());
        }
        if (zone == null && !string.IsNullOrEmpty(cleanCity))
        {
            var cityToken = cleanCity.Split(' ')[0].ToLower();
            zone = await db.CoverageZones.FirstOrDefaultAsync(z =>
                z.IsActive && (z.City.ToLower().Contains(cityToken) || z.Name.ToLower().Contains(cityToken)));
        }

        var activeConsultants = await db.Users.AsNoTracking()
            .Where(u => u.IsActive && (u.Role == UserRole.Consultant || u.Role == UserRole.Leader))
            .OrderBy(u => u.FullName)
            .ThenBy(u => u.Id)
            .ToListAsync();

        if (activeConsultants.Count == 0)
            return (null, zone);

        List<User> pool = new();
        if (zone != null)
        {
            var zLower = zone.Name.ToLower();
            var cLower = zone.City.ToLower().Split(' ')[0];
            pool = activeConsultants
                .Where(u => u.Role == UserRole.Consultant &&
                            (!string.IsNullOrWhiteSpace(u.Zone) &&
                             (u.Zone.ToLower() == zLower || u.Zone.ToLower().Contains(cLower) || zLower.Contains(u.Zone.ToLower()))))
                .ToList();

            if (pool.Count == 0)
            {
                pool = activeConsultants
                    .Where(u => !string.IsNullOrWhiteSpace(u.Zone) &&
                                (u.Zone.ToLower() == zLower || u.Zone.ToLower().Contains(cLower)))
                    .ToList();
            }
        }

        if (pool.Count == 0 && !string.IsNullOrEmpty(cleanCity))
        {
            var cityToken = cleanCity.ToLower().Split(' ')[0];
            pool = activeConsultants
                .Where(u => !string.IsNullOrWhiteSpace(u.Zone) && u.Zone.ToLower().Contains(cityToken))
                .ToList();
        }

        if (pool.Count == 0)
        {
            var consultantsOnly = activeConsultants.Where(u => u.Role == UserRole.Consultant).ToList();
            pool = consultantsOnly.Count > 0 ? consultantsOnly : activeConsultants;
        }

        User picked;
        if (zone != null && !string.IsNullOrWhiteSpace(zone.LastAssignedConsultantId))
        {
            var lastIdx = pool.FindIndex(u => u.Id == zone.LastAssignedConsultantId);
            picked = pool[(lastIdx + 1) % pool.Count];
        }
        else
        {
            // Sin cursor de zona: asigna a quien tenga el último pedido web más antiguo para rotar equitativamente.
            var lastAssignedTimes = await db.Orders.AsNoTracking()
                .Where(o => o.Source == "web_catalogo")
                .GroupBy(o => o.ConsultantId)
                .Select(g => new { ConsultantId = g.Key, LastAt = g.Max(x => x.CreatedAt) })
                .ToDictionaryAsync(x => x.ConsultantId, x => x.LastAt);

            picked = pool
                .OrderBy(u => lastAssignedTimes.TryGetValue(u.Id, out var dt) ? dt : DateTime.MinValue)
                .ThenBy(u => u.FullName)
                .First();
        }

        if (zone != null)
        {
            zone.LastAssignedConsultantId = picked.Id;
        }

        return (picked, zone);
    }

    public static async Task CreateWebOrderNotificationsAsync(
        AppDbContext db,
        Order order,
        User assignedConsultant,
        string effectiveZone)
    {
        await db.Notifications.AddAsync(new SystemNotification
        {
            Id = $"notif-ord-{order.Id}-c",
            UserId = assignedConsultant.Id,
            Type = "pedido_asignado",
            Title = "Nuevo pedido web asignado en tu zona",
            Message = $"{order.ClientName} ({effectiveZone}) realizó el pedido {order.InvoiceNumber} por ${order.TotalAmount:N0} COP.",
            ReferenceId = order.Id,
            TargetRoute = "/consultora/ventas",
            CreatedAt = DateTime.UtcNow
        });

        if (!string.IsNullOrWhiteSpace(assignedConsultant.LeaderId) && assignedConsultant.LeaderId != assignedConsultant.Id)
        {
            await db.Notifications.AddAsync(new SystemNotification
            {
                Id = $"notif-ord-{order.Id}-l",
                UserId = assignedConsultant.LeaderId,
                Type = "pedido_equipo",
                Title = "Nuevo pedido asignado a tu equipo de zona",
                Message = $"Rotación automática en {effectiveZone}: {assignedConsultant.FullName} atenderá el pedido {order.InvoiceNumber} (${order.TotalAmount:N0} COP).",
                ReferenceId = order.Id,
                TargetRoute = "/consultora",
                CreatedAt = DateTime.UtcNow
            });
        }
    }
}
