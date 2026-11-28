using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.OutputCaching;
using YanbalPrestige.Api.Common.Security;
using YanbalPrestige.Api.DTOs;
using YanbalPrestige.Api.Entities;
using YanbalPrestige.Api.Services.Interfaces;

namespace YanbalPrestige.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class CatalogController : ControllerBase
{
    private readonly ICatalogService _catalogService;
    private readonly IOutputCacheStore _cache;
    private readonly IAuditService _audit;
    private readonly IAiCatalogExtractorService _aiExtractor;

    public CatalogController(
        ICatalogService catalogService,
        IOutputCacheStore cache,
        IAuditService audit,
        IAiCatalogExtractorService aiExtractor)
    {
        _catalogService = catalogService;
        _cache = cache;
        _audit = audit;
        _aiExtractor = aiExtractor;
    }

    private string CurrentUserId => User.FindFirstValue(ClaimTypes.NameIdentifier) ?? User.Identity?.Name ?? "directora";

    private Task EvictCatalogAsync() =>
        _cache.EvictByTagAsync("catalog", HttpContext.RequestAborted).AsTask();

    private bool IsStaffUser =>
        User.Identity?.IsAuthenticated == true && !User.IsInRole(AuthRoles.Client);

    [HttpGet("products")]
    [AllowAnonymous]
    [OutputCache(PolicyName = "PublicCatalog")]
    public async Task<IActionResult> GetProducts([FromQuery] string? category, [FromQuery] string? q, [FromQuery] bool onlyActive = true)
    {
        var filter = new ProductFilterDto { Category = category, Query = q, OnlyActive = onlyActive };
        var products = await _catalogService.GetProductsAsync(filter, includeStaffPricing: false);
        return Ok(products);
    }

    /// <summary>Catálogo privado para trabajadoras: incluye precio de capitalización (nunca cacheado en caché público).</summary>
    [HttpGet("products/staff")]
    [Authorize(Roles = AuthRoles.SalesTeam)]
    public async Task<IActionResult> GetStaffProducts([FromQuery] string? category, [FromQuery] string? q, [FromQuery] bool onlyActive = false)
    {
        var filter = new ProductFilterDto { Category = category, Query = q, OnlyActive = onlyActive };
        var products = await _catalogService.GetProductsAsync(filter, includeStaffPricing: true);
        return Ok(products);
    }

    [HttpGet("products/{id}")]
    [AllowAnonymous]
    public async Task<IActionResult> GetProductById(string id)
    {
        var product = await _catalogService.GetProductByIdAsync(id, includeStaffPricing: IsStaffUser);
        if (product == null) return NotFound(new { message = "Producto no encontrado." });
        return Ok(product);
    }

    [HttpPost("products")]
    [Authorize(Roles = AuthRoles.ContentManagers)]
    public async Task<IActionResult> SaveProduct([FromBody] ProductCreateUpdateDto product)
    {
        var errors = Services.Implementations.ProductValidationHelper.Validate(product);
        if (errors.Count > 0)
        {
            return BadRequest(new { message = errors[0], errors });
        }

        var existingByCode = await _catalogService.GetProductByCodeAsync(product.Code);
        if (existingByCode != null && !string.Equals(existingByCode.Id, product.Id, StringComparison.OrdinalIgnoreCase))
        {
            return Conflict(new
            {
                message = $"El código SKU {existingByCode.Code} ya está registrado en \"{existingByCode.Name}\". Edita ese producto existente o usa otro SKU."
            });
        }

        var ip = HttpContext.Connection.RemoteIpAddress?.ToString();
        var saved = await _catalogService.SaveProductAsync(product);
        await EvictCatalogAsync();

        await _audit.LogAsync(CurrentUserId, "GUARDAR_PRODUCTO", "productos", saved.Id,
            new { saved.Code, saved.Name, saved.Price, saved.Category }, ip);

        return Ok(saved);
    }

    [HttpPost("products/batch")]
    [Authorize(Roles = AuthRoles.ContentManagers)]
    public async Task<IActionResult> SaveProductBatch([FromBody] List<ProductCreateUpdateDto> products)
    {
        if (products == null || products.Count == 0)
            return BadRequest(new { message = "Debes enviar al menos un producto para importar." });

        if (products.Count > 500)
            return BadRequest(new { message = "El lote no puede superar 500 productos por solicitud." });

        var rowErrors = new List<object>();
        var seenSkus = new HashSet<string>(StringComparer.OrdinalIgnoreCase);

        for (var idx = 0; idx < products.Count; idx++)
        {
            var item = products[idx];
            var errors = Services.Implementations.ProductValidationHelper.Validate(item);
            var cleanSku = (item.Code ?? string.Empty).Trim().ToUpperInvariant();
            if (!string.IsNullOrEmpty(cleanSku) && !seenSkus.Add(cleanSku))
                errors.Add($"SKU duplicado dentro del mismo lote: {cleanSku}.");

            if (errors.Count > 0)
                rowErrors.Add(new { index = idx + 1, sku = cleanSku, name = item.Name, errors });
        }

        if (rowErrors.Count > 0)
        {
            return BadRequest(new
            {
                message = $"Se rechazó el lote porque {rowErrors.Count} producto(s) no cumplen las validaciones obligatorias.",
                rowErrors = rowErrors.Take(25).ToList()
            });
        }

        var ip = HttpContext.Connection.RemoteIpAddress?.ToString();
        var savedList = new List<Product>();

        foreach (var p in products)
        {
            var saved = await _catalogService.SaveProductAsync(p);
            savedList.Add(saved);
        }

        await EvictCatalogAsync();

        await _audit.LogAsync(CurrentUserId, "IMPORTAR_LOTE_PRODUCTOS", "productos", null,
            new { totalImportados = savedList.Count, skus = savedList.Select(s => s.Code).Take(10).ToList() }, ip);

        return Ok(new { success = true, count = savedList.Count, products = savedList });
    }

    [HttpPatch("products/{id}/toggle")]
    [Authorize(Roles = AuthRoles.ContentManagers)]
    public async Task<IActionResult> ToggleProduct(string id)
    {
        var ip = HttpContext.Connection.RemoteIpAddress?.ToString();
        var success = await _catalogService.ToggleProductStatusAsync(id);
        if (!success) return NotFound();
        await EvictCatalogAsync();

        await _audit.LogAsync(CurrentUserId, "TOGGLE_PRODUCTO", "productos", id, null, ip);
        return Ok(new { success = true });
    }

    [HttpDelete("products/{id}")]
    [Authorize(Roles = AuthRoles.ContentManagers)]
    public async Task<IActionResult> DeleteProduct(string id)
    {
        var ip = HttpContext.Connection.RemoteIpAddress?.ToString();
        var success = await _catalogService.DeleteProductAsync(id);
        if (!success) return NotFound();
        await EvictCatalogAsync();

        await _audit.LogAsync(CurrentUserId, "ELIMINAR_PRODUCTO", "productos", id, null, ip);
        return Ok(new { success = true });
    }

    [HttpGet("pdf-ai-status")]
    [Authorize(Roles = AuthRoles.ContentManagers)]
    public IActionResult GetPdfAiStatus() => Ok(_aiExtractor.GetStatus());

    [HttpPost("pdf-ai-extract")]
    [Authorize(Roles = AuthRoles.ContentManagers)]
    public async Task<IActionResult> ExtractPdfPageWithAi([FromBody] PdfAiPageRequestDto request, CancellationToken ct)
    {
        var result = await _aiExtractor.ExtractPageAsync(request, ct);
        return Ok(result);
    }
}
