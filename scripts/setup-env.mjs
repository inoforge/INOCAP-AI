// Creates .env.local with a random admin password and session secret (never overwrites an existing file).
import { existsSync, writeFileSync } from "node:fs";
import { randomBytes } from "node:crypto";
if (existsSync(".env.local")) { console.log(".env.local already exists - leaving it unchanged."); process.exit(0); }
const pw = randomBytes(9).toString("base64url");
writeFileSync(".env.local", `ADMIN_PASSWORD=${pw}\nSESSION_SECRET=${randomBytes(32).toString("hex")}\nDATABASE_URL=file:data/inocap.db\nOPENAI_API_KEY=\nOPENAI_MODEL=\n`);
console.log(`Created .env.local\nAdmin password: ${pw}\n(Add OPENAI_API_KEY and OPENAI_MODEL to enable AI answers.)`);
