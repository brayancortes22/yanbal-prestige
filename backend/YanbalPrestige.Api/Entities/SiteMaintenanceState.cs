using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace YanbalPrestige.Api.Entities;

/// <summary>
/// Estado global de ventana de mantenimiento activable exclusivamente por el rol Developer.
/// Se almacena en la fila única id = 1 de `configuracion_mantenimiento`.
/// </summary>
[Table("configuracion_mantenimiento")]
public class SiteMaintenanceState
{
    [Key]
    [Column("id")]
    public int Id { get; set; } = 1;

    [Column("activo")]
    public bool IsActive { get; set; }

    [Column("mensaje")]
    [MaxLength(400)]
    public string Message { get; set; } =
        "Estamos realizando mejoras técnicas en ZORVELA para garantizar tu experiencia. Volvemos en breve.";

    [Column("retorno_estimado")]
    public DateTime? EstimatedReturnAt { get; set; }

    [Column("actualizado_por_id")]
    [MaxLength(50)]
    public string? UpdatedById { get; set; }

    [Column("actualizado_por_nombre")]
    [MaxLength(150)]
    public string? UpdatedByName { get; set; }

    [Column("actualizado_por_correo")]
    [MaxLength(150)]
    public string? UpdatedByEmail { get; set; }

    [Column("actualizado_en")]
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
}
