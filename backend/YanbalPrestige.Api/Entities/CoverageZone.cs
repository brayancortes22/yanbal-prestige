using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace YanbalPrestige.Api.Entities;

/// <summary>
/// Zona oficial de cobertura comercial para emparejar pedidos web con equipos locales
/// mediante ID exacto (sin cruces difusos entre zona urbana y corregimientos rurales).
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

    /// <summary>Clasificación geográfica: urbana, periferica, rural, municipio.</summary>
    [MaxLength(30)]
    [Column("tipo_zona")]
    public string ZoneType { get; set; } = "urbana";

    [MaxLength(50)]
    [Column("lider_responsable_id")]
    public string? ResponsibleLeaderId { get; set; }

    [MaxLength(30)]
    [Column("whatsapp_respaldo")]
    public string? FallbackWhatsapp { get; set; }

    [Column("activa")]
    public bool IsActive { get; set; } = true;

    [MaxLength(50)]
    [Column("ultima_consultora_id")]
    public string? LastAssignedConsultantId { get; set; }

    [Column("orden")]
    public int Order { get; set; }
}
