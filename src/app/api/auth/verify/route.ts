import { verifyBody } from "@/lib/contracts";
import { verifyMagicLink } from "@/server/auth";
import { HttpError, noContent, readBody, route } from "@/server/http";
import { rateLimit } from "@/server/rate-limit";
import { setSessionToken } from "@/server/session";

export const POST = route(async (req) => {
  await rateLimit("verify");
  const { token } = await readBody(req, verifyBody);
  const session = await verifyMagicLink(token);
  if (!session) throw new HttpError(400, "This link has expired or was already used. Ask for a new one from your results.");
  await setSessionToken(session.sessionToken);
  return noContent();
});
