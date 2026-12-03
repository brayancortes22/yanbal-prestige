using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace YanbalPrestige.Api.Entities;

/// <summary>
/// Relación N:M en 3NF entre trabajadoras (consultoras/líderes) y zonas exactas de cobertura.
/// Evita cruces por subcadena de texto (ej. Neiva Sur vs. Corregimiento El Caguán).
/// </summary>
[Table("usuario_zonas_cobertura")]
public class UserCoverageZone
{
    [Required]
    [MaxLength(50)]
    [Column("usuario_id")]
    public string UserId { get; set; } = string.Empty;

    [Required]
    [MaxLength(50)]
    [Column("zona_id")]
    public string ZoneId { get; set; } = string.Empty;

    [Column("creado_en")]
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}
