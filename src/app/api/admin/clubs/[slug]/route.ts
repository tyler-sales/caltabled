import { reviewBody } from "@/lib/contracts";
import { isLocalAdmin } from "@/server/admin";
import { MissingSourceError, setReviewStatus } from "@/server/clubs";
import { HttpError, json, notFound, readBody, route } from "@/server/http";

export const POST = route<{ slug: string }>(async (req, { slug }) => {
  if (!isLocalAdmin()) throw notFound();
  const { status } = await readBody(req, reviewBody);
  try {
    const club = await setReviewStatus(slug, status);
    if (!club) throw notFound("We couldn't find that club file.");
    return json(club);
  } catch (e) {
    if (e instanceof MissingSourceError) throw new HttpError(409, "Add a source and a verified date to the file before approving it.");
    throw e;
  }
});
