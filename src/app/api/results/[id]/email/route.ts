import { emailBody } from "@/lib/contracts";
import { requestMagicLink } from "@/server/auth";
import { HttpError, json, linkOrigin, notFound, readBody, route } from "@/server/http";
import { rateLimit } from "@/server/rate-limit";
import { checkOwner } from "@/server/results";
import { getViewer } from "@/server/session";

export const POST = route<{ id: string }>(async (req, { id }) => {
  await rateLimit("email");
  const { email } = await readBody(req, emailBody);
  const access = await checkOwner(id, await getViewer());
  if (access === "not_found") throw notFound("We couldn't find that result.");
  if (access === "forbidden") throw new HttpError(403, "Only the person who took this quiz can email it.");
  await requestMagicLink({ email, responseId: id, origin: linkOrigin(req) });
  return json({ ok: true }, 202); // the same answer whether or not we know the address
});
