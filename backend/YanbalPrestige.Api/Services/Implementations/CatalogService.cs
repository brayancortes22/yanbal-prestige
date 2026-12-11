using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using YanbalPrestige.Api.Common.Security;
using YanbalPrestige.Api.Data;
using YanbalPrestige.Api.DTOs;
using YanbalPrestige.Api.Entities;
using YanbalPrestige.Api.Services.Interfaces;

namespace YanbalPrestige.Api.Services.Implementations;

public class CatalogService : ICatalogService
{
    private readonly AppDbContext _context;
    private readonly IMediaStorageService _mediaService;

    public CatalogService(AppDbContext context, IMediaStorageService mediaService)
    {
        _context = context;
        _mediaService = mediaService;
    }

    public async Task<List<Product>> GetProductsAsync(ProductFilterDto filter, bool includeStaffPricing = false)
    {
        IQueryable<Product> query = _context.Products
            .AsNoTracking()
            .Include(p => p.CategoryRef)
            .Include(p => p.CampaignRef);

        if (filter.OnlyActive)
        {
            var colombiaNow = DateTime.UtcNow.AddHours(-5);
            query = query.Where(p =>
                p.IsActive &&
                (p.IsPermanent || p.CampaignRef == null || (p.CampaignRef.IsActive && p.CampaignRef.EndDate > colombiaNow)));
        }

        if (!string.IsNullOrWhiteSpace(filter.Category) && filter.Category.ToLower() != "all")
        {
            query = query.Where(p => p.Category == filter.Category);
        }

        if (!string.IsNullOrWhiteSpace(filter.Query))
        {
            var term = filter.Query.Trim().ToLower();
            query = query.Where(p => p.Name.ToLower().Contains(term)
                                  || p.Code.ToLower().Contains(term)
                                  || p.Description.ToLower().Contains(term)
                                  || (p.BrandLine != null && p.BrandLine.ToLower().Contains(term)));
        }

        var products = await query.ToListAsync();
        if (!includeStaffPricing)
        {
            foreach (var prod in products) prod.CapitalizationPrice = null;
        }
        HydrateMedia(products);
        await HydrateRelatedAsync(products);
        return products;
    }

    public async Task<Product?> GetProductByIdAsync(string id, bool includeStaffPricing = false)
    {
        var product = await _context.Products.AsNoTracking()
            .Include(p => p.CategoryRef)
            .Include(p => p.CampaignRef)
            .FirstOrDefaultAsync(p => p.Id == id);

        if (product != null)
        {
            if (!includeStaffPricing) product.CapitalizationPrice = null;
            HydrateMedia(new[] { product });
            await HydrateRelatedAsync(new[] { product });
        }
        return product;
    }

    public async Task<Product?> GetProductByCodeAsync(string code)
    {
        var clean = (code ?? string.Empty).Trim();
        if (string.IsNullOrEmpty(clean)) return null;
        return await _context.Products.AsNoTracking()
            .FirstOrDefaultAsync(p => p.Code == clean);
    }

    private async Task HydrateRelatedAsync(IEnumerable<Product> products)
    {
        var list = products.ToList();
        if (list.Count == 0) return;

        var ids = list.Select(p => p.Id).ToList();
        var relRows = await _context.RelatedProducts.AsNoTracking()
            .Where(r => ids.Contains(r.ProductId))
            .OrderBy(r => r.Order)
            .ToListAsync();

        if (relRows.Count == 0) return;

        var targetIds = relRows.Select(r => r.RelatedId).Distinct().ToList();
        var targets = await _context.Products.AsNoTracking()
            .Where(p => targetIds.Contains(p.Id))
            .ToDictionaryAsync(p => p.Id);

        foreach (var prod in list)
        {
            prod.RelatedProducts = relRows
                .Where(r => r.ProductId == prod.Id && targets.ContainsKey(r.RelatedId))
                .Select(r =>
                {
                    var t = targets[r.RelatedId];
                    return new ProductRelationItem
                    {
                        RelatedId = t.Id,
                        Code = t.Code,
                        Name = t.Name,
                        Price = t.Price,
                        Image = t.Image,
                        Reason = r.Reason
                    };
                })
                .ToList();
        }
    }

    private static List<ProductMedia> ParseMedia(string? json)
    {
        if (string.IsNullOrWhiteSpace(json)) return new List<ProductMedia>();
        try
        {
            return JsonSerializer.Deserialize<List<ProductMedia>>(json) ?? new List<ProductMedia>();
        }
        catch (JsonException)
        {
            return new List<ProductMedia>();
        }
    }

    private static void HydrateMedia(IEnumerable<Product> products)
    {
        foreach (var product in products)
        {
            product.Media = ParseMedia(product.MediaJson);
        }
    }

    public async Task<Product> SaveProductAsync(ProductCreateUpdateDto dto)
    {
        var newMedia = SanitizeMedia(dto.Media);

        string? resolvedCampaignId = null;
        if (!string.IsNullOrWhiteSpace(dto.CampaignId))
        {
            var campKey = dto.CampaignId.Trim();
            var matchedCampaign = await _context.Campaigns.AsNoTracking()
                .FirstOrDefaultAsync(c => c.Id == campKey || c.Code == campKey);
            resolvedCampaignId = matchedCampaign?.Id;
        }

        var product = new Product
        {
            Id = string.IsNullOrWhiteSpace(dto.Id) ? Guid.NewGuid().ToString() : dto.Id,
            Code = dto.Code.Trim(),
            Name = dto.Name.Trim(),
            Category = dto.Category.Trim(),
            Price = dto.Price,
            OriginalPrice = dto.OriginalPrice,
            Image = dto.Image,
            Description = dto.Description,
            Badge = dto.Badge,
            UsageStepsJson = dto.UsageStepsJson,
            ConsultantTip = dto.ConsultantTip,
            BotanicalTitle = dto.BotanicalTitle,
            BotanicalDesc = dto.BotanicalDesc,
            WarrantyTitle = dto.WarrantyTitle,
            WarrantyDesc = dto.WarrantyDesc,
            CommitmentTitle = dto.CommitmentTitle,
            CommitmentText = dto.CommitmentText,
            IsActive = dto.IsActive,
            CampaignId = resolvedCampaignId,
            IsPermanent = dto.IsPermanent,
            Stock = dto.Stock,
            MinStockAlert = dto.MinStockAlert,
            PromoType = string.IsNullOrWhiteSpace(dto.PromoType) ? "ninguna" : dto.PromoType.Trim(),
            GiftName = string.IsNullOrWhiteSpace(dto.GiftName) ? null : dto.GiftName.Trim(),
            GiftSku = string.IsNullOrWhiteSpace(dto.GiftSku) ? null : dto.GiftSku.Trim(),
            VariantsJson = string.IsNullOrWhiteSpace(dto.VariantsJson) ? "[]" : dto.VariantsJson,
            ConsultationQuestionsJson = string.IsNullOrWhiteSpace(dto.ConsultationQuestionsJson) ? "[]" : dto.ConsultationQuestionsJson,
            BrandLine = string.IsNullOrWhiteSpace(dto.BrandLine) ? null : dto.BrandLine.Trim(),
            NetContentValue = dto.NetContentValue,
            NetContentUnit = string.IsNullOrWhiteSpace(dto.NetContentUnit) ? null : dto.NetContentUnit.Trim().ToLowerInvariant(),
            CatalogPage = dto.CatalogPage,
            CapitalizationPrice = dto.CapitalizationPrice,
            PurchaseConditionJson = string.IsNullOrWhiteSpace(dto.PurchaseConditionJson) ? "{}" : dto.PurchaseConditionJson,
            VariantSkusJson = string.IsNullOrWhiteSpace(dto.VariantSkusJson) ? "[]" : dto.VariantSkusJson,
            CategorySpecsJson = string.IsNullOrWhiteSpace(dto.CategorySpecsJson) ? "{}" : dto.CategorySpecsJson,
            // Si el cliente no envía la galería, se conserva la existente.
            MediaJson = dto.Media == null
                ? "[]"
                : JsonSerializer.Serialize(newMedia),
            Media = dto.Media == null ? new List<ProductMedia>() : newMedia,
        };

        // Garantiza la integridad referencial: la categoría debe existir.
        var category = await _context.ProductCategories.FindAsync(product.Category);
        if (category == null)
        {
            category = new ProductCategory
            {
                Code = product.Category,
                Label = string.IsNullOrWhiteSpace(dto.CategoryLabel)
                    ? product.Category
                    : dto.CategoryLabel.Trim(),
            };
            await _context.ProductCategories.AddAsync(category);
        }

        var existing = await _context.Products
            .FirstOrDefaultAsync(p => p.Id == product.Id || p.Code == product.Code);
        if (existing == null)
        {
            await _context.Products.AddAsync(product);
        }
        else
        {
            product.Id = existing.Id;
            // Autolimpieza: purga la imagen física anterior si fue reemplazada.
            if (!string.IsNullOrWhiteSpace(existing.Image) &&
                existing.Image != product.Image &&
                existing.Image.Contains("/uploads/"))
            {
                _mediaService.DeleteFile(existing.Image);
            }

            // Si el cliente no envió galería, no se toca la que ya existe.
            if (dto.Media == null)
            {
                product.MediaJson = existing.MediaJson;
                product.Media = ParseMedia(existing.MediaJson);
            }
            else
            {
                // Purga los archivos de la galería que ya no están en la nueva
                // lista (fotos/videos retirados o reemplazados).
                var keep = new HashSet<string>(
                    newMedia.Select(m => m.Url),
                    StringComparer.OrdinalIgnoreCase);
                keep.Add(product.Image);

                foreach (var old in ParseMedia(existing.MediaJson))
                {
                    if (!keep.Contains(old.Url))
                        DeleteStoredFile(old.Url);
                }
            }

            _context.Entry(existing).CurrentValues.SetValues(product);
        }

        await _context.SaveChangesAsync();

        if (dto.RelatedProducts != null)
        {
            var oldRels = await _context.RelatedProducts
                .Where(r => r.ProductId == product.Id)
                .ToListAsync();
            if (oldRels.Count > 0) _context.RelatedProducts.RemoveRange(oldRels);

            int relOrder = 1;
            var seenRel = new HashSet<string>(StringComparer.OrdinalIgnoreCase) { product.Id };
            foreach (var rel in dto.RelatedProducts)
            {
                if (string.IsNullOrWhiteSpace(rel.RelatedId) || !seenRel.Add(rel.RelatedId)) continue;
                var targetExists = await _context.Products.AnyAsync(p => p.Id == rel.RelatedId);
                if (!targetExists) continue;
                await _context.RelatedProducts.AddAsync(new RelatedProduct
                {
                    Id = $"rel-{product.Id}-{rel.RelatedId}",
                    ProductId = product.Id,
                    RelatedId = rel.RelatedId,
                    Reason = (rel.Reason ?? string.Empty).Trim(),
                    Order = relOrder++
                });
            }
            await _context.SaveChangesAsync();
        }

        if (product.Stock.HasValue && product.Stock.Value <= product.MinStockAlert)
        {
            await _context.Notifications.AddAsync(new SystemNotification
            {
                Id = SystemNotification.CreateId("notif-stk"),
                TargetRole = AuthRoles.Director,
                Type = product.Stock.Value <= 0 ? "producto_agotado" : "stock_bajo",
                Title = SystemNotification.Truncate(product.Stock.Value <= 0 ? $"Producto agotado: {product.Code}" : $"Stock bajo: {product.Code}", 150),
                Message = SystemNotification.Truncate($"{product.Name} tiene {product.Stock.Value} unidad(es) disponible(s) (mínimo alerta: {product.MinStockAlert}).", 500),
                ReferenceId = product.Id,
                TargetRoute = "/admin/catalogo",
                CreatedAt = DateTime.UtcNow
            });
            await _context.SaveChangesAsync();
        }

        product.CategoryRef = category;
        if (!string.IsNullOrWhiteSpace(product.CampaignId))
        {
            // FindAsync mantiene la entidad Campaign rastreada como Unchanged en el mismo DbContext,
            // evitando que EF Core intente re-insertarla en campanas al guardar el siguiente producto
            // del lote o el registro de auditoría posterior.
            product.CampaignRef = await _context.Campaigns.FindAsync(product.CampaignId);
        }
        await HydrateRelatedAsync(new[] { product });
        return product;
    }

    public async Task<List<Product>> SaveProductBatchAsync(IReadOnlyList<ProductCreateUpdateDto> products, CancellationToken ct = default)
    {
        var savedList = new List<Product>(products.Count);
        var strategy = _context.Database.CreateExecutionStrategy();
        await strategy.ExecuteAsync(async () =>
        {
            await using var tx = await _context.Database.BeginTransactionAsync(ct);
            savedList.Clear();
            foreach (var p in products)
            {
                savedList.Add(await SaveProductAsync(p));
            }
            await tx.CommitAsync(ct);
        });
        return savedList;
    }

    public async Task<bool> ToggleProductStatusAsync(string id)
    {
        var product = await _context.Products.FindAsync(id);
        if (product == null) return false;
        product.IsActive = !product.IsActive;
        await _context.SaveChangesAsync();
        return true;
    }

    public async Task<bool> DeleteProductAsync(string id)
    {
        var product = await _context.Products.FindAsync(id);
        if (product == null) return false;

        // Autolimpieza completa: se borran la portada y todos los archivos de
        // la galería para no dejar basura en el almacenamiento del VPS.
        var toDelete = new HashSet<string>(StringComparer.OrdinalIgnoreCase)
        {
            product.Image ?? string.Empty
        };
        foreach (var media in ParseMedia(product.MediaJson))
            toDelete.Add(media.Url);

        foreach (var url in toDelete)
            DeleteStoredFile(url);

        _context.Products.Remove(product);
        await _context.SaveChangesAsync();
        return true;
    }

    /// <summary>
    /// Normaliza la galería recibida: solo tipos válidos, URL no vacía,
    /// sin duplicados y como máximo 10 elementos.
    /// </summary>
    private static List<ProductMedia> SanitizeMedia(List<ProductMediaDto>? media)
    {
        if (media == null || media.Count == 0) return new List<ProductMedia>();

        var result = new List<ProductMedia>();
        var seen = new HashSet<string>(StringComparer.OrdinalIgnoreCase);

        foreach (var item in media)
        {
            if (item == null || string.IsNullOrWhiteSpace(item.Url)) continue;

            var url = item.Url.Trim();
            if (!seen.Add(url)) continue;

            var type = string.Equals(item.Type, "video", StringComparison.OrdinalIgnoreCase)
                ? "video"
                : "image";

            result.Add(new ProductMedia
            {
                Type = type,
                Url = url,
                Alt = string.IsNullOrWhiteSpace(item.Alt) ? null : item.Alt.Trim(),
            });

            if (result.Count == 10) break;
        }

        return result;
    }

    /// <summary>Borra del disco solo rutas servidas por /uploads/.</summary>
    private void DeleteStoredFile(string? url)
    {
        if (string.IsNullOrWhiteSpace(url)) return;
        if (!url.Contains("/uploads/", StringComparison.OrdinalIgnoreCase)) return;

        try
        {
            _mediaService.DeleteFile(url);
        }
        catch
        {
            // Un archivo ya ausente no debe impedir borrar el producto.
        }
    }
}
