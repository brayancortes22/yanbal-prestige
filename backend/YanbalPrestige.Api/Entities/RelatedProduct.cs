using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace YanbalPrestige.Api.Entities;

/// <summary>
/// Asociación 3NF entre un producto y referencias recomendadas o en combo
/// para potenciar la efectividad del tratamiento y facilitar la venta cruzada.
/// </summary>
[Table("productos_relacionados")]
public class RelatedProduct
{
    [Key]
    [Column("id")]
    [MaxLength(50)]
    public string Id { get; set; } = Guid.NewGuid().ToString();

    [Required]
    [MaxLength(50)]
    [Column("producto_id")]
    public string ProductId { get; set; } = string.Empty;

    [Required]
    [MaxLength(50)]
    [Column("relacionado_id")]
    public string RelatedId { get; set; } = string.Empty;

    [MaxLength(200)]
    [Column("motivo")]
    public string Reason { get; set; } = string.Empty;

    [Column("orden")]
    public int Order { get; set; }
}
