import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { asService } from "./db";

export const OWNER_COOKIE = "bt_owner";
export const SESSION_COOKIE = "bt_session";
export const SESSION_DAYS = 30;
const DAY = 86_400;

export type SessionUser = { id: string; email: string };
/** Who is asking. Never sent to the browser. */
export type Viewer = { ownerHash: string | null; userId: string | null };

export const newToken = () => randomBytes(32).toString("base64url");
/** Only hashes are stored, so a copy of the database can't be used to sign in. */
export const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

async function readToken(name: string): Promise<string | null> {
  const value = (await cookies()).get(name)?.value;
  return value && /^[A-Za-z0-9_-]{43}$/.test(value) ? value : null;
}
// Not `secure`: the site runs on http://127.0.0.1, and Safari drops secure cookies there.
async function setToken(name: string, value: string, days: number) {
  (await cookies()).set(name, value, { httpOnly: true, sameSite: "lax", path: "/", maxAge: days * DAY });
}

export const readOwnerToken = () => readToken(OWNER_COOKIE);
export const setOwnerToken = (token: string) => setToken(OWNER_COOKIE, token, 365);
export const readSessionToken = () => readToken(SESSION_COOKIE);
export const setSessionToken = (token: string) => setToken(SESSION_COOKIE, token, SESSION_DAYS);
export const clearSessionToken = async () => void (await cookies()).delete(SESSION_COOKIE);

export async function getSessionUser(): Promise<SessionUser | null> {
  const token = await readSessionToken();
  if (!token) return null;
  return asService(async (tx) => (await tx.query<SessionUser>(
    "select p.id, p.email from sessions s join profiles p on p.id = s.user_id where s.token_hash = $1 and s.expires_at > now()",
    [hashToken(token)],
  )).rows[0] ?? null);
}

export async function getViewer(): Promise<Viewer> {
  const owner = await readOwnerToken();
  const user = await getSessionUser();
  return { ownerHash: owner ? hashToken(owner) : null, userId: user?.id ?? null };
}
