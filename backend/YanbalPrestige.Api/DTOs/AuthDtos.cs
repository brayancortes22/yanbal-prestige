using System.ComponentModel.DataAnnotations;
using YanbalPrestige.Api.Common.Enums;

namespace YanbalPrestige.Api.DTOs;

public class LoginRequestDto
{
    [Required]
    [EmailAddress]
    [MaxLength(150)]
    public string Email { get; set; } = string.Empty;

    [Required]
    [MaxLength(128)]
    public string Password { get; set; } = string.Empty;
}

public class RequestPinDto
{
    [Required]
    [EmailAddress]
    [MaxLength(150)]
    public string Email { get; set; } = string.Empty;

    public string? TurnstileToken { get; set; }
}

public class ResetPasswordWithPinDto
{
    [Required]
    [EmailAddress]
    [MaxLength(150)]
    public string Email { get; set; } = string.Empty;

    [Required]
    [RegularExpression(@"^\d{6}$", ErrorMessage = "El PIN debe tener 6 dígitos.")]
    public string PinCode { get; set; } = string.Empty;

    [Required]
    [StringLength(128, MinimumLength = 8)]
    public string NewPassword { get; set; } = string.Empty;

    public string? TurnstileToken { get; set; }
}

public class AuthResponseDto
{
    public bool Success { get; set; }
    public string Message { get; set; } = string.Empty;
    public string Token { get; set; } = string.Empty;
    public UserDto? User { get; set; }
}

public class UserDto
{
    public string Id { get; set; } = string.Empty;

    [Required(ErrorMessage = "El nombre completo es obligatorio.")]
    [StringLength(150, MinimumLength = 3, ErrorMessage = "El nombre debe tener entre 3 y 150 caracteres.")]
    public string FullName { get; set; } = string.Empty;

    [Required(ErrorMessage = "El correo electrónico es obligatorio.")]
    [EmailAddress(ErrorMessage = "Formato de correo electrónico no válido.")]
    [MaxLength(150)]
    public string Email { get; set; } = string.Empty;

    public UserRole Role { get; set; }

    [MaxLength(30)]
    public string Phone { get; set; } = string.Empty;

    public bool IsActive { get; set; }

    [MaxLength(30)]
    public string DocumentId { get; set; } = string.Empty;

    [MaxLength(100)]
    public string Zone { get; set; } = string.Empty;

    /// <summary>IDs exactos de zonas de cobertura asignadas en usuario_zonas_cobertura.</summary>
    public List<string> CoverageZoneIds { get; set; } = new();

    /// <summary>Líder de zona asignado (solo aplica a consultoras).</summary>
    [MaxLength(50)]
    public string? LeaderId { get; set; }

    /// <summary>Opcional. Solo se usa al crear o cambiar la contraseña de un usuario.</summary>
    [StringLength(128, MinimumLength = 8)]
    public string? Password { get; set; }
}
