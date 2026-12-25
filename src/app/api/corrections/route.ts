import { correctionBody } from "@/lib/contracts";
import { json, notFound, readBody, route } from "@/server/http";
import { rateLimit } from "@/server/rate-limit";
import { addCorrection } from "@/server/stats";

export const POST = route(async (req) => {
  await rateLimit("corrections");
  const { club_slug, message } = await readBody(req, correctionBody);
  if (!(await addCorrection(club_slug, message))) throw notFound("We couldn't find that club.");
  return json({ ok: true }, 201);
});
