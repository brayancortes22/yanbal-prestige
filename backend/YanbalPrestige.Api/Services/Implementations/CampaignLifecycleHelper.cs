using Microsoft.AspNetCore.OutputCaching;
using Microsoft.EntityFrameworkCore;
using YanbalPrestige.Api.Common.Security;
using YanbalPrestige.Api.Data;
using YanbalPrestige.Api.Entities;

namespace YanbalPrestige.Api.Services.Implementations;

/// <summary>
/// Verifica campañas vencidas, desactiva automáticamente los productos no permanentes
/// asociados a una temporada expirada y genera notificaciones operativas.
/// </summary>
public static class CampaignLifecycleHelper
{
    public static async Task<(int expiredCampaigns, int deactivatedProducts)> ExpireDueCampaignsAsync(
        AppDbContext db,
        IOutputCacheStore? cache = null,
        CancellationToken ct = default)
    {
        var colombiaNow = DateTime.UtcNow.AddHours(-5);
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
                Id = $"notif-camp-{campaign.Id}-{DateTimeOffset.UtcNow.ToUnixTimeSeconds()}",
                TargetRole = AuthRoles.Director,
                Type = "campana_vencida",
                Title = $"Campaña finalizada: {campaign.Name}",
                Message = $"Se cerró automáticamente la campaña {campaign.Code} y se pausaron {disabledCount} producto(s) de temporada.",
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
}
