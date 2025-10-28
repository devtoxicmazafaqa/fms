using FactoryTrack.Api.Data;
using FactoryTrack.Api.Models;
using FactoryTrack.Api.Services;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;
using System.Threading.Tasks;
using Xunit;

public class AuthTests
{
    [Fact]
    public async Task Login_Works_WithSeedUser()
    {
        var opt = new DbContextOptionsBuilder<FactoryTrackContext>().UseInMemoryDatabase("authdb").Options;
        using var db = new FactoryTrackContext(opt);
        var u = new AppUser { Username = "admin", Role = "admin", IsActive = true };
        u.PasswordHash = new PasswordHasher<AppUser>().HashPassword(u, "Password123!");
        db.Users.Add(u);
        db.SaveChanges();

        var svc = new AuthService(db, Options.Create(new JwtOptions { Key = "12345678901234567890123456789012" }));
        var (ok, user, token) = await svc.LoginAsync("admin", "Password123!");
        Assert.True(ok);
        Assert.NotNull(user);
        Assert.False(string.IsNullOrWhiteSpace(token));
    }
}
