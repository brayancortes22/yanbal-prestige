using Microsoft.AspNetCore.OutputCaching;
using YanbalPrestige.Api.Data;
using YanbalPrestige.Api.Services.Implementations;

namespace YanbalPrestige.Api.Services.Background;

/// <summary>
/// Worker en segundo plano que verifica cada 60 segundos si alguna campaña de temporada
/// alcanzó su fecha límite para desactivar sus productos automáticamente.
/// </summary>
public class CampaignLifecycleWorker : BackgroundService
{
    private readonly IServiceScopeFactory _scopeFactory;
    private readonly ILogger<CampaignLifecycleWorker> _logger;

    public CampaignLifecycleWorker(IServiceScopeFactory scopeFactory, ILogger<CampaignLifecycleWorker> logger)
    {
        _scopeFactory = scopeFactory;
        _logger = logger;
    }

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        await RunOnceAsync(stoppingToken);

        using var timer = new PeriodicTimer(TimeSpan.FromMinutes(1));
        while (await timer.WaitForNextTickAsync(stoppingToken))
        {
            await RunOnceAsync(stoppingToken);
        }
    }

    private async Task RunOnceAsync(CancellationToken ct)
    {
        try
        {
            using var scope = _scopeFactory.CreateScope();
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            var cache = scope.ServiceProvider.GetService<IOutputCacheStore>();
            var (expired, deactivated) = await CampaignLifecycleHelper.ExpireDueCampaignsAsync(db, cache, ct);
            if (expired > 0)
            {
                _logger.LogInformation("[CampaignLifecycle] {Expired} campaña(s) expirada(s); {Deactivated} producto(s) desactivados.", expired, deactivated);
            }
        }
        catch (Exception ex) when (ex is not OperationCanceledException)
        {
            _logger.LogWarning(ex, "[CampaignLifecycle] Error al verificar vencimiento de campañas.");
        }
    }
}
