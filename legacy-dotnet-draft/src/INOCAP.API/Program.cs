using System.Text; using INOCAP.Application; using INOCAP.Infrastructure; using Microsoft.AspNetCore.Authentication.JwtBearer; using Microsoft.EntityFrameworkCore; using Microsoft.IdentityModel.Tokens;
var b = WebApplication.CreateBuilder(args); var c = b.Configuration;
b.Services.AddDbContext<AppDbContext>(o => o.UseSqlServer(c.GetConnectionString("DefaultConnection")));
b.Services.AddScoped<IAuthService, AuthService>(); b.Services.AddHttpClient<IAIProvider, OpenAIProvider>();
b.Services.AddControllers(); b.Services.AddHealthChecks();
b.Services.AddCors(o => o.AddDefaultPolicy(p => p.WithOrigins(c["Cors:Origin"] ?? "http://localhost:3000").AllowAnyHeader().AllowAnyMethod().AllowCredentials()));
b.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme).AddJwtBearer(o => o.TokenValidationParameters = new()
{ ValidIssuer = c["Jwt:Issuer"], ValidAudience = c["Jwt:Audience"], IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(c["Jwt:Secret"] ?? "")), ClockSkew = TimeSpan.FromSeconds(30) });
b.Services.AddAuthorization();
var app = b.Build();
app.UseCors(); app.UseAuthentication(); app.UseAuthorization(); app.MapControllers(); app.MapHealthChecks("/health"); app.Run();
