"use client";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { LIVE, SUPABASE_KEY, SUPABASE_URL } from "./config";

let sb: SupabaseClient | null = null;
/** Browser Supabase client; its anonymous session persists in localStorage so a refresh reconnects as the same player. */
export const browserClient = () => (LIVE ? (sb ??= createClient(SUPABASE_URL, SUPABASE_KEY)) : null);

export class ApiError extends Error {
  constructor(message: string, public status: number, public code?: string, public body?: Record<string, unknown>) {
    super(message);
  }
}

let pending: Promise<string> | null = null;
export async function token(): Promise<string> {
  if (!LIVE) {
    let id = localStorage.getItem("mystery-demo-id");
    if (!id) localStorage.setItem("mystery-demo-id", (id = `demo-${crypto.randomUUID()}`));
    return id;
  }
  const guest = localStorage.getItem("mystery-guest");
  if (guest) return guest;
  const c = browserClient()!;
  const { data } = await c.auth.getSession();
  if (data.session) return data.session.access_token;
  pending ??= c.auth
    .signInAnonymously()
    .then(async ({ data, error }) => {
      if (data.session) return data.session.access_token;
      // Anonymous sign-in disabled or unavailable: fall back to a server-signed guest id.
      const res = await fetch("/api/guest", { method: "POST" });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.token) throw new ApiError(error?.message ?? "Could not start an anonymous session", 401, "auth");
      localStorage.setItem("mystery-guest", json.token);
      return json.token as string;
    })
    .finally(() => (pending = null));
  return pending;
}

export async function api<T>(path: string, body?: unknown): Promise<T> {
  const res = await fetch(path, {
    method: body === undefined ? "GET" : "POST",
    headers: { authorization: `Bearer ${await token()}`, "content-type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
    cache: "no-store",
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(json.error ?? "Something went wrong", res.status, json.code, json);
  return json as T;
}
