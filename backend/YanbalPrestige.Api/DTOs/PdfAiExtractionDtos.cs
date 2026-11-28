using System.ComponentModel.DataAnnotations;

namespace YanbalPrestige.Api.DTOs;

public record PdfAiStatusDto(
    bool Enabled,
    string Provider,
    string Model,
    string Message
);

public record PdfAiPageRequestDto(
    [Range(1, 500)] int PageNumber,
    [Required, MaxLength(40000)] string PageText,
    [MaxLength(2_500_000)] string? ImageDataUrl,
    [MaxLength(40)] string? CampaignCode = null
);

public class PdfAiExtractedProductDto
{
    public string Code { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public string Category { get; set; } = "rostro";
    public string? BrandLine { get; set; }
    public decimal Price { get; set; }
    public decimal? OriginalPrice { get; set; }
    public decimal? NetContentValue { get; set; }
    public string? NetContentUnit { get; set; }
    public string PromoType { get; set; } = "ninguna";
    public string? Badge { get; set; }
    public string? GiftName { get; set; }
    public string? Description { get; set; }
    public bool VerifiedInText { get; set; }
    public string? Warning { get; set; }
}

public record PdfAiPageResponseDto(
    bool UsedAi,
    bool FromCache,
    string PageKind,
    string ProviderModel,
    List<PdfAiExtractedProductDto> Products,
    string? Warning = null
);
