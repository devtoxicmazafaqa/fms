using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using FactoryTrack.Api.Data;
using FactoryTrack.Api.Models;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;
using Microsoft.IdentityModel.Tokens;

namespace FactoryTrack.Api.Services;

public class JwtOptions
{
    public string Issuer { get; set; } = "FactoryTrack";
    public string Audience { get; set; } = "FactoryTrackClients";
    public string Key { get; set; } = "change_me";
    public int ExpMinutes { get; set; } = 60;
}

public class AuthService
{
    private readonly FactoryTrackContext _db;
    private readonly IOptions<JwtOptions> _jwt;
    private readonly PasswordHasher<AppUser> _hasher = new();

    public AuthService(FactoryTrackContext db, IOptions<JwtOptions> jwt)
    {
        _db = db;
        _jwt = jwt;
    }

    public async Task<(bool ok, AppUser? user, string? token)> LoginAsync(string username, string password)
    {
        var user = await _db.Users.FirstOrDefaultAsync(u => u.Username == username && u.IsActive);
        if (user == null) return (false, null, null);
        var res = _hasher.VerifyHashedPassword(user, user.PasswordHash, password);
        if (res == PasswordVerificationResult.Failed) return (false, null, null);

        var claims = new List<Claim>
        {
            new(ClaimTypes.NameIdentifier, user.Id.ToString()),
            new(ClaimTypes.Name, user.Username),
            new(ClaimTypes.Role, user.Role)
        };
        var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(_jwt.Value.Key));
        var creds = new SigningCredentials(key, SecurityAlgorithms.HmacSha256);
        var token = new JwtSecurityToken(
            issuer: _jwt.Value.Issuer,
            audience: _jwt.Value.Audience,
            claims: claims,
            expires: DateTime.UtcNow.AddMinutes(_jwt.Value.ExpMinutes),
            signingCredentials: creds);
        var tokenStr = new JwtSecurityTokenHandler().WriteToken(token);
        return (true, user, tokenStr);
    }
}
