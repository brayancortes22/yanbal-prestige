using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using YanbalPrestige.Api.Common.Security;
using YanbalPrestige.Api.Entities;

namespace YanbalPrestige.Api.Data;

/// <summary>
/// Siembra de forma idempotente la campaña activa C12, zonas de cobertura oficiales,
/// promociones reales de cartilla (combos, 2x1, obsequios), variantes, preguntas de
/// asesoría puerta a puerta y vínculos de productos relacionados.
/// </summary>
public static class C12CatalogExtensions
{
    public static async Task EnsureDefaultCampaignAndZonesAsync(AppDbContext context)
    {
        if (!await context.Campaigns.AnyAsync())
        {
            await context.Campaigns.AddAsync(new Campaign
            {
                Id = "camp-c12-2026",
                Code = "C12",
                Name = "Campaña C12 · Navidad Yanbal",
                Description = "Donde florecen los sueños · Ofertas especiales, sets de regalo, combos y 2x1.",
                StartDate = new DateTime(2026, 11, 7, 0, 0, 0),
                EndDate = new DateTime(2026, 12, 4, 23, 59, 59),
                IsActive = true,
                AutoDeactivateOnEnd = true,
                CreatedAt = DateTime.UtcNow,
                UpdatedAt = DateTime.UtcNow
            });
        }

        // Limpieza de zonas demo antiguas de otras ciudades (evaluada en memoria para compatibilidad EF Core MySQL).
        var legacyDemoIds = new HashSet<string>(StringComparer.OrdinalIgnoreCase)
        {
            "zona-bog-norte", "zona-bog-suba", "zona-bog-usaquen", "zona-med", "zona-env", "zona-nacional"
        };
        var allZones = await context.CoverageZones.ToListAsync();
        var legacyRows = allZones.Where(z => legacyDemoIds.Contains(z.Id)).ToList();
        if (legacyRows.Count > 0)
        {
            var allLinks = await context.UserCoverageZones.ToListAsync();
            var legacyLinks = allLinks.Where(l => legacyDemoIds.Contains(l.ZoneId)).ToList();
            if (legacyLinks.Count > 0)
                context.UserCoverageZones.RemoveRange(legacyLinks);

            context.CoverageZones.RemoveRange(legacyRows);
            await context.SaveChangesAsync();
            allZones = allZones.Where(z => !legacyDemoIds.Contains(z.Id)).ToList();
        }

        // Semilla inicial exclusiva para Neiva y El Caguán (Huila). Nuevos municipios se agregan desde Administración.
        if (allZones.Count == 0)
        {
            var initialZones = new[]
            {
                new CoverageZone { Id = "zona-neiva-norte", Name = "Neiva - Zona Norte", City = "Neiva", Department = "Huila", ZoneType = "urbana", Order = 1, IsActive = true },
                new CoverageZone { Id = "zona-neiva-centro", Name = "Neiva - Centro y Occidente", City = "Neiva", Department = "Huila", ZoneType = "urbana", Order = 2, IsActive = true },
                new CoverageZone { Id = "zona-neiva-oriente", Name = "Neiva - Zona Oriente", City = "Neiva", Department = "Huila", ZoneType = "urbana", Order = 3, IsActive = true },
                new CoverageZone { Id = "zona-neiva-sur", Name = "Neiva - Zona Sur", City = "Neiva", Department = "Huila", ZoneType = "urbana", Order = 4, IsActive = true },
                new CoverageZone { Id = "zona-neiva-caguan", Name = "Corregimiento El Caguán", City = "Neiva", Department = "Huila", ZoneType = "rural", Order = 5, IsActive = true },
            };
            await context.CoverageZones.AddRangeAsync(initialZones);
            await context.SaveChangesAsync();

            // Vincular trabajadoras sembradas a sectores reales de Neiva y El Caguán
            var seedAssignments = new Dictionary<string, (string ZoneLabel, string ZoneId)>
            {
                ["usr-consultant-carolina"] = ("Neiva - Zona Sur", "zona-neiva-sur"),
                ["usr-leader-andrea"] = ("Neiva - Centro y Occidente", "zona-neiva-centro"),
                ["usr-consultant-paula"] = ("Neiva - Zona Norte", "zona-neiva-norte"),
                ["usr-consultant-diana"] = ("Corregimiento El Caguán", "zona-neiva-caguan"),
            };
            var allUsers = await context.Users.ToListAsync();
            var existingUserLinks = await context.UserCoverageZones.ToListAsync();
            foreach (var u in allUsers)
            {
                if (u.Id == "usr-director-yuli" && u.Zone.StartsWith("Zona 12", StringComparison.OrdinalIgnoreCase))
                    u.Zone = "Neiva - Coordinación Central";
                if (u.Id == "usr-assistant-laura" && u.Zone.StartsWith("Zona 12", StringComparison.OrdinalIgnoreCase))
                    u.Zone = "Sede Neiva";
                if (seedAssignments.TryGetValue(u.Id, out var map))
                {
                    if (u.Zone.StartsWith("Zona ", StringComparison.OrdinalIgnoreCase))
                        u.Zone = map.ZoneLabel;
                    if (!existingUserLinks.Any(l => l.UserId == u.Id && l.ZoneId == map.ZoneId))
                    {
                        await context.UserCoverageZones.AddAsync(new UserCoverageZone
                        {
                            UserId = u.Id,
                            ZoneId = map.ZoneId,
                            CreatedAt = DateTime.UtcNow
                        });
                    }
                }
            }
        }

        await context.SaveChangesAsync();
    }

    public static async Task EnrichC12PromosAndRelationsAsync(AppDbContext context)
    {
        var products = await context.Products.ToDictionaryAsync(p => p.Code.ToUpperInvariant());
        if (products.Count == 0) return;

        var seasonalSets = new HashSet<string> { "79968", "81117", "70844", "81123", "81122", "80875", "79701", "60121", "60099", "43875", "43882" };
        var promo2x1 = new HashSet<string> { "249", "6249", "4718" };
        var gifts = new Dictionary<string, string>
        {
            ["236"] = "Hydra-Lip Caramel Nude GRATIS",
            ["2035"] = "Loción Perfumada 200 ml GRATIS",
            ["2200"] = "Loción Temptation 200 ml GRATIS",
            ["2202"] = "Labial Líquido Iconic 67 GRATIS",
            ["1809"] = "Limpiador Facial Aqua Fix GRATIS",
            ["725"] = "Total Block Mini 30 g GRATIS",
            ["748"] = "Total Block Mini 30 g GRATIS",
            ["2037"] = "Desodorante Ohm Now GRATIS",
        };
        var variants = new Dictionary<string, string[]>
        {
            ["43846"] = new[] { "Talla 6 (Cód. 43846)", "Talla 7 (Cód. 43847)", "Talla 8 (Cód. 43848)", "Talla 9 (Cód. 43849)" },
            ["43560"] = new[] { "Inicial A", "Inicial C", "Inicial D", "Inicial E", "Inicial J", "Inicial L", "Inicial M", "Inicial S", "Inicial V" },
            ["5187"] = new[] { "1N Hidratante", "2N Hidratante", "3N Hidratante", "3N Matificante", "4N Matificante", "5N Matificante" },
            ["5106"] = new[] { "Tono 1N", "Tono 2N", "Tono 3N", "Tono 4N", "Tono 5N", "Tono 2C / 3C" },
            ["752"] = new[] { "Claro (Cód. 752)", "Mediano Claro (Cód. 753)", "Mediano (Cód. 754)" },
            ["4718"] = new[] { "2x Caramel Nude", "Caramel Nude + Amore Rojo", "Capuccino + Rose Nude", "Amore Rojo + Oh My Wine" },
            ["4894"] = new[] { "Amore Rojo", "Capuccino", "Oh My Wine", "Caramel Nude" },
            ["6249"] = new[] { "2x A Prueba de Agua (Cód. 6249)", "1x A Prueba de Agua + 1x Fácil Retirado (4681)" },
            ["249"] = new[] { "2x Xiss Clásica (Cód. 249)", "1x Xiss (249) + 1x Xiss Active (2214)", "2x Xiss Active (Cód. 2214)" },
            ["60099"] = new[] { "Bolsa Yanbal Kids (Cód. 60099)", "Bolsa Yanbal Baby (Cód. 60100)" },
        };

        bool anyUpdated = false;
        foreach (var (sku, prod) in products)
        {
            if (prod.CampaignId == null && (seasonalSets.Contains(sku) || gifts.ContainsKey(sku) || promo2x1.Contains(sku)))
            {
                prod.CampaignId = "camp-c12-2026";
                prod.IsPermanent = !seasonalSets.Contains(sku);
                anyUpdated = true;
            }

            if (prod.PromoType == "ninguna")
            {
                if (promo2x1.Contains(sku)) prod.PromoType = "dos_por_uno";
                else if (gifts.TryGetValue(sku, out var g)) { prod.PromoType = "con_obsequio"; prod.GiftName = g; }
                else if (seasonalSets.Contains(sku)) prod.PromoType = "combo";
                else if (prod.OriginalPrice.HasValue && prod.OriginalPrice > prod.Price) prod.PromoType = "descuento";
                anyUpdated = true;
            }

            if (prod.VariantsJson == "[]" && variants.TryGetValue(sku, out var vList))
            {
                prod.VariantsJson = JsonSerializer.Serialize(vList);
                anyUpdated = true;
            }

            if (prod.ConsultationQuestionsJson == "[]")
            {
                prod.ConsultationQuestionsJson = JsonSerializer.Serialize(BuildDefaultQuestionsForCategory(prod.Category));
                anyUpdated = true;
            }
        }

        if (C12RichSpecsExtensions.ApplyRealC12Specs(products))
        {
            anyUpdated = true;
        }

        if (!await context.RelatedProducts.AnyAsync())
        {
            var pairs = new (string srcSku, string relSku, string reason)[]
            {
                ("33", "780", "Potencia firmeza y relleno de líneas en tu rutina facial"),
                ("780", "169", "Hidrata profundamente antes del tratamiento filler"),
                ("1802", "331", "Indispensable proteger del sol para evitar nuevas manchas"),
                ("143", "33", "Combina crema reparadora + sérum antigravedad para mejores resultados"),
                ("169", "748", "Sella la hidratación diaria con protección solar sin grasa"),
                ("43865", "43866", "Aretes Brilia a juego con tu collar"),
                ("43865", "43846", "Completa el juego Brilia con la sortija ajustable por talla"),
                ("2042", "60121", "Ideal para entregar como regalo navideño listo"),
                ("802", "727", "Complementa tu rutina corporal con cuidado anti-frizz capilar"),
            };

            int order = 1;
            foreach (var (srcSku, relSku, reason) in pairs)
            {
                if (products.TryGetValue(srcSku, out var src) && products.TryGetValue(relSku, out var rel))
                {
                    await context.RelatedProducts.AddAsync(new RelatedProduct
                    {
                        Id = $"rel-{srcSku}-{relSku}",
                        ProductId = src.Id,
                        RelatedId = rel.Id,
                        Reason = reason,
                        Order = order++
                    });
                }
            }
            anyUpdated = true;
        }

        if (anyUpdated) await context.SaveChangesAsync();
    }

    private static string[] BuildDefaultQuestionsForCategory(string category) => category switch
    {
        "rostro" => new[]
        {
            "Verificar si la clienta tiene alergias, rosácea o piel sensible a activos.",
            "Confirmar tipo de piel (Normal, Grasa, Mixta, Seca, Sensible) y si usa protector solar diario."
        },
        "solar" => new[]
        {
            "Preguntar si prefiere acabado sin color o toque de color matificante.",
            "Confirmar exposición a pantallas o deporte al aire libre."
        },
        "maquillaje" => new[]
        {
            "Confirmar tono exacto / subtono y acabado (hidratante o matificante).",
            "Preguntar si tiene sensibilidad ocular o alergia a fragancias en labiales/máscaras."
        },
        "joyeria" => new[]
        {
            "Confirmar talla exacta de sortija (6-9) o letra inicial (A-Z) antes de cerrar pedido.",
            "Verificar si presenta alergia previa a bisutería (recordar línea hipoalergénica baño oro 24K)."
        },
        "ninos" => new[]
        {
            "Confirmar edad del bebé/niño y revisar antecedentes de piel atópica o alergias."
        },
        _ => new[]
        {
            "Consultar preferencias de aroma/familia olfativa o alergias tópicas previas.",
            "Confirmar si es compra personal o para regalo (ofrecer bolsa navideña)."
        }
    };
}
