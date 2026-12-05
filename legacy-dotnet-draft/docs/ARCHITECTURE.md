# INOCAP AI — Architecture (Phase 1)
Layers: Domain (entities) -> Application (interfaces) -> Infrastructure (EF Core/SQL Server, OpenAI, auth) -> API (controllers).
Frontend: Next.js App Router, feature modules, API client with SSE streaming.

Entities (Phase 1): User, RefreshToken, Conversation, Message. Conversation -> User is restrict-delete; Message -> Conversation cascades. Soft delete via IsDeleted + query filters. Every conversation query filters by the authenticated UserId.

Auth: BCrypt password hashes, 15-minute JWT, 14-day single-use refresh token stored hashed and delivered in an HttpOnly cookie.
AI: IAIProvider abstraction; OpenAIProvider streams server-side; model and key come only from configuration.

## Status
Verified: frontend production build and 3 unit tests.
NOT compiled or run: all C# code (the authoring environment had no .NET SDK or NuGet access). Next: `dotnet build`, `dotnet ef migrations add Initial`, integration tests.
Not started: email verification, password reset, rate limiting, uploads, voice, career, interviews, student, learning, finance, admin, subscriptions (Phases 2-8 remainder).
