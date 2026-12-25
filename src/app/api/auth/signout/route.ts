import { endSession } from "@/server/auth";
import { noContent, route } from "@/server/http";
import { clearSessionToken, readSessionToken } from "@/server/session";

export const POST = route(async () => {
  const token = await readSessionToken();
  if (token) await endSession(token);
  await clearSessionToken();
  return noContent();
});
