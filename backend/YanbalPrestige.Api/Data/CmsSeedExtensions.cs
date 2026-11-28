using Microsoft.EntityFrameworkCore;
using YanbalPrestige.Api.Entities;

namespace YanbalPrestige.Api.Data;

/// <summary>
/// Limpia residuos sintéticos de pruebas de carga (k6 / batch) en CMS y prospectos,
/// migra el registro obsoleto catalog-c10 a Campaña C12 y garantiza contenido inicial válido.
/// </summary>
public static class CmsSeedExtensions
{
    public static async Task EnsureCleanCmsSeedAsync(AppDbContext context)
    {
        var k6Videos = await context.VideoTips
            .Where(v => v.Id.Contains("-k6-") || v.Id.StartsWith("k6-") ||
                        (string.IsNullOrWhiteSpace(v.ThumbnailUrl) && v.Title.StartsWith("Rutina Dermo-Facial Paso a Paso ")))
            .ToListAsync();
        if (k6Videos.Count > 0) context.VideoTips.RemoveRange(k6Videos);

        var k6Tips = await context.Tips
            .Where(t => t.Id.Contains("-k6-") || t.Id.StartsWith("k6-"))
            .ToListAsync();
        if (k6Tips.Count > 0) context.Tips.RemoveRange(k6Tips);

        var k6Events = await context.Events
            .Where(e => e.Id.Contains("-k6-") || e.Id.StartsWith("k6-") || e.Title.Contains("VU "))
            .ToListAsync();
        if (k6Events.Count > 0) context.Events.RemoveRange(k6Events);

        var k6Slides = await context.HeroSlides
            .Where(s => s.Id.Contains("-k6-") || s.Id.StartsWith("k6-"))
            .ToListAsync();
        if (k6Slides.Count > 0) context.HeroSlides.RemoveRange(k6Slides);

        var k6Leads = await context.Leads
            .Where(l => l.Id.Contains("-k6-") || l.Id.StartsWith("k6-"))
            .ToListAsync();
        if (k6Leads.Count > 0) context.Leads.RemoveRange(k6Leads);

        await context.SaveChangesAsync();

        var oldCatalogs = await context.DigitalCatalogs
            .Where(c => c.Id == "catalog-c10" || c.CurrentCampaign.Contains("Campaña 10"))
            .ToListAsync();
        if (oldCatalogs.Count > 0)
        {
            context.DigitalCatalogs.RemoveRange(oldCatalogs);
            await context.SaveChangesAsync();
        }

        if (!await context.DigitalCatalogs.AnyAsync(c => c.IsActive))
        {
            var c12 = await context.DigitalCatalogs.FindAsync("catalog-c12");
            if (c12 == null)
            {
                await context.DigitalCatalogs.AddAsync(new DigitalCatalog
                {
                    Id = "catalog-c12",
                    CurrentCampaign = "Campaña C12 - 2026",
                    CatalogPdfUrl = "",
                    CoverImageUrl = "https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=800&q=80",
                    ValidUntil = "4 de Diciembre",
                    IsActive = true
                });
            }
            else
            {
                c12.IsActive = true;
                c12.CatalogPdfUrl = "";
            }
            await context.SaveChangesAsync();
        }

        if (!await context.HeroSlides.AnyAsync())
        {
            await context.HeroSlides.AddRangeAsync(
                new HeroSlide
                {
                    Id = "slide-1",
                    Title = "NUEVO GENACTIVE",
                    Subtitle = "SÉRUM FILLER ANTIARRUGAS",
                    Tag = "Lanzamiento Exclusivo",
                    BgGradient = "Ácido Hialurónico biotecnológico para líneas de expresión.",
                    ImageUrl = "https://images.unsplash.com/photo-1598440947619-2c35fc9aa908?auto=format&fit=crop&w=1200&q=80",
                    ButtonText = "Explorar Catálogo",
                    ButtonLink = "/catalogo",
                    Order = 0,
                    IsActive = true
                },
                new HeroSlide
                {
                    Id = "slide-2",
                    Title = "TOTAL BLOCK SPF 100",
                    Subtitle = "ULTRAPROTECCIÓN TOTAL",
                    Tag = "Línea N°1 en Latinoamérica",
                    BgGradient = "Defensa clínica multipantalla UVA, UVB y Luz Azul.",
                    ImageUrl = "https://images.unsplash.com/photo-1556228720-195a672e8a03?auto=format&fit=crop&w=1200&q=80",
                    ButtonText = "Explorar Catálogo",
                    ButtonLink = "/catalogo",
                    Order = 1,
                    IsActive = true
                }
            );
            await context.SaveChangesAsync();
        }

        if (!await context.VideoTips.AnyAsync())
        {
            await context.VideoTips.AddRangeAsync(
                new VideoTip
                {
                    Id = "v1",
                    Title = "Elixir de Vida: Rutina Anti-Edad",
                    Duration = "1:45 min",
                    ThumbnailUrl = "https://images.unsplash.com/photo-1598440947619-2c35fc9aa908?auto=format&fit=crop&w=600&q=80",
                    Category = "Masajes y rutina facial antiedad",
                    Order = 0,
                    IsActive = true
                },
                new VideoTip
                {
                    Id = "v2",
                    Title = "Extracto Divino: Cáliz de Uvilla",
                    Duration = "2:10 min",
                    ThumbnailUrl = "https://images.unsplash.com/photo-1620916566398-39f1143ab7be?auto=format&fit=crop&w=600&q=80",
                    Category = "Densidad dérmica para piel madura",
                    Order = 1,
                    IsActive = true
                },
                new VideoTip
                {
                    Id = "v3",
                    Title = "Aqua Fix: Hidratación Profunda",
                    Duration = "1:30 min",
                    ThumbnailUrl = "https://images.unsplash.com/photo-1556228720-195a672e8a03?auto=format&fit=crop&w=600&q=80",
                    Category = "Gel con triple ácido hialurónico",
                    Order = 2,
                    IsActive = true
                }
            );
            await context.SaveChangesAsync();
        }

        if (!await context.Events.AnyAsync())
        {
            await context.Events.AddRangeAsync(
                new EventItem
                {
                    Id = "ev-1",
                    Title = "Masterclass Automaquillaje Glow & Piel Madura",
                    Date = "Sábado, 28 de Noviembre",
                    Time = "3:00 PM - 5:30 PM",
                    Modality = "Presencial",
                    Location = "Sede Zorvela Norte / Salón de Belleza",
                    Image = "https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=600&q=80",
                    Description = "Preparación de piel con Sentiva, visagismo y aplicación de sombras y labiales.",
                    Spots = "12 Cupos Disponibles",
                    IsActive = true
                },
                new EventItem
                {
                    Id = "ev-2",
                    Title = "Oportunidad de Liderazgo: Genera Ingresos con tu Red",
                    Date = "Jueves, 3 de Diciembre",
                    Time = "7:00 PM - 8:15 PM",
                    Modality = "Virtual Vía Zoom",
                    Location = "Enlace exclusivo enviado por WhatsApp",
                    Image = "https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&w=600&q=80",
                    Description = "Descubre cómo ascender a Directora Independiente, bonos y viajes.",
                    Spots = "Entrada Libre con Registro Previo",
                    IsActive = true
                }
            );
            await context.SaveChangesAsync();
        }

        if (!await context.Tips.AnyAsync())
        {
            await context.Tips.AddRangeAsync(
                new Tip
                {
                    Id = "tip-aplicar-suero",
                    Title = "Cómo aplicar el suero sin desperdiciar producto",
                    Summary = "Tres gotas bien aplicadas rinden más que diez derramadas en la mano.",
                    Content = "La cantidad correcta son de dos a tres gotas para rostro, cuello y escote. Deposítalo en las yemas de los dedos, reparte con toques suaves y espera 60 segundos antes de la crema hidratante.",
                    Category = "Rutina",
                    Image = "https://images.unsplash.com/photo-1620916566398-39f1143ab7be?auto=format&fit=crop&w=1200&q=80",
                    Author = "Yuli Cortés",
                    Featured = true,
                    Order = 1,
                    IsActive = true
                },
                new Tip
                {
                    Id = "tip-rutina-noche",
                    Title = "El orden correcto de tu rutina de noche",
                    Summary = "De lo más ligero a lo más denso para maximizar la absorción nocturna.",
                    Content = "Primero lo acuoso, después lo oleoso: desmaquillante, limpiador suave, sérum concentrado, contorno de ojos con el dedo anular y crema selladora.",
                    Category = "Cuidado",
                    Image = "https://images.unsplash.com/photo-1556228720-195a672e8a03?auto=format&fit=crop&w=1200&q=80",
                    Author = "Yuli Cortés",
                    Featured = false,
                    Order = 2,
                    IsActive = true
                },
                new Tip
                {
                    Id = "tip-automaquillaje-trabajo",
                    Title = "Automaquillaje en 7 minutos para el trabajo",
                    Summary = "Un rostro luminoso y natural con cuatro productos esenciales.",
                    Content = "Aplica BB Cream hidratante o matificante según tu piel, corrector puntual, rubor cremoso, cejas peinadas, máscara y labial Hydra-Lip.",
                    Category = "Maquillaje",
                    Image = "https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?auto=format&fit=crop&w=1200&q=80",
                    Author = "Carolina Mejía",
                    Featured = false,
                    Order = 3,
                    IsActive = true
                }
            );
            await context.SaveChangesAsync();
        }
    }
}
