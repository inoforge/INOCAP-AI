# INOCAP-AI

AI-powered personal productivity platform for learning, career development, job assistance, student planning, and intelligent everyday support.

This project currently provides a public request portal (`/`) and protected admin dashboard (`/admin`). Built with Next.js 14, TypeScript, Tailwind, libSQL/SQLite, and zod.

## Run locally
```bash
npm install --legacy-peer-deps
npm run setup        # creates .env.local with a random ADMIN_PASSWORD (printed) and SESSION_SECRET
npm run dev          # http://localhost:3000   (admin: http://localhost:3000/admin)
```
Production mode: `npm run build && npm start`. Checks: `npm run typecheck && npm run lint && npm test`.
Data is stored in `data/inocap.db` (SQLite) locally.

## Configuration (see `.env.example`)
| Variable | Purpose |
|---|---|
| `ADMIN_PASSWORD`, `SESSION_SECRET` (32+ chars) | Required for /admin. Admin login is disabled if unset. |
| `DATABASE_URL`, `DATABASE_AUTH_TOKEN` | Empty = local SQLite file. Hosted = libSQL/Turso URL + token. |
| `OPENAI_API_KEY`, `OPENAI_MODEL` | Optional. Enables "Get an AI answer". Server-side only. Without them the app says AI is unavailable. |

## Features
- Public: validated request form, reference ID, status tracking, optional AI-generated guidance (labelled as AI).
- Admin: summary stats, search, status/category filters, pagination, create/edit/delete, inline status change, settings (site title, welcome text, open/close submissions, AI on/off).
- Security: signed HttpOnly session cookie (8h), middleware-protected /admin and /api/admin, constant-time password check, login rate limit (5 per 15 min), submission and AI rate limits (in-memory, per instance), server-side validation.

## Deploy to GitHub + Vercel
```bash
git init && git add . && git commit -m "INOCAP AI"
git branch -M main
git remote add origin https://github.com/<you>/inocap-ai.git
git push -u origin main
```
Vercel's filesystem is ephemeral, so **use a hosted database there** (Turso free tier):
```bash
curl -sSfL https://get.tur.so/install.sh | bash
turso auth signup
turso db create inocap
turso db show inocap --url          # -> DATABASE_URL (libsql://...)
turso db tokens create inocap       # -> DATABASE_AUTH_TOKEN
```
At vercel.com: **Add New > Project > import the repo**, set ADMIN_PASSWORD, SESSION_SECRET, DATABASE_URL, DATABASE_AUTH_TOKEN (and optionally OPENAI_*), then Deploy. Tables are created on first request. Admin: `https://<your-app>.vercel.app/admin`.
Generate a secret: `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`.
If Vercel's install step fails on peer dependencies, set the Install Command to `npm install --legacy-peer-deps`.

Docker/VPS alternative (SQLite on a volume): `docker build -t inocap . && docker run -p 3000:3000 -v inocap-data:/app/data -e ADMIN_PASSWORD=... -e SESSION_SECRET=... inocap`.

## Notes
- `legacy-dotnet-draft/` is an earlier ASP.NET Core draft that was never compiled or tested. This app does not use it.
- Rate limiting is per server instance; with several instances/serverless, use a shared store (e.g. Upstash Redis).
