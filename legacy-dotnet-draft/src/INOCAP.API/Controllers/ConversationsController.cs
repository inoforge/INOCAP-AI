using System.Security.Claims; using System.Text; using System.Text.Json; using INOCAP.Application; using INOCAP.Domain; using INOCAP.Infrastructure; using Microsoft.AspNetCore.Authorization; using Microsoft.AspNetCore.Mvc; using Microsoft.EntityFrameworkCore;
namespace INOCAP.API.Controllers;
public record SendRequest(string Content);
[ApiController, Authorize, Route("api/conversations")]
public class ConversationsController(AppDbContext db, IAIProvider ai) : ControllerBase
{
    Guid Uid => Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
    [HttpGet] public async Task<IActionResult> List() => Ok(await db.Conversations.Where(c => c.UserId == Uid).OrderByDescending(c => c.UpdatedAt).Take(50).Select(c => new { c.Id, c.Title, c.UpdatedAt }).ToListAsync());
    [HttpPost] public async Task<IActionResult> Create() { var c = new Conversation { UserId = Uid }; db.Add(c); await db.SaveChangesAsync(); return Ok(new { c.Id }); }
    [HttpDelete("{id:guid}")] public async Task<IActionResult> Delete(Guid id) { var c = await db.Conversations.FirstOrDefaultAsync(x => x.Id == id && x.UserId == Uid); if (c is null) return NotFound(); c.IsDeleted = true; await db.SaveChangesAsync(); return NoContent(); }
    [HttpPost("{id:guid}/stream")] public async Task Stream(Guid id, SendRequest req, CancellationToken ct)
    {
        var conv = await db.Conversations.Include(c => c.Messages).FirstOrDefaultAsync(c => c.Id == id && c.UserId == Uid, ct);
        if (conv is null) { Response.StatusCode = 404; return; }
        if (string.IsNullOrWhiteSpace(req.Content) || req.Content.Length > 8000) { Response.StatusCode = 400; return; }
        var history = conv.Messages.OrderBy(m => m.CreatedAt).Select(m => new ChatTurn(m.Role, m.Content)).Append(new("user", req.Content)).ToList();
        db.Messages.Add(new Message { ConversationId = id, Role = "user", Content = req.Content }); await db.SaveChangesAsync(ct);
        Response.ContentType = "text/event-stream"; var full = new StringBuilder();
        try { await foreach (var t in ai.StreamResponseAsync(history, ct)) { full.Append(t); await Response.WriteAsync($"data: {JsonSerializer.Serialize(t)}\n\n", ct); await Response.Body.FlushAsync(ct); } await Response.WriteAsync("data: [DONE]\n\n", ct); }
        catch (OperationCanceledException) { }
        finally { if (full.Length > 0) { db.Messages.Add(new Message { ConversationId = id, Role = "assistant", Content = full.ToString() }); conv.UpdatedAt = DateTime.UtcNow; await db.SaveChangesAsync(CancellationToken.None); } }
    }
}
