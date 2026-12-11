using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace YanbalPrestige.Api.Entities;

[Table("configuracion_secciones")]
public class SiteSectionConfig
{
    [Key]
    [Column("clave")]
    [MaxLength(80)]
    public string Key { get; set; } = string.Empty;

    [Column("contenido_json", TypeName = "longtext")]
    public string JsonPayload { get; set; } = "{}";

    [Column("actualizado_en")]
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;

    [Column("actualizado_por")]
    [MaxLength(120)]
    public string? UpdatedBy { get; set; }
}
