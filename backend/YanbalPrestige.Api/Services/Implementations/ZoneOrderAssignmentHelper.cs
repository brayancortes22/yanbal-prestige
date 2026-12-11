using Microsoft.EntityFrameworkCore;
using YanbalPrestige.Api.Common.Enums;
using YanbalPrestige.Api.Common.Security;
using YanbalPrestige.Api.Data;
using YanbalPrestige.Api.Entities;

namespace YanbalPrestige.Api.Services.Implementations;

/// <summary>
/// Motor determinístico de aislamiento geográfico estricto para pedidos web y WhatsApp:
/// 1) Si el cliente llega por enlace propio de asesora (?asesora=...), respeta esa asesora.
/// 2) Si pide por sector/zona, rota Round-Robin ÚNICAMENTE entre trabajadoras activas con WhatsApp válido
///    asignadas a ese `zona_id` exacto en `usuario_zonas_cobertura` (PROHIBIDO cruzar Neiva Sur con El Caguán).
/// 3) Si el sector no tiene vendedoras locales hoy, escala a la Líder responsable de la zona o a la Directora
///    Central, jamás a una consultora aleatoria de otro municipio o corregimiento.
/// </summary>
public static class ZoneOrderAssignmentHelper
{
    public record ZoneAssignmentResult(
        User? AssignedUser,
        CoverageZone? MatchedZone,
        string? EffectiveWhatsapp,
        bool EscalatedToCoordination,
        string AssignmentReason
    );

    public static bool HasValidWhatsapp(string? phone)
    {
        if (string.IsNullOrWhiteSpace(phone)) return false;
        var digits = new string(phone.Where(char.IsDigit).ToArray());
        return digits.Length >= 10;
    }

    public static async Task<ZoneAssignmentResult> PickRotatingConsultantByZoneAsync(
        AppDbContext db,
        string? coverageZoneId,
        string? coverageZoneName,
        string? referredConsultantId)
    {
        // Escalón 0: Enlace referido directo (?asesora=id)
        if (!string.IsNullOrWhiteSpace(referredConsultantId))
        {
            var refClean = referredConsultantId.Trim();
            var referred = await db.Users.AsNoTracking()
                .FirstOrDefaultAsync(u =>
                    u.IsActive &&
                    u.Id == refClean &&
                    (u.Role == UserRole.Consultant || u.Role == UserRole.Leader || u.Role == UserRole.Director));

            if (referred != null && HasValidWhatsapp(referred.Phone))
            {
                CoverageZone? refZone = null;
                if (!string.IsNullOrWhiteSpace(coverageZoneId))
                    refZone = await db.CoverageZones.AsNoTracking().FirstOrDefaultAsync(z => z.Id == coverageZoneId);
                return new ZoneAssignmentResult(referred, refZone, referred.Phone, false, "enlace_asesora");
            }
        }

        // Escalón 1: Resolución exacta de Zona (por ID o nombre exacto 1:1; NUNCA subcadena de ciudad)
        CoverageZone? zone = null;
        if (!string.IsNullOrWhiteSpace(coverageZoneId))
        {
            var zId = coverageZoneId.Trim();
            zone = await db.CoverageZones.FirstOrDefaultAsync(z => z.IsActive && z.Id == zId);
        }
        if (zone == null && !string.IsNullOrWhiteSpace(coverageZoneName))
        {
            var zName = coverageZoneName.Trim().ToLower();
            zone = await db.CoverageZones.FirstOrDefaultAsync(z => z.IsActive && z.Name.ToLower() == zName);
        }

        if (zone != null)
        {
            var assignedUserIds = await db.UserCoverageZones.AsNoTracking()
                .Where(uz => uz.ZoneId == zone.Id)
                .Select(uz => uz.UserId)
                .ToListAsync();

            if (assignedUserIds.Count > 0)
            {
                var candidates = await db.Users.AsNoTracking()
                    .Where(u => u.IsActive &&
                                assignedUserIds.Contains(u.Id) &&
                                (u.Role == UserRole.Consultant || u.Role == UserRole.Leader))
                    .OrderBy(u => u.FullName)
                    .ThenBy(u => u.Id)
                    .ToListAsync();

                var validPool = candidates.Where(u => HasValidWhatsapp(u.Phone)).ToList();
                var consultantsInZone = validPool.Where(u => u.Role == UserRole.Consultant).ToList();
                var rotationPool = consultantsInZone.Count > 0 ? consultantsInZone : validPool;

                if (rotationPool.Count > 0)
                {
                    User picked;
                    if (!string.IsNullOrWhiteSpace(zone.LastAssignedConsultantId))
                    {
                        var lastIdx = rotationPool.FindIndex(u => u.Id == zone.LastAssignedConsultantId);
                        picked = rotationPool[(lastIdx + 1) % rotationPool.Count];
                    }
                    else
                    {
                        picked = rotationPool[0];
                    }

                    zone.LastAssignedConsultantId = picked.Id;
                    return new ZoneAssignmentResult(picked, zone, picked.Phone, false, "rotacion_zona_exacta");
                }
            }

            // Escalón 2A: Líder responsable explícitamente asignada al sector
            if (!string.IsNullOrWhiteSpace(zone.ResponsibleLeaderId))
            {
                var respLeader = await db.Users.AsNoTracking()
                    .FirstOrDefaultAsync(u => u.Id == zone.ResponsibleLeaderId && u.IsActive);
                if (respLeader != null && HasValidWhatsapp(respLeader.Phone))
                {
                    var wp = HasValidWhatsapp(zone.FallbackWhatsapp) ? zone.FallbackWhatsapp : respLeader.Phone;
                    return new ZoneAssignmentResult(respLeader, zone, wp, true, "escalado_lider_zona");
                }
            }
        }

        // Escalón 2B: Coordinación Central (Directora activa). JAMÁS asigna consultoras de otros sectores/veredas.
        var director = await db.Users.AsNoTracking()
            .Where(u => u.IsActive && u.Role == UserRole.Director)
            .OrderBy(u => u.CreatedAt)
            .FirstOrDefaultAsync();

        var effectiveWp = (zone != null && HasValidWhatsapp(zone.FallbackWhatsapp))
            ? zone.FallbackWhatsapp
            : director?.Phone;

        return new ZoneAssignmentResult(director, zone, effectiveWp, true, "coordinacion_central");
    }

    public static async Task CreateWebOrderNotificationsAsync(
        AppDbContext db,
        Order order,
        User assignedConsultant,
        string effectiveZone,
        bool escalatedToCoordination)
    {
        if (escalatedToCoordination)
        {
            await db.Notifications.AddAsync(new SystemNotification
            {
                Id = SystemNotification.CreateId("notif-coord"),
                TargetRole = AuthRoles.Director,
                Type = "pedido_sin_cobertura_local",
                Title = SystemNotification.Truncate($"Coordinación directa requerida ({effectiveZone})", 150),
                Message = SystemNotification.Truncate($"El pedido {order.InvoiceNumber} de {order.ClientName} (${order.TotalAmount:N0} COP) llegó a coordinación porque \"{effectiveZone}\" no tiene consultoras activas asignadas.", 500),
                ReferenceId = order.Id,
                TargetRoute = "/admin/ventas",
                CreatedAt = DateTime.UtcNow
            });
            return;
        }

        await db.Notifications.AddAsync(new SystemNotification
        {
            Id = SystemNotification.CreateId("notif-ord-c"),
            UserId = assignedConsultant.Id,
            Type = "pedido_asignado",
            Title = "Nuevo pedido web asignado en tu sector",
            Message = SystemNotification.Truncate($"{order.ClientName} ({effectiveZone}) realizó el pedido {order.InvoiceNumber} por ${order.TotalAmount:N0} COP.", 500),
            ReferenceId = order.Id,
            TargetRoute = "/consultora/ventas",
            CreatedAt = DateTime.UtcNow
        });

        if (!string.IsNullOrWhiteSpace(assignedConsultant.LeaderId) && assignedConsultant.LeaderId != assignedConsultant.Id)
        {
            await db.Notifications.AddAsync(new SystemNotification
            {
                Id = SystemNotification.CreateId("notif-ord-l"),
                UserId = assignedConsultant.LeaderId,
                Type = "pedido_equipo",
                Title = "Nuevo pedido asignado a tu equipo de zona",
                Message = SystemNotification.Truncate($"Rotación estricta en {effectiveZone}: {assignedConsultant.FullName} atenderá el pedido {order.InvoiceNumber} (${order.TotalAmount:N0} COP).", 500),
                ReferenceId = order.Id,
                TargetRoute = "/consultora",
                CreatedAt = DateTime.UtcNow
            });
        }
    }
}
