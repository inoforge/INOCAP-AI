namespace INOCAP.Application;
public record ChatTurn(string Role, string Content);
public interface IAIProvider { IAsyncEnumerable<string> StreamResponseAsync(IReadOnlyList<ChatTurn> history, CancellationToken ct); }
public record AuthResult(string AccessToken, string RefreshToken);
public interface IAuthService { Task<AuthResult> RegisterAsync(string email, string password, string fullName); Task<AuthResult> LoginAsync(string email, string password); Task<AuthResult> RefreshAsync(string refreshToken); Task LogoutAsync(string refreshToken); }
