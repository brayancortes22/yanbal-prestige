using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace YanbalPrestige.Api.Entities;

[Table("pdf_ai_extraccion_cache")]
public class PdfAiExtractionCache
{
    [Key]
    [Column("page_hash")]
    [MaxLength(64)]
    public string PageHash { get; set; } = string.Empty;

    [Column("provider_model")]
    [MaxLength(100)]
    public string ProviderModel { get; set; } = string.Empty;

    [Column("response_json")]
    public string ResponseJson { get; set; } = string.Empty;

    [Column("creado_en")]
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}
