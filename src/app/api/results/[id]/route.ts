import { HttpError, json, noContent, notFound, route } from "@/server/http";
import { deleteResponse, getResult } from "@/server/results";
import { getViewer } from "@/server/session";

export const GET = route<{ id: string }>(async (_req, { id }) => {
  const result = await getResult(id);
  if (!result) throw notFound("We couldn't find that result.");
  return json(result);
});

export const DELETE = route<{ id: string }>(async (_req, { id }) => {
  const access = await deleteResponse(id, await getViewer());
  if (access === "not_found") throw notFound("We couldn't find that result.");
  if (access === "forbidden") throw new HttpError(403, "Only the person who took this quiz can delete it.");
  return noContent();
});
