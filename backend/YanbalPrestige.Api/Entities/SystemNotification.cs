using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace YanbalPrestige.Api.Entities;

/// <summary>
/// Aviso operativo para trabajadoras, líderes de zona, administración y soporte:
/// pedidos web asignados por zona, alertas de stock/agotados o cierres de campaña.
/// </summary>
[Table("notificaciones_sistema")]
public class SystemNotification
{
    [Key]
    [Column("id")]
    [MaxLength(50)]
    public string Id { get; set; } = Guid.NewGuid().ToString();

    [MaxLength(50)]
    [Column("usuario_id")]
    public string? UserId { get; set; }

    [MaxLength(30)]
    [Column("rol_destino")]
    public string? TargetRole { get; set; }

    [Required]
    [MaxLength(40)]
    [Column("tipo")]
    public string Type { get; set; } = "sistema";

    [Required]
    [MaxLength(150)]
    [Column("titulo")]
    public string Title { get; set; } = string.Empty;

    [Required]
    [MaxLength(500)]
    [Column("mensaje")]
    public string Message { get; set; } = string.Empty;

    [MaxLength(80)]
    [Column("referencia_id")]
    public string? ReferenceId { get; set; }

    [MaxLength(150)]
    [Column("ruta_destino")]
    public string? TargetRoute { get; set; }

    [Column("leida")]
    public bool IsRead { get; set; }

    [Column("creado_en")]
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    /// <summary>Genera un ID único acotado a VARCHAR(50) para evitar desbordes SQL.</summary>
    public static string CreateId(string prefix = "notif")
    {
        var clean = string.IsNullOrWhiteSpace(prefix) ? "notif" : prefix.Trim().ToLowerInvariant();
        if (clean.Length > 16) clean = clean[..16];
        return $"{clean}-{Guid.NewGuid():N}";
    }

    public static string Truncate(string? value, int maxLen) =>
        string.IsNullOrEmpty(value) ? string.Empty : (value.Length > maxLen ? value[..maxLen] : value);
}
