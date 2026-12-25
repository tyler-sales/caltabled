import { getPublishedClub } from "@/server/clubs";
import { json, notFound, route } from "@/server/http";

export const GET = route<{ slug: string }>(async (_req, { slug }) => {
  const club = await getPublishedClub(slug);
  if (!club) throw notFound("We couldn't find that club.");
  return json(club);
});
