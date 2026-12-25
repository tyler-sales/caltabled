import { deleteAccount } from "@/server/auth";
import { HttpError, noContent, route } from "@/server/http";
import { clearSessionToken, getSessionUser } from "@/server/session";

export const DELETE = route(async () => {
  const user = await getSessionUser();
  if (!user) throw new HttpError(401, "You're not signed in.");
  await deleteAccount(user);
  await clearSessionToken();
  return noContent();
});
