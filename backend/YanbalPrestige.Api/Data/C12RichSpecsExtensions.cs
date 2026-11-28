using System.Text.Json;
using YanbalPrestige.Api.Entities;

namespace YanbalPrestige.Api.Data;

/// <summary>
/// Enriquece de forma idempotente las referencias C12 sembradas con línea/marca,
/// contenido neto real, página de cartilla, variantes con SKU individual,
/// especificaciones por categoría, condiciones y precios de capitalización verificados.
/// </summary>
public static class C12RichSpecsExtensions
{
    private record RichMeta(
        string? Line = null,
        decimal? NetVal = null,
        string? NetUnit = null,
        int? Page = null,
        decimal? CapPrice = null,
        object? Condition = null,
        object[]? VariantSkus = null,
        object? CategorySpecs = null
    );

    public static bool ApplyRealC12Specs(Dictionary<string, Product> products)
    {
        var specsBySku = new Dictionary<string, RichMeta>(StringComparer.OrdinalIgnoreCase)
        {
            ["2042"] = new("Cielo", 50, "ml", 7, null, null, null,
                new { concentration = "Eau de Parfum", olfactoryFamily = "Floral", intensity = "Moderada", layeringComplements = "Cielo Crema Perfumada + Desodorante" }),
            ["236"] = new("Liberatta", 50, "ml", 9, null,
                new { conditionText = "Incluye Hydra-Lip Caramel Nude GRATIS con tu perfume.", comboOptionalLabel = "Añadir Bolsa de Regalo (60121)" }, null,
                new { concentration = "Parfum", olfactoryFamily = "Floral Ambarado", intensity = "Alta" }),
            ["2035"] = new("Ccori", 50, "ml", 11, null,
                new { conditionText = "Incluye Loción Perfumada 200 ml GRATIS." }, null,
                new { concentration = "Parfum", olfactoryFamily = "Oriental Floral", intensity = "Muy Alta" }),
            ["249"] = new("Xiss", 110, "ml", 24, null,
                new { conditionText = "Promoción 2x1 combinable: pide 1 y recibe 2 (puedes combinar con Xiss Active Cód. 2214)." },
                new object[] { new { label = "2x Xiss Clásica", sku = "249" }, new { label = "Xiss + Xiss Active", sku = "2214" } },
                new { concentration = "Eau de Toilette", olfactoryFamily = "Floral Frutal", intensity = "Media" }),
            ["261"] = new("Eau Vitale", 200, "ml", 28, null, null, null,
                new { concentration = "Colonia", olfactoryFamily = "Herbal Aromático", intensity = "Suave", layeringComplements = "Jabón Líquido + Colonia Eau Vitale" }),
            ["43846"] = new("Brilia", 1, "unid", 43, null, null,
                new object[] { new { label = "Talla 6 (16.5 mm)", sku = "43846", size = "6" }, new { label = "Talla 7 (17.3 mm)", sku = "43847", size = "7" }, new { label = "Talla 8 (18.1 mm)", sku = "43848", size = "8" }, new { label = "Talla 9 (18.9 mm)", sku = "43849", size = "9" } },
                new { platingMaterial = "Baño de oro amarillo 24K", stones = "Cristales finos", closureType = "Sortija cerrada" }),
            ["43560"] = new("Dorezzi", 1, "unid", 49, null, null,
                new object[] { new { label = "Inicial A", sku = "43560" }, new { label = "Inicial C", sku = "43562" }, new { label = "Inicial M", sku = "43571" }, new { label = "Inicial S", sku = "43577" } },
                new { platingMaterial = "Baño de oro 24K", stones = "Zircones", closureType = "Dije pasador" }),
            ["5187"] = new("Línea Profesional Rostro", 30, "g", 58, null, null,
                new object[] { new { label = "1N Hidratante", sku = "5187", subtone = "N", finish = "Hidratante" }, new { label = "2N Hidratante", sku = "5188", subtone = "N", finish = "Hidratante" }, new { label = "1N Matificante", sku = "5197", subtone = "N", finish = "Matificante" }, new { label = "3N Matificante", sku = "5199", subtone = "N", finish = "Matificante" } },
                new { makeupZone = "Rostro", subtone = "N (Neutros)", finish = "Hidratante / Matificante", durationHours = "12h" }),
            ["780"] = new("Genactive", 15, "ml", 83, 108500m,
                new { conditionText = "Participa en Vende y Gana C12 (3+ unidades con pedido >= $445.000)." }, null,
                new { skinOrHairType = "Todo tipo / Líneas de expresión", routineMoment = "Día y Noche", keyActives = "Ácido Hialurónico biotecnológico" }),
            ["33"] = new("Genactive", 30, "ml", 82, 131000m,
                new { conditionText = "Participa en Vende y Gana C12 (3+ unidades con pedido >= $445.000)." }, null,
                new { skinOrHairType = "Piel madura / Flacidez", routineMoment = "Día y Noche", keyActives = "Péptidos biomiméticos" }),
            ["1802"] = new("Pigment Control", 30, "ml", 94, 105000m,
                new { conditionText = "Participa en Vende y Gana C12 (3+ unidades con pedido >= $445.000). Combinar con SPF 100." }, null,
                new { skinOrHairType = "Todo tipo / Manchas", routineMoment = "Día y Noche", keyActives = "Niacinamida + Extractos botánicos" }),
            ["517"] = new("Total Block", 140, "g", 104, null, null, null,
                new { skinOrHairType = "Todo tipo de piel", routineMoment = "Día (reaplicar cada 2-4h)", keyActives = "Vitamina E + Filtros UVA/UVB/IR/Luz Azul", spfSpectrum = "SPF 100 · PA++++", freeOfTags = new[] { "No comedogénico", "Resistente al agua y sudor" } }),
            ["331"] = new("Total Block", 80, "g", 105, null, null, null,
                new { skinOrHairType = "Todo tipo de piel", routineMoment = "Día", spfSpectrum = "SPF 100 · PA++++", freeOfTags = new[] { "Sin residuo blanco", "Testado dermatológicamente" } }),
            ["802"] = new("Biomilk", 750, "ml", 110, null, null, null,
                new { skinOrHairType = "Piel normal a seca", routineMoment = "Después del baño", keyActives = "Proteínas de yogurt probiótico" }),
            ["727"] = new("Blum", 90, "ml", 119, null, null, null,
                new { skinOrHairType = "Cabello seco / con frizz", routineMoment = "Medios a puntas", freeOfTags = new[] { "Sin parabenos", "Cruelty-Free" } }),
            ["2043"] = new("Solo", 80, "ml", 123, null, null, null,
                new { concentration = "Parfum", olfactoryFamily = "Maderoso Especiado", intensity = "Alta" }),
            ["736"] = new("Yanbal Baby", 200, "ml", 147, null,
                new { ageWarning = "Apto para bebés mayores de 3 meses.", safetyWarning = "Uso externo bajo supervisión adulta; evitar contacto con ojos." }, null,
                new { skinOrHairType = "Piel sensible infantil", keyActives = "Manzanilla y lavanda", freeOfTags = new[] { "0% Alcohol", "Hipoalergénico", "Testado pediátricamente" } }),
            ["60099"] = new("Yanbal Kids & Baby", 1, "unid", 144, null,
                new { requiresCategory = "ninos", requiresMinQty = 1, conditionText = "Compra especial: recomendada llevando al menos 1 producto de Bebés & Niños." }, null,
                new { platingMaterial = "Empaque oficial regalo Kids/Baby" }),
            ["60121"] = new("Empaque Navidad Zorvela", 1, "unid", 5, null,
                new { conditionText = "Empaque sugerido para entregar perfumes, joyas o sets navideños listos para regalo." }, null,
                new { dimensions = "18 x 26 x 7 cm" })
        };

        static bool IsEmptyObj(string? raw) => string.IsNullOrWhiteSpace(raw) || raw.Trim() == "{}";
        static bool IsEmptyArr(string? raw) => string.IsNullOrWhiteSpace(raw) || raw.Trim() == "[]";

        bool updated = false;
        foreach (var (sku, meta) in specsBySku)
        {
            if (!products.TryGetValue(sku, out var prod)) continue;
            if (string.IsNullOrWhiteSpace(prod.BrandLine) && meta.Line != null) { prod.BrandLine = meta.Line; updated = true; }
            if (!prod.NetContentValue.HasValue && meta.NetVal.HasValue) { prod.NetContentValue = meta.NetVal; prod.NetContentUnit = meta.NetUnit; updated = true; }
            if (!prod.CatalogPage.HasValue && meta.Page.HasValue) { prod.CatalogPage = meta.Page; updated = true; }
            if (!prod.CapitalizationPrice.HasValue && meta.CapPrice.HasValue) { prod.CapitalizationPrice = meta.CapPrice; updated = true; }
            if (IsEmptyObj(prod.PurchaseConditionJson) && meta.Condition != null) { prod.PurchaseConditionJson = JsonSerializer.Serialize(meta.Condition); updated = true; }
            else if (string.IsNullOrWhiteSpace(prod.PurchaseConditionJson)) { prod.PurchaseConditionJson = "{}"; updated = true; }
            if (IsEmptyArr(prod.VariantSkusJson) && meta.VariantSkus != null) { prod.VariantSkusJson = JsonSerializer.Serialize(meta.VariantSkus); updated = true; }
            else if (string.IsNullOrWhiteSpace(prod.VariantSkusJson)) { prod.VariantSkusJson = "[]"; updated = true; }
            if (IsEmptyObj(prod.CategorySpecsJson) && meta.CategorySpecs != null) { prod.CategorySpecsJson = JsonSerializer.Serialize(meta.CategorySpecs); updated = true; }
            else if (string.IsNullOrWhiteSpace(prod.CategorySpecsJson)) { prod.CategorySpecsJson = "{}"; updated = true; }
        }
        return updated;
    }
}
