using YanbalPrestige.Api.DTOs;
using YanbalPrestige.Api.Entities;

namespace YanbalPrestige.Api.Services.Interfaces;

public interface ICatalogService
{
    Task<List<Product>> GetProductsAsync(ProductFilterDto filter, bool includeStaffPricing = false);
    Task<Product?> GetProductByIdAsync(string id, bool includeStaffPricing = false);
    Task<Product?> GetProductByCodeAsync(string code);
    Task<Product> SaveProductAsync(ProductCreateUpdateDto dto);
    Task<List<Product>> SaveProductBatchAsync(IReadOnlyList<ProductCreateUpdateDto> products, CancellationToken ct = default);
    Task<bool> ToggleProductStatusAsync(string id);
    Task<bool> DeleteProductAsync(string id);
}
