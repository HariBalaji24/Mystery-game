import { z } from "zod";
import { createRoom, errorResponse, userId } from "@/multiplayer/server";

const Body = z.object({ name: z.string().trim().min(1).max(24) });

export async function POST(req: Request) {
  try {
    const uid = await userId(req);
    const body = Body.safeParse(await req.json().catch(() => null));
    if (!body.success) return Response.json({ error: "Add your detective name (up to 24 characters)" }, { status: 400 });
    return Response.json({ code: await createRoom(uid, body.data.name) });
  } catch (e) {
    return errorResponse(e);
  }
}
