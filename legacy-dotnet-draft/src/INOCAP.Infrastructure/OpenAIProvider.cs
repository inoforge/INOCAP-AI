using System.Net.Http.Json; using System.Runtime.CompilerServices; using System.Text.Json;
using INOCAP.Application; using Microsoft.Extensions.Configuration;
namespace INOCAP.Infrastructure;
// Server-side only. Key/model come from configuration (OpenAI__ApiKey, OpenAI__Model).
public class OpenAIProvider(HttpClient http, IConfiguration cfg) : IAIProvider
{
    public async IAsyncEnumerable<string> StreamResponseAsync(IReadOnlyList<ChatTurn> history, [EnumeratorCancellation] CancellationToken ct)
    {
        var key = cfg["OpenAI:ApiKey"]; var model = cfg["OpenAI:Model"];
        if (string.IsNullOrWhiteSpace(key) || string.IsNullOrWhiteSpace(model)) throw new InvalidOperationException("OpenAI__ApiKey and OpenAI__Model must be configured.");
        using var req = new HttpRequestMessage(HttpMethod.Post, "https://api.openai.com/v1/chat/completions")
        { Content = JsonContent.Create(new { model, stream = true, messages = history.Select(h => new { role = h.Role, content = h.Content }) }) };
        req.Headers.Authorization = new("Bearer", key);
        using var res = await http.SendAsync(req, HttpCompletionOption.ResponseHeadersRead, ct); res.EnsureSuccessStatusCode();
        using var reader = new StreamReader(await res.Content.ReadAsStreamAsync(ct));
        while (await reader.ReadLineAsync(ct) is { } line)
        {
            if (!line.StartsWith("data: ")) continue; var d = line[6..]; if (d == "[DONE]") yield break;
            using var doc = JsonDocument.Parse(d);
            var choices = doc.RootElement.GetProperty("choices"); if (choices.GetArrayLength() == 0) continue;
            if (choices[0].GetProperty("delta").TryGetProperty("content", out var c) && c.GetString() is { Length: > 0 } t) yield return t;
        }
    }
}
