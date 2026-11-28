using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace YanbalPrestige.Api.Entities;

/// <summary>
/// Registro estructurado de navegación, acciones clave (facturas, descargas,
/// publicaciones) y errores JS/API para diagnóstico técnico y mantenimiento.
/// Nunca almacena contraseñas, tokens JWT ni payloads sensibles (Ley 1581).
/// </summary>
[Table("registro_actividad_usuarios")]
public class ActivityLog
{
    [Key]
    [Column("id")]
    [DatabaseGenerated(DatabaseGeneratedOption.Identity)]
    public long Id { get; set; }

    [Column("sesion_id")]
    [MaxLength(64)]
    public string SessionId { get; set; } = "anon";

    [Column("actor_id")]
    [MaxLength(50)]
    public string? ActorId { get; set; }

    [Column("actor_nombre")]
    [MaxLength(150)]
    public string? ActorName { get; set; }

    [Column("actor_correo")]
    [MaxLength(150)]
    public string? ActorEmail { get; set; }

    [Column("actor_rol")]
    [MaxLength(40)]
    public string ActorRole { get; set; } = "Visitante";

    [Column("categoria")]
    [Required]
    [MaxLength(30)]
    public string Category { get; set; } = "navigation";

    [Column("severidad")]
    [Required]
    [MaxLength(16)]
    public string Severity { get; set; } = "info";

    [Column("ruta")]
    [Required]
    [MaxLength(200)]
    public string Route { get; set; } = "/";

    [Column("accion")]
    [Required]
    [MaxLength(100)]
    public string ActionName { get; set; } = string.Empty;

    [Column("detalle")]
    [MaxLength(800)]
    public string? Detail { get; set; }

    [Column("metadata_json")]
    [MaxLength(2000)]
    public string? MetadataJson { get; set; }

    [Column("ip")]
    [MaxLength(45)]
    public string? IpAddress { get; set; }

    [Column("user_agent")]
    [MaxLength(220)]
    public string? UserAgent { get; set; }

    [Column("creado_en")]
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}
