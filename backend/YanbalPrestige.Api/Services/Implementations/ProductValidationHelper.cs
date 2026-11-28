using System.Text.RegularExpressions;
using YanbalPrestige.Api.DTOs;

namespace YanbalPrestige.Api.Services.Implementations;

/// <summary>
/// Validador estricto de integridad para productos (creación individual,
/// carga Excel/CSV y publicación desde escáner PDF). Ningún producto sin
/// precio válido, con nombre basura o con categoría inexistente puede guardarse.
/// </summary>
public static partial class ProductValidationHelper
{
    public static readonly HashSet<string> AllowedCategories = new(StringComparer.OrdinalIgnoreCase)
    {
        "rostro", "solar", "perfumes", "maquillaje", "joyeria", "cuidado", "hombre", "ninos"
    };

    public static readonly HashSet<string> AllowedPromoTypes = new(StringComparer.OrdinalIgnoreCase)
    {
        "ninguna", "descuento", "combo", "dos_por_uno", "con_obsequio", "compra_especial"
    };

    private static readonly Regex SkuRegex = BuildSkuRegex();
    private static readonly Regex GarbageNameRegex = BuildGarbageNameRegex();
    private static readonly Regex LettersRegex = BuildLettersRegex();

    [GeneratedRegex(@"^[A-Za-z0-9._-]{1,50}$")]
    private static partial Regex BuildSkuRegex();

    [GeneratedRegex(
        @"^(producto\s+cartilla\b|a\s+tan\s+solo\b|oferta\b|dscto\b|p\.?\s*normal\b|precio\b|con\s+pasador\b|con\s+poste\b|di[áa]metro\s+aprox|por\s+la\s+compra\s+de|cualquier\s+producto\s+de\s+la|[\d\s.$%,/:-]+$)",
        RegexOptions.IgnoreCase)]
    private static partial Regex BuildGarbageNameRegex();

    [GeneratedRegex(@"[A-Za-zÁÉÍÓÚÜÑáéíóúüñ]")]
    private static partial Regex BuildLettersRegex();

    public static bool IsSafeMediaUrl(string? url)
    {
        if (string.IsNullOrWhiteSpace(url)) return true;
        var clean = url.Trim();
        return clean.StartsWith("https://", StringComparison.OrdinalIgnoreCase)
            || clean.StartsWith("http://", StringComparison.OrdinalIgnoreCase)
            || clean.StartsWith("/", StringComparison.Ordinal)
            || clean.StartsWith("data:image/", StringComparison.OrdinalIgnoreCase);
    }

    public static List<string> Validate(ProductCreateUpdateDto dto)
    {
        var errors = new List<string>();
        var code = (dto.Code ?? string.Empty).Trim();
        var name = (dto.Name ?? string.Empty).Trim();
        var category = (dto.Category ?? string.Empty).Trim().ToLowerInvariant();
        var promo = string.IsNullOrWhiteSpace(dto.PromoType)
            ? "ninguna"
            : dto.PromoType.Trim().ToLowerInvariant();

        if (string.IsNullOrWhiteSpace(code) || !SkuRegex.IsMatch(code))
            errors.Add("El código SKU es obligatorio (1 a 50 caracteres alfanuméricos, sin espacios).");

        if (name.Length < 3 || name.Length > 200)
            errors.Add("El nombre del producto debe tener entre 3 y 200 caracteres.");
        else if (LettersRegex.Matches(name).Count < 3 || GarbageNameRegex.IsMatch(name))
            errors.Add($"El nombre \"{name}\" no es un nombre comercial válido (evita textos promocionales o genéricos).");

        if (!AllowedCategories.Contains(category))
            errors.Add($"Categoría no permitida: \"{dto.Category}\". Usa una de las 8 categorías oficiales.");

        if (dto.Price < 100 || dto.Price > 99_999_999m)
            errors.Add("El precio de venta es obligatorio y debe ser mayor o igual a $100 COP.");

        if (dto.OriginalPrice.HasValue && dto.OriginalPrice.Value > 0 && dto.OriginalPrice.Value <= dto.Price)
            errors.Add("El precio normal / anterior debe ser estrictamente mayor al precio de venta.");

        if (dto.CapitalizationPrice.HasValue)
        {
            if (dto.CapitalizationPrice.Value <= 0)
                errors.Add("El precio de capitalización debe ser mayor a cero.");
            else if (dto.CapitalizationPrice.Value >= dto.Price)
                errors.Add("El precio de capitalización (interno) debe ser menor al precio público.");
        }

        if (dto.Stock.HasValue && (dto.Stock.Value < 0 || dto.Stock.Value > 100_000))
            errors.Add("El stock debe estar entre 0 y 100.000 unidades.");

        if (!AllowedPromoTypes.Contains(promo))
            errors.Add($"Tipo de promoción no válido: \"{dto.PromoType}\".");

        if (promo == "con_obsequio" && string.IsNullOrWhiteSpace(dto.GiftName))
            errors.Add("Debes indicar el nombre del obsequio cuando la promoción es 'Con Obsequio'.");

        if (!dto.IsPermanent && string.IsNullOrWhiteSpace(dto.CampaignId))
            errors.Add("Un producto temporal debe estar asociado a una campaña vigente.");

        if (!IsSafeMediaUrl(dto.Image))
            errors.Add("La URL de imagen principal no tiene un protocolo permitido.");

        if (dto.Media != null && dto.Media.Any(m => !IsSafeMediaUrl(m.Url)))
            errors.Add("Uno de los elementos multimedia de la galería tiene una URL no permitida.");

        return errors;
    }
}
