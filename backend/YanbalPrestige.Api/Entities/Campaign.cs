using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace YanbalPrestige.Api.Entities;

/// <summary>
/// Temporada o campaña comercial con ventana de inicio y fin.
/// Cuando expira, el worker desactiva automáticamente los productos de temporada vinculados.
/// </summary>
[Table("campanas")]
public class Campaign
{
    [Key]
    [Column("id")]
    [MaxLength(50)]
    public string Id { get; set; } = Guid.NewGuid().ToString();

    [Required]
    [MaxLength(30)]
    [Column("codigo")]
    public string Code { get; set; } = string.Empty;

    [Required]
    [MaxLength(150)]
    [Column("nombre")]
    public string Name { get; set; } = string.Empty;

    [Column("descripcion")]
    public string Description { get; set; } = string.Empty;

    [Column("fecha_inicio")]
    public DateTime StartDate { get; set; }

    [Column("fecha_fin")]
    public DateTime EndDate { get; set; }

    [Column("activa")]
    public bool IsActive { get; set; } = true;

    [Column("desactivar_al_vencer")]
    public bool AutoDeactivateOnEnd { get; set; } = true;

    [Column("creado_en")]
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    [Column("actualizado_en")]
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;

    [NotMapped]
    public int? ReactivatedProductsCount { get; set; }
}
