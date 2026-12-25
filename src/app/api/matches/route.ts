import { createMatchBody } from "@/lib/contracts";
import { HttpError, json, readBody, route } from "@/server/http";
import { rateLimit } from "@/server/rate-limit";
import { createResponse } from "@/server/results";
import { getSessionUser, hashToken, newToken, readOwnerToken, setOwnerToken } from "@/server/session";

export const POST = route(async (req) => {
  await rateLimit("matches");
  const body = await readBody(req, createMatchBody);
  const owner = (await readOwnerToken()) ?? newToken();
  const user = await getSessionUser();
  const saved = await createResponse({ answers: body.answers, attemptId: body.attempt_id, ownerHash: hashToken(owner), userId: user?.id });
  if (!saved) throw new HttpError(409, "This attempt was already saved from another browser. Please start again.");
  await setOwnerToken(owner);
  return json({ id: saved.id }, 201);
});
