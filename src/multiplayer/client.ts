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
  const c = browserClient()!;
  const { data } = await c.auth.getSession();
  if (data.session) return data.session.access_token;
  pending ??= c.auth.signInAnonymously().then(({ data, error }) => {
    pending = null;
    if (error || !data.session) throw new ApiError(error?.message ?? "Could not start an anonymous session", 401, "auth");
    return data.session.access_token;
  });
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
