using System.ComponentModel.DataAnnotations;

namespace YanbalPrestige.Api.DTOs;

/// <summary>
/// Contrato explícito para crear/editar productos. Antes el controlador
/// enlazaba directamente la entidad <c>Product</c>, lo que permitía
/// mass assignment sobre cualquier columna.
/// </summary>
public class ProductCreateUpdateDto
{
    public string? Id { get; set; }

    [Required(ErrorMessage = "El código SKU es obligatorio.")]
    [StringLength(50, MinimumLength = 1)]
    public string Code { get; set; } = string.Empty;

    [Required(ErrorMessage = "El nombre del producto es obligatorio.")]
    [StringLength(200, MinimumLength = 3)]
    public string Name { get; set; } = string.Empty;

    [Required(ErrorMessage = "La categoría es obligatoria.")]
    [MaxLength(50)]
    public string Category { get; set; } = string.Empty;

    /// <summary>Etiqueta visible; se usa para crear la categoría si no existe.</summary>
    [MaxLength(100)]
    public string CategoryLabel { get; set; } = string.Empty;

    [Range(100, 99999999, ErrorMessage = "El precio de venta debe ser mayor o igual a $100 COP.")]
    public decimal Price { get; set; }

    [Range(1, 99999999)]
    public decimal? OriginalPrice { get; set; }

    [MaxLength(500)]
    public string Image { get; set; } = string.Empty;

    /// <summary>Galería de fotos y videos del producto (máximo 10 en el servicio).</summary>
    public List<ProductMediaDto>? Media { get; set; }

    [MaxLength(2000)]
    public string Description { get; set; } = string.Empty;

    [MaxLength(50)]
    public string? Badge { get; set; }

    [MaxLength(2000)]
    public string UsageStepsJson { get; set; } = "[]";

    [MaxLength(1000)]
    public string ConsultantTip { get; set; } = string.Empty;

    [MaxLength(100)]
    public string BotanicalTitle { get; set; } = "Fórmula Botánica";

    [MaxLength(250)]
    public string BotanicalDesc { get; set; } = "Ingredientes activos puros";

    [MaxLength(100)]
    public string WarrantyTitle { get; set; } = "100% Original Yanbal";

    [MaxLength(250)]
    public string WarrantyDesc { get; set; } = "Garantía oficial de fábrica";

    [MaxLength(100)]
    public string CommitmentTitle { get; set; } = "Compromiso Zorvela";

    [MaxLength(2000)]
    public string CommitmentText { get; set; } = string.Empty;

    public bool IsActive { get; set; } = true;

    [MaxLength(50)]
    public string? CampaignId { get; set; }

    public bool IsPermanent { get; set; } = true;

    [Range(0, 100000)]
    public int? Stock { get; set; }

    [Range(0, 10000)]
    public int MinStockAlert { get; set; } = 3;

    [MaxLength(30)]
    public string PromoType { get; set; } = "ninguna";

    [MaxLength(200)]
    public string? GiftName { get; set; }

    [MaxLength(50)]
    public string? GiftSku { get; set; }

    [MaxLength(4000)]
    public string VariantsJson { get; set; } = "[]";

    [MaxLength(4000)]
    public string ConsultationQuestionsJson { get; set; } = "[]";

    [MaxLength(100)]
    public string? BrandLine { get; set; }

    [Range(0, 99999)]
    public decimal? NetContentValue { get; set; }

    [MaxLength(20)]
    public string? NetContentUnit { get; set; }

    [Range(1, 500)]
    public int? CatalogPage { get; set; }

    [Range(1, 99999999)]
    public decimal? CapitalizationPrice { get; set; }

    [MaxLength(4000)]
    public string PurchaseConditionJson { get; set; } = "{}";

    [MaxLength(8000)]
    public string VariantSkusJson { get; set; } = "[]";

    [MaxLength(6000)]
    public string CategorySpecsJson { get; set; } = "{}";

    public List<ProductRelationInputDto>? RelatedProducts { get; set; }
}

public record ProductRelationInputDto(
    [Required, MaxLength(50)] string RelatedId,
    [MaxLength(200)] string? Reason = null
);

public record ProductMediaDto(
    string Type,
    string Url,
    string? Alt
);

public class ProductFilterDto
{
    public string? Category { get; set; }
    public string? Query { get; set; }
    public bool OnlyActive { get; set; } = true;
}
