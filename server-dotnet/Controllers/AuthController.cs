using FactoryTrack.Api.Services;
using Microsoft.AspNetCore.Mvc;

namespace FactoryTrack.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class AuthController : ControllerBase
{
    private readonly AuthService _svc;
    public AuthController(AuthService svc) => _svc = svc;

    public record LoginRequest(string Username, string Password);

    [HttpPost("login")]
    public async Task<IActionResult> Login([FromBody] LoginRequest req)
    {
        var (ok, user, token) = await _svc.LoginAsync(req.Username, req.Password);
        if (!ok || user == null || token == null) return Unauthorized();
        return Ok(new { token, user = new { user.Id, user.Username, user.Role } });
    }
}
