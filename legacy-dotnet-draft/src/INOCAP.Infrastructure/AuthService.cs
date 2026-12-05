using System.IdentityModel.Tokens.Jwt; using System.Security.Claims; using System.Security.Cryptography; using System.Text;
using INOCAP.Application; using INOCAP.Domain; using Microsoft.EntityFrameworkCore; using Microsoft.Extensions.Configuration; using Microsoft.IdentityModel.Tokens;
namespace INOCAP.Infrastructure;
public class AuthService(AppDbContext db, IConfiguration cfg) : IAuthService
{
    static string Hash(string t) => Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(t)));
    public async Task<AuthResult> RegisterAsync(string email, string password, string fullName)
    {
        email = email.Trim().ToLowerInvariant();
        if (await db.Users.AnyAsync(u => u.Email == email)) throw new InvalidOperationException("Email already registered.");
        var u = new User { Email = email, FullName = fullName.Trim(), PasswordHash = BCrypt.Net.BCrypt.HashPassword(password) };
        db.Users.Add(u); await db.SaveChangesAsync(); return await IssueAsync(u);
    }
    public async Task<AuthResult> LoginAsync(string email, string password)
    {
        var u = await db.Users.FirstOrDefaultAsync(x => x.Email == email.Trim().ToLowerInvariant());
        if (u is null || !BCrypt.Net.BCrypt.Verify(password, u.PasswordHash)) throw new UnauthorizedAccessException("Invalid credentials.");
        return await IssueAsync(u);
    }
    public async Task<AuthResult> RefreshAsync(string token)
    {
        var h = Hash(token); var rt = await db.RefreshTokens.FirstOrDefaultAsync(r => r.TokenHash == h);
        if (rt is null || rt.RevokedAt != null || rt.ExpiresAt < DateTime.UtcNow) throw new UnauthorizedAccessException("Invalid refresh token.");
        rt.RevokedAt = DateTime.UtcNow; // rotation: each refresh token is single-use
        var u = await db.Users.FindAsync(rt.UserId) ?? throw new UnauthorizedAccessException(); return await IssueAsync(u);
    }
    public async Task LogoutAsync(string token) { var h = Hash(token); var rt = await db.RefreshTokens.FirstOrDefaultAsync(r => r.TokenHash == h); if (rt != null) { rt.RevokedAt = DateTime.UtcNow; await db.SaveChangesAsync(); } }
    async Task<AuthResult> IssueAsync(User u)
    {
        var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(cfg["Jwt:Secret"] ?? throw new InvalidOperationException("Jwt__Secret not configured.")));
        var jwt = new JwtSecurityToken(cfg["Jwt:Issuer"], cfg["Jwt:Audience"], new[] { new Claim(ClaimTypes.NameIdentifier, u.Id.ToString()), new Claim(ClaimTypes.Role, u.Role) },
            expires: DateTime.UtcNow.AddMinutes(15), signingCredentials: new(key, SecurityAlgorithms.HmacSha256));
        var raw = Convert.ToBase64String(RandomNumberGenerator.GetBytes(64));
        db.RefreshTokens.Add(new RefreshToken { UserId = u.Id, TokenHash = Hash(raw), ExpiresAt = DateTime.UtcNow.AddDays(14) });
        await db.SaveChangesAsync(); return new(new JwtSecurityTokenHandler().WriteToken(jwt), raw);
    }
}
