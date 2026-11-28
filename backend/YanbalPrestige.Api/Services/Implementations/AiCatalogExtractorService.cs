using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using System.Text.RegularExpressions;
using Microsoft.EntityFrameworkCore;
using YanbalPrestige.Api.Data;
using YanbalPrestige.Api.DTOs;
using YanbalPrestige.Api.Entities;
using YanbalPrestige.Api.Services.Interfaces;

namespace YanbalPrestige.Api.Services.Implementations;

/// <summary>
/// Extractor multimodal de páginas PDF con caché SHA-256 en MySQL y verificación
/// cruzada determinística contra la capa de texto real del PDF para evitar alucinaciones.
/// </summary>
public class AiCatalogExtractorService : IAiCatalogExtractorService
{
    private const string PromptVersion = "v2";
    private static readonly JsonSerializerOptions JsonOpts = new() { PropertyNameCaseInsensitive = true };

    private readonly AppDbContext _db;
    private readonly HttpClient _http;
    private readonly IConfiguration _config;
    private readonly ILogger<AiCatalogExtractorService> _logger;

    public AiCatalogExtractorService(
        AppDbContext db,
        HttpClient http,
        IConfiguration config,
        ILogger<AiCatalogExtractorService> logger)
    {
        _db = db;
        _http = http;
        _config = config;
        _logger = logger;
        _http.Timeout = TimeSpan.FromSeconds(45);
    }

    private (string Provider, string ApiKey, string Model) ResolveConfig()
    {
        var provider = (Environment.GetEnvironmentVariable("AI_CATALOG_PROVIDER")
            ?? _config["AiCatalog:Provider"]
            ?? "gemini").Trim().ToLowerInvariant();

        var apiKey = (Environment.GetEnvironmentVariable("AI_CATALOG_API_KEY")
            ?? _config["AiCatalog:ApiKey"]
            ?? provider switch
            {
                "anthropic" or "claude" => Environment.GetEnvironmentVariable("ANTHROPIC_API_KEY"),
                "openai" => Environment.GetEnvironmentVariable("OPENAI_API_KEY"),
                _ => Environment.GetEnvironmentVariable("GEMINI_API_KEY")
            }
            ?? string.Empty).Trim();

        var defaultModel = provider switch
        {
            "anthropic" or "claude" => "claude-haiku-4-5",
            "openai" => "gpt-4o-mini",
            _ => "gemini-2.5-flash"
        };

        var model = (Environment.GetEnvironmentVariable("AI_CATALOG_MODEL")
            ?? _config["AiCatalog:Model"]
            ?? defaultModel).Trim();
        if (string.IsNullOrWhiteSpace(model)) model = defaultModel;

        return (provider, apiKey, model);
    }

    public PdfAiStatusDto GetStatus()
    {
        var (provider, apiKey, model) = ResolveConfig();
        var enabled = !string.IsNullOrWhiteSpace(apiKey);
        var message = enabled
            ? $"IA activa ({provider} · {model}) con caché MySQL y verificación cruzada."
            : "Modo local activo. Configura AI_CATALOG_API_KEY en el servidor para habilitar extracción con IA.";
        return new PdfAiStatusDto(enabled, provider, model, message);
    }

    public async Task<PdfAiPageResponseDto> ExtractPageAsync(PdfAiPageRequestDto request, CancellationToken ct = default)
    {
        var (provider, apiKey, model) = ResolveConfig();
        var providerModel = $"{provider}:{model}";

        if (string.IsNullOrWhiteSpace(apiKey))
        {
            return new PdfAiPageResponseDto(false, false, "producto_simple", providerModel, new(),
                "No hay API Key de IA configurada en el servidor; usando motor local.");
        }

        var (mime, b64) = SplitDataUrl(request.ImageDataUrl);
        var pageHash = ComputeHash($"{PromptVersion}|{providerModel}|{request.PageNumber}|{request.PageText}|{b64?.Length ?? 0}");

        var cached = await _db.PdfAiExtractionCaches.AsNoTracking()
            .FirstOrDefaultAsync(c => c.PageHash == pageHash, ct);

        string rawJson;
        var fromCache = false;
        if (cached != null)
        {
            rawJson = cached.ResponseJson;
            fromCache = true;
        }
        else
        {
            var prompt = $"Página {request.PageNumber} (campaña {request.CampaignCode ?? "actual"}).\nTexto extraído del PDF:\n{request.PageText}";
            try
            {
                rawJson = await AiCatalogProviderClients.CallAsync(_http, provider, apiKey, model, prompt, mime, b64, ct);
                rawJson = StripCodeFences(rawJson);
                await _db.PdfAiExtractionCaches.AddAsync(new PdfAiExtractionCache
                {
                    PageHash = pageHash,
                    ProviderModel = providerModel,
                    ResponseJson = rawJson,
                    CreatedAt = DateTime.UtcNow
                }, ct);
                await _db.SaveChangesAsync(ct);
            }
            catch (Exception ex)
            {
                _logger.LogWarning(ex, "Fallo en extracción IA para página {Page}", request.PageNumber);
                return new PdfAiPageResponseDto(false, false, "producto_simple", providerModel, new(),
                    $"Proveedor IA no disponible temporalmente ({ex.Message}). Se aplicó respaldo local.");
            }
        }

        return ParseAndCrossCheck(rawJson, request.PageText, fromCache, providerModel);
    }

    private static PdfAiPageResponseDto ParseAndCrossCheck(
        string rawJson, string sourceText, bool fromCache, string providerModel)
    {
        RawAiPagePayload? parsed;
        try
        {
            parsed = JsonSerializer.Deserialize<RawAiPagePayload>(rawJson, JsonOpts);
        }
        catch
        {
            return new PdfAiPageResponseDto(false, fromCache, "producto_simple", providerModel, new(),
                "La respuesta de la IA no fue JSON válido.");
        }

        var compactText = Regex.Replace(sourceText ?? string.Empty, @"\s+", " ");
        var digitsOnlyText = Regex.Replace(sourceText ?? string.Empty, @"[^\d]", "");
        var results = new List<PdfAiExtractedProductDto>();

        foreach (var item in parsed?.Products ?? new())
        {
            var code = (item.Code ?? string.Empty).Trim().ToUpperInvariant();
            if (string.IsNullOrWhiteSpace(code)) continue;

            var warnings = new List<string>();
            var skuFound = compactText.Contains(code, StringComparison.OrdinalIgnoreCase);
            var priceDigits = item.Price > 0 ? ((long)Math.Round(item.Price)).ToString() : string.Empty;
            var priceFound = !string.IsNullOrEmpty(priceDigits) && digitsOnlyText.Contains(priceDigits);

            if (!skuFound) warnings.Add($"SKU {code} no encontrado literalmente en el texto de la página");
            if (item.Price < 100) warnings.Add("Verificar precio");
            else if (!priceFound) warnings.Add($"Precio ${item.Price:N0} no coincide literalmente con la página");

            if (item.OriginalPrice.HasValue && item.OriginalPrice.Value <= item.Price)
                item.OriginalPrice = null;

            var cat = (item.Category ?? "rostro").Trim().ToLowerInvariant();
            if (!ProductValidationHelper.AllowedCategories.Contains(cat)) cat = "rostro";

            var promo = (item.PromoType ?? "ninguna").Trim().ToLowerInvariant();
            if (!ProductValidationHelper.AllowedPromoTypes.Contains(promo)) promo = "ninguna";

            results.Add(new PdfAiExtractedProductDto
            {
                Code = code,
                Name = (item.Name ?? string.Empty).Trim(),
                Category = cat,
                BrandLine = item.BrandLine?.Trim(),
                Price = item.Price,
                OriginalPrice = item.OriginalPrice,
                NetContentValue = item.NetContentValue,
                NetContentUnit = item.NetContentUnit?.Trim(),
                PromoType = promo,
                Badge = item.Badge?.Trim(),
                GiftName = item.GiftName?.Trim(),
                Description = item.Description?.Trim(),
                VerifiedInText = skuFound && priceFound && warnings.Count == 0,
                Warning = warnings.Count > 0 ? string.Join(" · ", warnings) : null
            });
        }

        var kind = parsed?.PageKind ?? "producto_simple";
        return new PdfAiPageResponseDto(true, fromCache, kind, providerModel, results);
    }

    private static (string? Mime, string? Base64) SplitDataUrl(string? dataUrl)
    {
        if (string.IsNullOrWhiteSpace(dataUrl)) return (null, null);
        var m = Regex.Match(dataUrl, @"^data:(image/[a-zA-Z0-9.+-]+);base64,(.+)$");
        return m.Success ? (m.Groups[1].Value, m.Groups[2].Value) : (null, null);
    }

    private static string StripCodeFences(string text)
    {
        var t = (text ?? string.Empty).Trim();
        if (t.StartsWith("```"))
        {
            t = Regex.Replace(t, @"^```(?:json)?\s*", "", RegexOptions.IgnoreCase);
            t = Regex.Replace(t, @"\s*```$", "");
        }
        return t.Trim();
    }

    private static string ComputeHash(string input) =>
        Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(input))).ToLowerInvariant();

    private sealed class RawAiPagePayload
    {
        public string? PageKind { get; set; }
        public List<PdfAiExtractedProductDto>? Products { get; set; }
    }
}
