using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace YanbalPrestige.Api.Entities;

/// <summary>
/// Zona oficial de cobertura comercial para emparejar pedidos web con equipos locales
/// y persistir el cursor de rotación round-robin entre trabajadoras.
/// </summary>
[Table("zonas_cobertura")]
public class CoverageZone
{
    [Key]
    [Column("id")]
    [MaxLength(50)]
    public string Id { get; set; } = Guid.NewGuid().ToString();

    [Required]
    [MaxLength(100)]
    [Column("nombre")]
    public string Name { get; set; } = string.Empty;

    [Required]
    [MaxLength(100)]
    [Column("ciudad")]
    public string City { get; set; } = string.Empty;

    [MaxLength(100)]
    [Column("departamento")]
    public string Department { get; set; } = string.Empty;

    [Column("activa")]
    public bool IsActive { get; set; } = true;

    [MaxLength(50)]
    [Column("ultima_consultora_id")]
    public string? LastAssignedConsultantId { get; set; }

    [Column("orden")]
    public int Order { get; set; }
}
