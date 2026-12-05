using INOCAP.Application; using Microsoft.AspNetCore.Mvc;
namespace INOCAP.API.Controllers;
public record AuthRequest(string Email, string Password, string? FullName);
[ApiController, Route("api/auth")]
public class AuthController(IAuthService auth) : ControllerBase
{
    void SetCookie(string t) => Response.Cookies.Append("rt", t, new() { HttpOnly = true, Secure = true, SameSite = SameSiteMode.Strict, Expires = DateTime.UtcNow.AddDays(14), Path = "/api/auth" });
    [HttpPost("register")] public async Task<IActionResult> Register(AuthRequest r)
    {
        if (r.Password.Length < 10) return BadRequest(new { error = "Password too short." });
        try { var a = await auth.RegisterAsync(r.Email, r.Password, r.FullName ?? ""); SetCookie(a.RefreshToken); return Ok(new { a.AccessToken }); }
        catch (InvalidOperationException e) { return Conflict(new { error = e.Message }); }
    }
    [HttpPost("login")] public async Task<IActionResult> Login(AuthRequest r)
    { try { var a = await auth.LoginAsync(r.Email, r.Password); SetCookie(a.RefreshToken); return Ok(new { a.AccessToken }); } catch (UnauthorizedAccessException) { return Unauthorized(new { error = "Invalid credentials." }); } }
    [HttpPost("refresh")] public async Task<IActionResult> Refresh()
    { try { var a = await auth.RefreshAsync(Request.Cookies["rt"] ?? ""); SetCookie(a.RefreshToken); return Ok(new { a.AccessToken }); } catch (UnauthorizedAccessException) { return Unauthorized(); } }
    [HttpPost("logout")] public async Task<IActionResult> Logout() { await auth.LogoutAsync(Request.Cookies["rt"] ?? ""); Response.Cookies.Delete("rt", new() { Path = "/api/auth" }); return NoContent(); }
}
