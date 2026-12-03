using System.Security.Cryptography;
using Microsoft.EntityFrameworkCore;
using YanbalPrestige.Api.Common.Enums;
using YanbalPrestige.Api.Common.Security;
using YanbalPrestige.Api.Data;
using YanbalPrestige.Api.DTOs;
using YanbalPrestige.Api.Entities;
using YanbalPrestige.Api.Services.Interfaces;

namespace YanbalPrestige.Api.Services.Implementations;

public class AuthService : IAuthService
{
    private readonly AppDbContext _context;
    private readonly ITokenService _tokenService;

    public AuthService(AppDbContext context, ITokenService tokenService)
    {
        _context = context;
        _tokenService = tokenService;
    }

    public async Task<AuthResponseDto> LoginAsync(LoginRequestDto request)
    {
        var user = await _context.Users.AsNoTracking()
            .FirstOrDefaultAsync(u => u.Email.ToLower() == request.Email.ToLower() && u.IsActive);

        if (user == null || !PasswordHasher.Verify(request.Password, user.PasswordHash))
            return new AuthResponseDto { Success = false, Message = "Credenciales incorrectas o usuario inactivo." };

        var zoneIds = await _context.UserCoverageZones.AsNoTracking()
            .Where(uz => uz.UserId == user.Id)
            .Select(uz => uz.ZoneId)
            .ToListAsync();

        var (token, _) = _tokenService.CreateToken(user);

        return new AuthResponseDto
        {
            Success = true,
            Message = "Autenticación exitosa",
            Token = token,
            User = new UserDto
            {
                Id = user.Id,
                FullName = user.FullName,
                Email = user.Email,
                Role = user.Role,
                Phone = user.Phone,
                IsActive = user.IsActive,
                DocumentId = user.DocumentId,
                Zone = user.Zone,
                CoverageZoneIds = zoneIds,
                LeaderId = user.LeaderId
            }
        };
    }

    public async Task<string?> GeneratePinAsync(string email)
    {
        var user = await _context.Users.FirstOrDefaultAsync(u => u.Email.ToLower() == email.ToLower() && u.IsActive);
        if (user == null) return null;

        var pin = RandomNumberGenerator.GetInt32(100_000, 1_000_000).ToString();
        var previousPins = await _context.PasswordResetPins
            .Where(p => p.UserId == user.Id && !p.IsUsed)
            .ToListAsync();
        previousPins.ForEach(p => p.IsUsed = true);

        await _context.PasswordResetPins.AddAsync(new PasswordResetPin
        {
            UserId = user.Id,
            PinCode = PasswordHasher.Hash(pin),
            ExpiresAt = DateTime.UtcNow.AddMinutes(15),
            IsUsed = false,
            CreatedAt = DateTime.UtcNow
        });
        await _context.SaveChangesAsync();
        return pin;
    }

    public async Task<bool> ResetPasswordWithPinAsync(ResetPasswordWithPinDto request)
    {
        var user = await _context.Users.FirstOrDefaultAsync(u => u.Email.ToLower() == request.Email.ToLower());
        if (user == null) return false;

        var candidates = await _context.PasswordResetPins
            .Where(p => p.UserId == user.Id && !p.IsUsed && p.ExpiresAt > DateTime.UtcNow)
            .OrderByDescending(p => p.CreatedAt)
            .Take(5)
            .ToListAsync();

        var pinRecord = candidates.FirstOrDefault(p => PasswordHasher.Verify(request.PinCode, p.PinCode));
        if (pinRecord == null || !IsStrongEnough(request.NewPassword)) return false;

        pinRecord.IsUsed = true;
        user.PasswordHash = PasswordHasher.Hash(request.NewPassword);
        user.UpdatedAt = DateTime.UtcNow;

        var otherPins = await _context.PasswordResetPins
            .Where(p => p.UserId == user.Id && !p.IsUsed)
            .ToListAsync();
        otherPins.ForEach(p => p.IsUsed = true);

        await _context.SaveChangesAsync();
        return true;
    }

    public async Task<List<UserDto>> GetUsersAsync()
    {
        var users = await _context.Users.AsNoTracking().ToListAsync();
        var links = await _context.UserCoverageZones.AsNoTracking().ToListAsync();
        var byUser = links
            .GroupBy(l => l.UserId)
            .ToDictionary(g => g.Key, g => g.Select(x => x.ZoneId).ToList());

        return users.Select(u => new UserDto
        {
            Id = u.Id,
            FullName = u.FullName,
            Email = u.Email,
            Role = u.Role,
            Phone = u.Phone,
            IsActive = u.IsActive,
            DocumentId = u.DocumentId,
            Zone = u.Zone,
            CoverageZoneIds = byUser.GetValueOrDefault(u.Id) ?? new List<string>(),
            LeaderId = u.LeaderId
        }).ToList();
    }

    public async Task<UserDto> SaveUserAsync(UserDto dto)
    {
        if (!string.IsNullOrWhiteSpace(dto.LeaderId))
        {
            var leader = await _context.Users.AsNoTracking()
                .FirstOrDefaultAsync(u => u.Id == dto.LeaderId && u.Role == UserRole.Leader && u.IsActive);
            if (leader == null) dto.LeaderId = null;
        }

        var requestedZoneIds = (dto.CoverageZoneIds ?? new List<string>())
            .Where(id => !string.IsNullOrWhiteSpace(id))
            .Select(id => id.Trim())
            .Distinct()
            .ToList();

        var validZones = requestedZoneIds.Count > 0
            ? await _context.CoverageZones.AsNoTracking()
                .Where(z => requestedZoneIds.Contains(z.Id))
                .OrderBy(z => z.Order).ThenBy(z => z.Name)
                .ToListAsync()
            : new List<CoverageZone>();

        // Si vino texto exacto desde Excel/CSV y no IDs, resuelve solo por nombre 1:1 (nunca subcadena).
        if (validZones.Count == 0 && !string.IsNullOrWhiteSpace(dto.Zone))
        {
            var tokens = dto.Zone.Split(new[] { '|', ';' }, StringSplitOptions.RemoveEmptyEntries)
                .Select(t => t.Trim().ToLowerInvariant())
                .ToList();
            validZones = await _context.CoverageZones.AsNoTracking()
                .Where(z => tokens.Contains(z.Name.ToLower()))
                .ToListAsync();
        }

        var resolvedZoneLabel = validZones.Count > 0
            ? string.Join(" · ", validZones.Select(z => z.Name))
            : (dto.Zone ?? string.Empty).Trim();
        if (resolvedZoneLabel.Length > 100) resolvedZoneLabel = resolvedZoneLabel[..100];

        var user = await _context.Users.FindAsync(dto.Id);
        if (user == null)
        {
            user = new User
            {
                Id = string.IsNullOrWhiteSpace(dto.Id) ? Guid.NewGuid().ToString() : dto.Id,
                FullName = dto.FullName,
                Email = dto.Email,
                Role = dto.Role,
                Phone = dto.Phone,
                DocumentId = dto.DocumentId,
                Zone = resolvedZoneLabel,
                IsActive = dto.IsActive,
                LeaderId = dto.Role == UserRole.Consultant ? dto.LeaderId : null,
                PasswordHash = PasswordHasher.Hash(
                    string.IsNullOrWhiteSpace(dto.Password)
                        ? Convert.ToBase64String(RandomNumberGenerator.GetBytes(32))
                        : dto.Password)
            };
            await _context.Users.AddAsync(user);
        }
        else
        {
            user.FullName = dto.FullName;
            user.Email = dto.Email;
            user.Role = dto.Role;
            user.Phone = dto.Phone;
            user.DocumentId = dto.DocumentId;
            user.Zone = resolvedZoneLabel;
            user.IsActive = dto.IsActive;
            user.LeaderId = dto.Role == UserRole.Consultant ? dto.LeaderId : null;
            user.UpdatedAt = DateTime.UtcNow;

            if (!string.IsNullOrWhiteSpace(dto.Password))
                user.PasswordHash = PasswordHasher.Hash(dto.Password);
        }

        await _context.SaveChangesAsync();

        var existingLinks = await _context.UserCoverageZones
            .Where(uz => uz.UserId == user.Id)
            .ToListAsync();
        if (existingLinks.Count > 0)
            _context.UserCoverageZones.RemoveRange(existingLinks);

        var finalZoneIds = (dto.Role == UserRole.Consultant || dto.Role == UserRole.Leader)
            ? validZones.Select(z => z.Id).Distinct().ToList()
            : new List<string>();

        foreach (var zid in finalZoneIds)
        {
            await _context.UserCoverageZones.AddAsync(new UserCoverageZone
            {
                UserId = user.Id,
                ZoneId = zid,
                CreatedAt = DateTime.UtcNow
            });
        }

        await _context.SaveChangesAsync();
        dto.Id = user.Id;
        dto.Zone = user.Zone;
        dto.CoverageZoneIds = finalZoneIds;
        return dto;
    }

    public async Task<bool> ToggleUserStatusAsync(string id)
    {
        var user = await _context.Users.FindAsync(id);
        if (user == null) return false;
        user.IsActive = !user.IsActive;
        user.UpdatedAt = DateTime.UtcNow;
        await _context.SaveChangesAsync();
        return true;
    }

    public async Task<bool> DeleteUserAsync(string id)
    {
        var user = await _context.Users.FindAsync(id);
        if (user == null) return false;
        _context.Users.Remove(user);
        await _context.SaveChangesAsync();
        return true;
    }

    private static bool IsStrongEnough(string password) =>
        password.Length >= 8 && password.Any(char.IsLetter) && password.Any(char.IsDigit);
}
