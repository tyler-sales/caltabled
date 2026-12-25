import { asService } from "./db";
import { deleteMessagesTo, sendMagicLink } from "./mail";
import { hashToken, newToken, SESSION_DAYS, type SessionUser } from "./session";

export const TOKEN_MINUTES = 15;

/** Check ownership of the result first. `origin` is where the link should point. */
export async function requestMagicLink(input: { email: string; responseId: string; origin: string }): Promise<void> {
  const email = input.email.toLowerCase();
  const token = newToken();
  await asService(async (tx) => {
    await tx.query("delete from login_tokens where expires_at < now()"); // don't keep addresses we no longer need
    await tx.query(
      "insert into login_tokens (token_hash, email, response_id, expires_at) values ($1, $2, $3, now() + make_interval(mins => $4))",
      [hashToken(token), email, input.responseId, TOKEN_MINUTES],
    );
  });
  sendMagicLink(email, `${input.origin}/auth/verify?token=${token}`);
}

/** Use up a link and start a session. Null if it is unknown, expired or already used. */
export async function verifyMagicLink(token: string): Promise<{ sessionToken: string; userId: string } | null> {
  const sessionToken = newToken();
  return asService(async (tx) => {
    const { rows: [login] } = await tx.query<{ email: string; response_id: string | null }>(
      "update login_tokens set used_at = now() where token_hash = $1 and used_at is null and expires_at > now() returning email, response_id",
      [hashToken(token)],
    );
    if (!login) return null;
    const { rows: [user] } = await tx.query<{ id: string }>(
      "insert into profiles (email) values ($1) on conflict (email) do update set email = excluded.email returning id", [login.email],
    );
    // Never move a result that is already in someone else's account.
    await tx.query("update responses set user_id = $1 where id = $2 and user_id is null", [user.id, login.response_id]);
    await tx.query("delete from sessions where expires_at < now()");
    await tx.query(
      "insert into sessions (token_hash, user_id, expires_at) values ($1, $2, now() + make_interval(days => $3))",
      [hashToken(sessionToken), user.id, SESSION_DAYS],
    );
    return { sessionToken, userId: user.id };
  });
}

export const endSession = (token: string): Promise<void> =>
  asService(async (tx) => void (await tx.query("delete from sessions where token_hash = $1", [hashToken(token)])));

/** Remove everything tied to a person: email, sign-in links, sessions, saved results and saved messages. */
export async function deleteAccount(user: SessionUser): Promise<void> {
  await asService(async (tx) => {
    await tx.query("delete from login_tokens where email = $1", [user.email]);
    await tx.query("delete from profiles where id = $1", [user.id]); // cascades to sessions and results
  });
  deleteMessagesTo(user.email);
}
