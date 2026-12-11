using System.Security.Claims;
using System.Text.Json;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.OutputCaching;
using YanbalPrestige.Api.Common.Security;
using YanbalPrestige.Api.DTOs;
using YanbalPrestige.Api.Entities;
using YanbalPrestige.Api.Services.Interfaces;

namespace YanbalPrestige.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class CmsController : ControllerBase
{
    private readonly ICmsService _cmsService;
    private readonly IAuditService _audit;

    public CmsController(ICmsService cmsService, IAuditService audit)
    {
        _cmsService = cmsService;
        _audit = audit;
    }

    [HttpGet("slides")]
    [AllowAnonymous]
    [OutputCache(PolicyName = "PublicCatalog")]
    public async Task<IActionResult> GetSlides() => Ok(await _cmsService.GetHeroSlidesAsync());

    [HttpPost("slides")]
    [Authorize(Roles = AuthRoles.ContentManagers)]
    public async Task<IActionResult> SaveSlide([FromBody] HeroSlide slide)
    {
        if (string.IsNullOrWhiteSpace(slide.Title) || slide.Title.Trim().Length < 3)
            return BadRequest(new { message = "El título del banner es obligatorio (mínimo 3 caracteres)." });
        if (!Services.Implementations.ProductValidationHelper.IsSafeMediaUrl(slide.ImageUrl))
            return BadRequest(new { message = "La URL de imagen del banner no es válida." });
        slide.Title = slide.Title.Trim();
        return Ok(await _cmsService.SaveHeroSlideAsync(slide));
    }

    [HttpDelete("slides/{id}")]
    [Authorize(Roles = AuthRoles.ContentManagers)]
    public async Task<IActionResult> DeleteSlide(string id)
    {
        var s = await _cmsService.DeleteHeroSlideAsync(id);
        var actor = User.FindFirstValue(ClaimTypes.NameIdentifier);
        var ip = HttpContext.Connection.RemoteIpAddress?.ToString();
        await _audit.LogAsync(actor, "ELIMINAR_SLIDE", "cms_slides", id, null, ip);
        return Ok(new { success = s });
    }

    [HttpGet("catalog")]
    [AllowAnonymous]
    public async Task<IActionResult> GetDigitalCatalog() => Ok(await _cmsService.GetActiveDigitalCatalogAsync());

    [HttpPost("catalog")]
    [Authorize(Roles = AuthRoles.ContentManagers)]
    public async Task<IActionResult> SaveDigitalCatalog([FromBody] DigitalCatalog catalog) => Ok(await _cmsService.SaveDigitalCatalogAsync(catalog));

    [HttpGet("videos")]
    [AllowAnonymous]
    public async Task<IActionResult> GetVideos() => Ok(await _cmsService.GetVideoTipsAsync());

    [HttpPost("videos")]
    [Authorize(Roles = AuthRoles.ContentManagers)]
    public async Task<IActionResult> SaveVideo([FromBody] VideoTip video)
    {
        if (string.IsNullOrWhiteSpace(video.Title) || video.Title.Trim().Length < 3)
            return BadRequest(new { message = "El título del video es obligatorio (mínimo 3 caracteres)." });
        if (string.IsNullOrWhiteSpace(video.VideoUrl) ||
            !Services.Implementations.ProductValidationHelper.IsSafeMediaUrl(video.VideoUrl))
            return BadRequest(new { message = "La URL del video es obligatoria y debe ser segura." });

        video.Title = video.Title.Trim();
        var r = await _cmsService.SaveVideoTipAsync(video);
        var actor = User.FindFirstValue(ClaimTypes.NameIdentifier);
        var ip = HttpContext.Connection.RemoteIpAddress?.ToString();
        await _audit.LogAsync(actor, "GUARDAR_VIDEO", "cms_videos", r.Id, new { r.Title, r.Category }, ip);
        return Ok(r);
    }

    [HttpDelete("videos/{id}")]
    [Authorize(Roles = AuthRoles.ContentManagers)]
    public async Task<IActionResult> DeleteVideo(string id)
    {
        var s = await _cmsService.DeleteVideoTipAsync(id);
        var actor = User.FindFirstValue(ClaimTypes.NameIdentifier);
        var ip = HttpContext.Connection.RemoteIpAddress?.ToString();
        await _audit.LogAsync(actor, "ELIMINAR_VIDEO", "cms_videos", id, null, ip);
        return Ok(new { success = s });
    }

    [HttpGet("events")]
    [AllowAnonymous]
    [OutputCache(PolicyName = "PublicCatalog")]
    public async Task<IActionResult> GetEvents() => Ok(await _cmsService.GetEventsAsync());

    [HttpPost("events")]
    [Authorize(Roles = AuthRoles.ContentManagers)]
    public async Task<IActionResult> SaveEvent([FromBody] EventItem eventItem)
    {
        if (string.IsNullOrWhiteSpace(eventItem.Title) || eventItem.Title.Trim().Length < 3)
            return BadRequest(new { message = "El título del evento es obligatorio (mínimo 3 caracteres)." });

        if (!Services.Implementations.ProductValidationHelper.IsSafeMediaUrl(eventItem.Image))
            return BadRequest(new { message = "La imagen del evento no tiene una URL válida." });

        if (string.Equals(eventItem.Modality?.Trim(), "Presencial", StringComparison.OrdinalIgnoreCase) &&
            string.IsNullOrWhiteSpace(eventItem.Location))
        {
            return BadRequest(new { message = "Debes indicar la ubicación para un evento presencial." });
        }

        if (!string.IsNullOrWhiteSpace(eventItem.Date) &&
            DateTime.TryParse(eventItem.Date, out var parsedStart))
        {
            var colombiaToday = DateTime.UtcNow.AddHours(-5).Date;
            if (parsedStart.Date < colombiaToday)
                return BadRequest(new { message = "No se puede publicar un evento en una fecha anterior al día de hoy." });
        }

        eventItem.Title = eventItem.Title.Trim();
        var r = await _cmsService.SaveEventAsync(eventItem);
        var actor = User.FindFirstValue(ClaimTypes.NameIdentifier);
        var ip = HttpContext.Connection.RemoteIpAddress?.ToString();
        await _audit.LogAsync(actor, "GUARDAR_EVENTO", "eventos", r.Id, new { r.Title, r.Location, r.Date }, ip);
        return Ok(r);
    }

    [HttpDelete("events/{id}")]
    [Authorize(Roles = AuthRoles.ContentManagers)]
    public async Task<IActionResult> DeleteEvent(string id)
    {
        var s = await _cmsService.DeleteEventAsync(id);
        var actor = User.FindFirstValue(ClaimTypes.NameIdentifier);
        var ip = HttpContext.Connection.RemoteIpAddress?.ToString();
        await _audit.LogAsync(actor, "ELIMINAR_EVENTO", "eventos", id, null, ip);
        return Ok(new { success = s });
    }

    [HttpGet("about")]
    [AllowAnonymous]
    [OutputCache(NoStore = true, Duration = 0)]
    public async Task<IActionResult> GetAboutSection()
    {
        var section = await _cmsService.GetSiteSectionAsync("about");
        return Ok(new
        {
            key = "about",
            jsonPayload = section?.JsonPayload,
            updatedAt = section?.UpdatedAt,
        });
    }

    [HttpPost("about")]
    [Authorize(Roles = AuthRoles.ContentManagers)]
    public async Task<IActionResult> SaveAboutSection([FromBody] SiteSectionPayloadDto dto)
    {
        if (string.IsNullOrWhiteSpace(dto.JsonPayload) || dto.JsonPayload.Length > 262_144)
            return BadRequest(new { message = "Contenido inválido o demasiado extenso." });

        try
        {
            using var doc = JsonDocument.Parse(dto.JsonPayload);
            if (doc.RootElement.ValueKind != JsonValueKind.Object)
                return BadRequest(new { message = "El contenido debe ser un objeto JSON válido." });

            if (doc.RootElement.TryGetProperty("workScenes", out var scenes) && scenes.ValueKind == JsonValueKind.Array)
            {
                foreach (var scene in scenes.EnumerateArray())
                {
                    if (scene.TryGetProperty("image", out var imgProp) && imgProp.ValueKind == JsonValueKind.String)
                    {
                        var imgUrl = imgProp.GetString();
                        if (!Services.Implementations.ProductValidationHelper.IsSafeMediaUrl(imgUrl))
                            return BadRequest(new { message = "Una o más imágenes de escenas no tienen una URL segura." });
                    }
                }
            }
        }
        catch (JsonException)
        {
            return BadRequest(new { message = "Formato JSON inválido para Quiénes Somos." });
        }

        var actor = User.FindFirstValue(ClaimTypes.NameIdentifier);
        var saved = await _cmsService.SaveSiteSectionAsync("about", dto.JsonPayload, actor);
        var ip = HttpContext.Connection.RemoteIpAddress?.ToString();
        await _audit.LogAsync(actor, "GUARDAR_QUIENES_SOMOS", "configuracion_secciones", "about", null, ip);
        return Ok(new { key = saved.Key, jsonPayload = saved.JsonPayload, updatedAt = saved.UpdatedAt });
    }
}
