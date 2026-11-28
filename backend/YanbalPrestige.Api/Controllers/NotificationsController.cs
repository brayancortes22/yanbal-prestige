using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using YanbalPrestige.Api.Common.Security;
using YanbalPrestige.Api.Data;

namespace YanbalPrestige.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class NotificationsController : ControllerBase
{
    private readonly AppDbContext _db;

    public NotificationsController(AppDbContext db)
    {
        _db = db;
    }

    private string CurrentUserId => User.FindFirstValue(ClaimTypes.NameIdentifier) ?? string.Empty;

    [HttpGet]
    public async Task<IActionResult> GetMine()
    {
        var userId = CurrentUserId;
        var isDirectorLevel = User.IsInRole(AuthRoles.Director) || User.IsInRole(AuthRoles.Developer);
        var isAssistant = User.IsInRole(AuthRoles.Assistant);
        var isLeader = User.IsInRole(AuthRoles.Leader);

        var list = await _db.Notifications.AsNoTracking()
            .Where(n =>
                n.UserId == userId ||
                (isDirectorLevel && (n.TargetRole == AuthRoles.Director || n.TargetRole == AuthRoles.Assistant || n.TargetRole == AuthRoles.Developer)) ||
                (isAssistant && (n.TargetRole == AuthRoles.Assistant || n.TargetRole == AuthRoles.Director)) ||
                (isLeader && n.TargetRole == AuthRoles.Leader && n.UserId == null))
            .OrderByDescending(n => n.CreatedAt)
            .Take(50)
            .ToListAsync();

        var unread = list.Count(n => !n.IsRead);
        return Ok(new { unread, items = list });
    }

    [HttpPatch("{id}/read")]
    public async Task<IActionResult> MarkRead(string id)
    {
        var notif = await _db.Notifications.FirstOrDefaultAsync(n => n.Id == id);
        if (notif == null) return NotFound();
        var userId = CurrentUserId;
        var isDirectorLevel = User.IsInRole(AuthRoles.Director) || User.IsInRole(AuthRoles.Developer);
        var isAssistant = User.IsInRole(AuthRoles.Assistant);
        var isLeader = User.IsInRole(AuthRoles.Leader);
        var allowed =
            notif.UserId == userId ||
            (isDirectorLevel && (notif.TargetRole == AuthRoles.Director || notif.TargetRole == AuthRoles.Assistant || notif.TargetRole == AuthRoles.Developer)) ||
            (isAssistant && (notif.TargetRole == AuthRoles.Assistant || notif.TargetRole == AuthRoles.Director)) ||
            (isLeader && notif.TargetRole == AuthRoles.Leader && notif.UserId == null);
        if (!allowed) return Forbid();
        notif.IsRead = true;
        await _db.SaveChangesAsync();
        return Ok(new { success = true });
    }

    [HttpPatch("read-all")]
    public async Task<IActionResult> MarkAllRead()
    {
        var userId = CurrentUserId;
        var isAdmin = User.IsInRole(AuthRoles.Director) || User.IsInRole(AuthRoles.Developer) || User.IsInRole(AuthRoles.Assistant);
        var isLeader = User.IsInRole(AuthRoles.Leader);

        var items = await _db.Notifications
            .Where(n => !n.IsRead && (
                n.UserId == userId ||
                (isAdmin && (n.TargetRole == AuthRoles.Director || n.TargetRole == AuthRoles.Assistant || n.TargetRole == AuthRoles.Developer)) ||
                (isLeader && n.TargetRole == AuthRoles.Leader && n.UserId == null)))
            .ToListAsync();

        foreach (var item in items) item.IsRead = true;
        await _db.SaveChangesAsync();
        return Ok(new { updated = items.Count });
    }
}
