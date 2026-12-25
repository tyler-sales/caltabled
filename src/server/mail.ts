import { randomBytes } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fromRoot } from "./db";

const outbox = () => fromRoot(process.env.BT_OUTBOX_DIR || ".data/outbox");
const escapeHtml = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/** Nothing is ever sent: the message is saved as .txt and .html files for the owner to open. */
export function sendMagicLink(email: string, link: string): string {
  const dir = outbox();
  mkdirSync(dir, { recursive: true, mode: 0o700 });
  const subject = "Your berkeleytable results";
  const intro = "Open this link to sign in and keep your results. It works once, for 15 minutes.";
  const outro = "If you didn't ask for this, you can ignore it.";
  const base = path.join(dir, `${new Date().toISOString().replace(/[:.]/g, "-")}-${randomBytes(4).toString("hex")}`);
  const save = (ext: string, body: string) => writeFileSync(`${base}.${ext}`, body, { mode: 0o600 });
  save("txt", `To: ${email}\nSubject: ${subject}\n\n${intro}\n\n${link}\n\n${outro}\n`);
  save("html", `<!doctype html>
<html lang="en"><meta charset="utf-8"><meta name="referrer" content="no-referrer"><title>${subject}</title>
<body style="font:16px/1.5 system-ui,sans-serif;max-width:32rem;margin:3rem auto;padding:0 1rem;color:#1a1a1a">
<p style="color:#595959">To: ${escapeHtml(email)}</p>
<h1 style="font-size:1.5rem">${subject}</h1>
<p>${intro}</p>
<p><a href="${escapeHtml(link)}" style="display:inline-block;background:#002676;color:#fff;padding:12px 20px;border-radius:10px;text-decoration:none">Open my results</a></p>
<p style="color:#595959">${outro}</p>
</body></html>
`);
  console.log(`[mail] Saved a message to ${base}.txt (and .html)`);
  return `${base}.txt`;
}

/** Part of deleting an account: the saved messages hold the address too. */
export function deleteMessagesTo(email: string) {
  const dir = outbox();
  if (!existsSync(dir)) return;
  for (const name of readdirSync(dir).filter((f) => f.endsWith(".txt"))) {
    const file = path.join(dir, name);
    if (!readFileSync(file, "utf8").startsWith(`To: ${email}\n`)) continue;
    rmSync(file, { force: true });
    rmSync(file.replace(/\.txt$/, ".html"), { force: true });
  }
}
