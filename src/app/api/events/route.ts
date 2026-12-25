import { eventBody } from "@/lib/contracts";
import { noContent, readBody, route } from "@/server/http";
import { rateLimit } from "@/server/rate-limit";
import { getViewer } from "@/server/session";
import { recordEvent } from "@/server/stats";

export const POST = route(async (req) => {
  await rateLimit("events");
  await recordEvent(await readBody(req, eventBody), await getViewer());
  return noContent();
});
