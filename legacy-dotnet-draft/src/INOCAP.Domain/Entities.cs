namespace INOCAP.Domain;
public abstract class Entity { public Guid Id { get; set; } = Guid.NewGuid(); public DateTime CreatedAt { get; set; } = DateTime.UtcNow; public DateTime UpdatedAt { get; set; } = DateTime.UtcNow; public bool IsDeleted { get; set; } }
public class User : Entity { public string Email { get; set; } = ""; public string FullName { get; set; } = ""; public string PasswordHash { get; set; } = ""; public string Role { get; set; } = "User"; public bool EmailVerified { get; set; } }
public class RefreshToken : Entity { public Guid UserId { get; set; } public string TokenHash { get; set; } = ""; public DateTime ExpiresAt { get; set; } public DateTime? RevokedAt { get; set; } }
public class Conversation : Entity { public Guid UserId { get; set; } public string Title { get; set; } = "New conversation"; public List<Message> Messages { get; set; } = new(); }
public class Message : Entity { public Guid ConversationId { get; set; } public string Role { get; set; } = "user"; public string Content { get; set; } = ""; public int? Tokens { get; set; } }
