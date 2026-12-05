using INOCAP.Domain;
using Microsoft.EntityFrameworkCore;
namespace INOCAP.Infrastructure;
public class AppDbContext(DbContextOptions<AppDbContext> o) : DbContext(o)
{
    public DbSet<User> Users => Set<User>(); public DbSet<RefreshToken> RefreshTokens => Set<RefreshToken>();
    public DbSet<Conversation> Conversations => Set<Conversation>(); public DbSet<Message> Messages => Set<Message>();
    protected override void OnModelCreating(ModelBuilder b)
    {
        b.Entity<User>(e => { e.HasIndex(x => x.Email).IsUnique(); e.Property(x => x.Email).HasMaxLength(256); e.HasQueryFilter(x => !x.IsDeleted); });
        b.Entity<RefreshToken>(e => { e.HasIndex(x => x.TokenHash).IsUnique(); e.Property(x => x.TokenHash).HasMaxLength(128); e.HasOne<User>().WithMany().HasForeignKey(x => x.UserId).OnDelete(DeleteBehavior.Cascade); });
        b.Entity<Conversation>(e => { e.HasIndex(x => new { x.UserId, x.UpdatedAt }); e.HasOne<User>().WithMany().HasForeignKey(x => x.UserId).OnDelete(DeleteBehavior.Restrict); e.HasQueryFilter(x => !x.IsDeleted); });
        b.Entity<Message>(e => { e.HasOne<Conversation>().WithMany(c => c.Messages).HasForeignKey(x => x.ConversationId).OnDelete(DeleteBehavior.Cascade); e.HasIndex(x => x.ConversationId); });
    }
}
