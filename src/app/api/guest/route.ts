import { errorResponse, guestToken } from "@/multiplayer/server";

/** Issues a signed anonymous identity when Supabase anonymous sign-in is turned off. */
export async function POST() {
  try {
    return Response.json({ token: guestToken() });
  } catch (e) {
    return errorResponse(e);
  }
}
