import { z } from "zod";
import { Action } from "@/game-engine/types";
import { CODE_RE } from "@/multiplayer/config";
import { act, errorResponse, getRoom, HttpError, joinRoom, userId } from "@/multiplayer/server";

const Body = z.discriminatedUnion("op", [
  z.object({ op: z.literal("join"), name: z.string().trim().min(1).max(24) }),
  z.object({ op: z.literal("act"), action: Action }),
]);

async function code(ctx: RouteContext<"/api/rooms/[code]">) {
  const c = (await ctx.params).code.toUpperCase();
  if (!CODE_RE.test(c)) throw new HttpError(404, "That code doesn't look right — six letters and numbers, no 0, O, 1 or I", "invalid");
  return c;
}

export async function GET(req: Request, ctx: RouteContext<"/api/rooms/[code]">) {
  try {
    const c = await code(ctx);
    return Response.json(await getRoom(c, await userId(req)), { headers: { "cache-control": "no-store" } });
  } catch (e) {
    return errorResponse(e);
  }
}

export async function POST(req: Request, ctx: RouteContext<"/api/rooms/[code]">) {
  try {
    const c = await code(ctx);
    const uid = await userId(req);
    const body = Body.safeParse(await req.json().catch(() => null));
    if (!body.success) return Response.json({ error: "That move isn't valid" }, { status: 400 });
    const view = body.data.op === "join" ? await joinRoom(c, uid, body.data.name) : await act(c, uid, body.data.action);
    return Response.json(view);
  } catch (e) {
    return errorResponse(e);
  }
}
