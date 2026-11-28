using YanbalPrestige.Api.DTOs;

namespace YanbalPrestige.Api.Services.Interfaces;

public interface IAiCatalogExtractorService
{
    PdfAiStatusDto GetStatus();
    Task<PdfAiPageResponseDto> ExtractPageAsync(PdfAiPageRequestDto request, CancellationToken ct = default);
}
