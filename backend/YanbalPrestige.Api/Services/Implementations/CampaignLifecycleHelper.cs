using Microsoft.AspNetCore.OutputCaching;
using Microsoft.EntityFrameworkCore;
using YanbalPrestige.Api.Common.Security;
using YanbalPrestige.Api.Data;
using YanbalPrestige.Api.Entities;

namespace YanbalPrestige.Api.Services.Implementations;

/// <summary>
/// Verifica campañas vencidas, desactiva automáticamente los productos no permanentes
/// asociados a una temporada expirada, reactiva temporadas extendidas y genera
/// notificaciones operativas.
/// </summary>
public static class CampaignLifecycleHelper
{
    public static DateTime NormalizeColombiaDateTime(DateTime value)
    {
        return value.Kind == DateTimeKind.Utc
            ? value.AddHours(-5)
            : value;
    }

    public static async Task<(int expiredCampaigns, int deactivatedProducts)> ExpireDueCampaignsAsync(
        AppDbContext db,
        IOutputCacheStore? cache = null,
        CancellationToken ct = default)
    {
        var colombiaNow = DateTime.UtcNow.AddHours(-5);
        await ReconcileExtendedCampaignsAsync(db, cache, ct);

        var dueCampaigns = await db.Campaigns
            .Where(c => c.IsActive && c.AutoDeactivateOnEnd && c.EndDate <= colombiaNow)
            .ToListAsync(ct);

        if (dueCampaigns.Count == 0) return (0, 0);

        var dueIds = dueCampaigns.Select(c => c.Id).ToList();
        var seasonalProducts = await db.Products
            .Where(p => p.IsActive && !p.IsPermanent && p.CampaignId != null && dueIds.Contains(p.CampaignId))
            .ToListAsync(ct);

        foreach (var campaign in dueCampaigns)
        {
            campaign.IsActive = false;
            campaign.UpdatedAt = DateTime.UtcNow;

            var disabledCount = seasonalProducts.Count(p => p.CampaignId == campaign.Id);
            await db.Notifications.AddAsync(new SystemNotification
            {
                Id = SystemNotification.CreateId("notif-camp"),
                TargetRole = AuthRoles.Director,
                Type = "campana_vencida",
                Title = SystemNotification.Truncate($"Campaña finalizada: {campaign.Name}", 150),
                Message = SystemNotification.Truncate($"Se cerró automáticamente la campaña {campaign.Code} y se pausaron {disabledCount} producto(s) de temporada.", 500),
                ReferenceId = campaign.Id,
                TargetRoute = "/admin/catalogo",
                CreatedAt = DateTime.UtcNow
            }, ct);
        }

        foreach (var prod in seasonalProducts)
        {
            prod.IsActive = false;
        }

        await db.SaveChangesAsync(ct);
        if (cache != null) await cache.EvictByTagAsync("catalog", ct);
        return (dueCampaigns.Count, seasonalProducts.Count);
    }

    /// <summary>
    /// Reactiva automáticamente campañas ya extendidas cuya última alerta registrada sea un cierre automático.
    /// </summary>
    public static async Task<int> ReconcileExtendedCampaignsAsync(
        AppDbContext db,
        IOutputCacheStore? cache = null,
        CancellationToken ct = default)
    {
        var colombiaNow = DateTime.UtcNow.AddHours(-5);
        var activeValidCampaigns = await db.Campaigns
            .Where(c => c.IsActive && c.EndDate > colombiaNow)
            .ToListAsync(ct);

        var totalReactivated = 0;
        foreach (var campaign in activeValidCampaigns)
        {
            var latestType = await db.Notifications.AsNoTracking()
                .Where(n => n.ReferenceId == campaign.Id &&
                    (n.Type == "campana_vencida" || n.Type == "campana_reactivada"))
                .OrderByDescending(n => n.CreatedAt)
                .Select(n => n.Type)
                .FirstOrDefaultAsync(ct);

            if (latestType == "campana_vencida")
            {
                totalReactivated += await ReactivateCampaignProductsAsync(db, campaign, true, ct);
            }
        }

        if (totalReactivated > 0)
        {
            await db.SaveChangesAsync(ct);
            if (cache != null) await cache.EvictByTagAsync("catalog", ct);
        }

        return totalReactivated;
    }

    /// <summary>
    /// Cuando la administradora reactiva o amplía la fecha de cierre de una campaña
    /// vencida/pausada hacia el futuro, vuelve a habilitar sus productos de temporada con stock.
    /// </summary>
    public static async Task<int> ReactivateCampaignProductsAsync(
        AppDbContext db,
        Campaign campaign,
        bool shouldReactivate,
        CancellationToken ct = default)
    {
        var colombiaNow = DateTime.UtcNow.AddHours(-5);
        if (!shouldReactivate || !campaign.IsActive || campaign.EndDate <= colombiaNow)
            return 0;

        var seasonalPaused = await db.Products
            .Where(p =>
                !p.IsPermanent &&
                !p.IsActive &&
                p.CampaignId == campaign.Id &&
                (p.Stock == null || p.Stock > 0))
            .ToListAsync(ct);

        if (seasonalPaused.Count == 0) return 0;

        foreach (var prod in seasonalPaused)
        {
            prod.IsActive = true;
        }

        await db.Notifications.AddAsync(new SystemNotification
        {
            Id = SystemNotification.CreateId("notif-camp-reopen"),
            TargetRole = AuthRoles.Director,
            Type = "campana_reactivada",
            Title = SystemNotification.Truncate($"Campaña reactivada: {campaign.Name}", 150),
            Message = SystemNotification.Truncate($"Se amplió la vigencia de {campaign.Code} hasta {campaign.EndDate:dd/MM/yyyy HH:mm} y se reactivaron {seasonalPaused.Count} producto(s) de temporada.", 500),
            ReferenceId = campaign.Id,
            TargetRoute = "/admin/catalogo",
            CreatedAt = DateTime.UtcNow
        }, ct);

        return seasonalPaused.Count;
    }
}
