using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using System.Text.Json.Serialization;

namespace YanbalPrestige.Api.Entities;

public class ProductMedia
{
    public string Type { get; set; } = "image";
    public string Url { get; set; } = string.Empty;
    public string? Alt { get; set; }
}

[Table("productos")]
public class Product
{
    [Key]
    [Column("id")]
    public string Id { get; set; } = Guid.NewGuid().ToString();

    [Column("codigo")]
    [MaxLength(50)]
    public string Code { get; set; } = string.Empty;

    [Column("nombre")]
    [MaxLength(200)]
    public string Name { get; set; } = string.Empty;

    [Column("categoria")]
    [MaxLength(50)]
    public string Category { get; set; } = string.Empty;

    /// <summary>Clave foránea a `categorias_producto` (3FN).</summary>
    [ForeignKey(nameof(Category))]
    public ProductCategory? CategoryRef { get; set; }

    /// <summary>
    /// Etiqueta de presentación calculada desde la tabla de categorías.
    /// No se persiste en `productos`: así se evita la dependencia transitiva
    /// que duplicaba el nombre de la categoría en cada producto.
    /// </summary>
    [NotMapped]
    public string CategoryLabel => CategoryRef?.Label ?? Category;

    [Column("precio", TypeName = "decimal(12,2)")]
    public decimal Price { get; set; }

    [Column("precio_original", TypeName = "decimal(12,2)")]
    public decimal? OriginalPrice { get; set; }

    [Column("imagen_url")]
    public string Image { get; set; } = string.Empty;

    /// <summary>Galería de fotos/videos serializada en la base de datos.</summary>
    [JsonIgnore]
    [Column("media_json")]
    public string MediaJson { get; set; } = "[]";

    /// <summary>Galería deserializada para la respuesta JSON.</summary>
    [NotMapped]
    public List<ProductMedia> Media { get; set; } = new();

    [Column("descripcion")]
    public string Description { get; set; } = string.Empty;

    [Column("badge")]
    [MaxLength(50)]
    public string? Badge { get; set; }

    [Column("modo_uso_json")]
    public string UsageStepsJson { get; set; } = "[]";

    [Column("tip_consultora")]
    public string ConsultantTip { get; set; } = string.Empty;

    [Column("botanical_title")]
    [MaxLength(100)]
    public string BotanicalTitle { get; set; } = "Fórmula Botánica";

    [Column("botanical_desc")]
    [MaxLength(200)]
    public string BotanicalDesc { get; set; } = "Ingredientes activos puros";

    [Column("warranty_title")]
    [MaxLength(100)]
    public string WarrantyTitle { get; set; } = "100% Original Yanbal";

    [Column("warranty_desc")]
    [MaxLength(200)]
    public string WarrantyDesc { get; set; } = "Garantía oficial de fábrica";

    [Column("commitment_title")]
    [MaxLength(100)]
    public string CommitmentTitle { get; set; } = "Compromiso Zorvela";

    [Column("commitment_text")]
    public string CommitmentText { get; set; } = "Fórmulas no testeadas en animales (Cruelty-Free), hipoalergénicas y enriquecidas con extractos botánicos de la biodiversidad andina.";

    [Column("activo")]
    public bool IsActive { get; set; } = true;

    // ── Temporada / Campaña, Inventario y Promociones de Cartilla ──────────

    [Column("campana_id")]
    [MaxLength(50)]
    public string? CampaignId { get; set; }

    [ForeignKey(nameof(CampaignId))]
    public Campaign? CampaignRef { get; set; }

    [NotMapped]
    public string? CampaignName => CampaignRef?.Name;

    [NotMapped]
    public DateTime? CampaignEndDate => CampaignRef?.EndDate;

    [Column("es_permanente")]
    public bool IsPermanent { get; set; } = true;

    [Column("stock")]
    public int? Stock { get; set; }

    [Column("stock_minimo")]
    public int MinStockAlert { get; set; } = 3;

    /// <summary>ninguna | descuento | combo | dos_por_uno | con_obsequio</summary>
    [Column("tipo_promocion")]
    [MaxLength(30)]
    public string PromoType { get; set; } = "ninguna";

    [Column("regalo_nombre")]
    [MaxLength(200)]
    public string? GiftName { get; set; }

    [Column("regalo_sku")]
    [MaxLength(50)]
    public string? GiftSku { get; set; }

    [Column("variantes_json")]
    public string VariantsJson { get; set; } = "[]";

    [Column("preguntas_asesoria_json")]
    public string ConsultationQuestionsJson { get; set; } = "[]";

    // ── Metadatos Oficiales de Cartilla (COL C12 + Entrenos privado) ────────

    [Column("linea_marca")]
    [MaxLength(100)]
    public string? BrandLine { get; set; }

    [Column("contenido_neto", TypeName = "decimal(10,2)")]
    public decimal? NetContentValue { get; set; }

    [Column("unidad_medida")]
    [MaxLength(20)]
    public string? NetContentUnit { get; set; }

    [Column("pagina_cartilla")]
    public int? CatalogPage { get; set; }

    /// <summary>Uso interno exclusivo del equipo de ventas (nunca público).</summary>
    [Column("precio_capitalizacion", TypeName = "decimal(12,2)")]
    public decimal? CapitalizationPrice { get; set; }

    [Column("condicion_compra_json")]
    public string PurchaseConditionJson { get; set; } = "{}";

    [Column("variantes_sku_json")]
    public string VariantSkusJson { get; set; } = "[]";

    [Column("ficha_categoria_json")]
    public string CategorySpecsJson { get; set; } = "{}";

    [NotMapped]
    public List<ProductRelationItem> RelatedProducts { get; set; } = new();
}

public class ProductRelationItem
{
    public string RelatedId { get; set; } = string.Empty;
    public string Code { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public decimal Price { get; set; }
    public string Image { get; set; } = string.Empty;
    public string Reason { get; set; } = string.Empty;
}
