import "server-only";
import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { catalog, getCase } from "@/cases";
import { initialPrivate, initialState, reduce } from "@/game-engine/reducer";
import { buildView } from "@/game-engine/view";
import type { Action, RoomPrivate, RoomState, Seat } from "@/game-engine/types";
import { CODE_CHARS, LIVE, SUPABASE_KEY, SUPABASE_URL } from "./config";

type Row = { state: RoomState; secret: RoomPrivate; version: number };
type Completion = Record<string, string | number>;

interface Store {
  get(code: string): Promise<Row | null>;
  create(code: string, row: Omit<Row, "version">): Promise<boolean>;
  save(code: string, version: number, row: Omit<Row, "version">): Promise<number | null>;
  addCompletion(row: Completion): Promise<void>;
}

export class HttpError extends Error {
  constructor(public status: number, message: string, public code?: string, public extra?: Record<string, unknown>) {
    super(message);
  }
}

const DAY = 24 * 60 * 60 * 1000;

// shortcut: demo rooms live in one server process's memory; fine for local play, use Supabase for real two-phone games.
function memoryStore(): Store {
  const g = globalThis as unknown as { __rooms?: Map<string, Row & { at: number }> };
  const m = (g.__rooms ??= new Map());
  return {
    async get(code) {
      const r = m.get(code);
      if (r && Date.now() - r.at > DAY) m.delete(code);
      return m.has(code) ? structuredClone(m.get(code)!) : null;
    },
    async create(code, row) {
      if (m.has(code)) return false;
      m.set(code, { ...structuredClone(row), version: 1, at: Date.now() });
      return true;
    },
    async save(code, version, row) {
      const r = m.get(code);
      if (!r || r.version !== version) return null;
      m.set(code, { ...structuredClone(row), version: version + 1, at: Date.now() });
      return version + 1;
    },
    async addCompletion() {},
  };
}

const sb = LIVE ? createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: false, autoRefreshToken: false } }) : null;

function supabaseStore(): Store {
  const p_secret = process.env.SERVER_SECRET;
  const call = async <T,>(fn: string, args: Record<string, unknown>) => {
    if (!p_secret) throw new HttpError(503, "Server is missing SERVER_SECRET");
    const { data, error } = await sb!.rpc(fn, { p_secret, ...args });
    if (error) throw new HttpError(503, "The case files are unreachable right now", "store");
    return data as T;
  };
  return {
    async get(p_code) {
      const rows = await call<Row[]>("srv_get_room", { p_code });
      return rows?.[0] ?? null;
    },
    create: (p_code, row) => call<boolean>("srv_create_room", { p_code, p_state: row.state, p_private: row.secret }),
    save: (p_code, p_version, row) => call<number | null>("srv_save_room", { p_code, p_version, p_state: row.state, p_private: row.secret }),
    async addCompletion(p_row) {
      await call("srv_add_completion", { p_row });
    },
  };
}

const store: Store = LIVE ? supabaseStore() : memoryStore();

const sign = (id: string) => createHmac("sha256", process.env.SERVER_SECRET ?? "").update(id).digest("base64url");
/** Fallback identity when Supabase anonymous sign-in is unavailable: a server-signed random id. */
export function guestToken() {
  if (!process.env.SERVER_SECRET) throw new HttpError(503, "Server is missing SERVER_SECRET");
  const id = randomUUID();
  return `g.${id}.${sign(id)}`;
}

/** Anonymous identity: a verified Supabase JWT (or signed guest id) in live mode, a local random id in demo mode. */
export async function userId(req: Request): Promise<string> {
  const h = req.headers.get("authorization") ?? "";
  const token = h.startsWith("Bearer ") ? h.slice(7) : "";
  if (!LIVE) {
    if (/^demo-[a-z0-9-]{8,48}$/.test(token)) return token;
    throw new HttpError(401, "Missing player id");
  }
  if (!token) throw new HttpError(401, "Missing session");
  if (token.startsWith("g.")) {
    const [, id, mac] = token.split(".");
    const ok = !!id && !!mac && mac.length === sign(id).length && timingSafeEqual(Buffer.from(mac), Buffer.from(sign(id)));
    if (!ok || !process.env.SERVER_SECRET) throw new HttpError(401, "Your session is invalid — refresh to continue");
    return id;
  }
  const { data, error } = await sb!.auth.getClaims(token);
  if (error || !data?.claims?.sub) throw new HttpError(401, "Your session expired — refresh to continue");
  return data.claims.sub;
}

const seatOf = (pv: RoomPrivate, uid: string): Seat | null => (pv.members.p1 === uid ? "p1" : pv.members.p2 === uid ? "p2" : null);

function newCode() {
  const bytes = crypto.getRandomValues(new Uint8Array(6));
  return Array.from(bytes, (b) => CODE_CHARS[b % CODE_CHARS.length]).join("");
}

export async function createRoom(uid: string, name: string) {
  for (let i = 0; i < 8; i++) {
    const code = newCode();
    const state = initialState(Date.now());
    state.names.p1 = name;
    const secret = initialPrivate();
    secret.members.p1 = uid;
    if (await store.create(code, { state, secret })) return code;
  }
  throw new HttpError(503, "Could not reserve a room code — try again");
}

/** Load → change → save with optimistic concurrency, retrying if the partner saved first. */
async function mutate(code: string, fn: (row: Row) => void): Promise<Row> {
  for (let attempt = 0; attempt < 5; attempt++) {
    const row = await store.get(code);
    if (!row) throw new HttpError(404, "This room has expired or never existed", "expired");
    fn(row);
    const v = await store.save(code, row.version, row);
    if (v !== null) return { ...row, version: v };
  }
  throw new HttpError(409, "Your partner is acting at the same moment — try again", "busy");
}

export function viewFor(code: string, row: Row, uid: string) {
  const seat = seatOf(row.secret, uid);
  if (!seat) throw new HttpError(403, "Not in this room", "not-member");
  return buildView({
    code,
    version: row.version,
    st: row.state,
    pv: row.secret,
    seat,
    c: row.state.caseId ? getCase(row.state.caseId) : null,
    catalog: catalog(),
    demo: !LIVE,
  });
}

export async function getRoom(code: string, uid: string) {
  const row = await store.get(code);
  if (!row) throw new HttpError(404, "This room has expired or never existed", "expired");
  if (!seatOf(row.secret, uid)) {
    const full = !!(row.secret.members.p1 && row.secret.members.p2);
    throw new HttpError(403, full ? "This room already has two detectives" : "Not in this room", full ? "full" : "not-member", {
      host: row.state.names.p1 ?? "Your partner",
    });
  }
  return viewFor(code, row, uid);
}

export async function joinRoom(code: string, uid: string, name: string) {
  const row = await mutate(code, (r) => {
    if (seatOf(r.secret, uid)) return; // reconnecting player: nothing to change
    const free: Seat | null = !r.secret.members.p1 ? "p1" : !r.secret.members.p2 ? "p2" : null;
    if (!free) throw new HttpError(403, "This room already has two detectives", "full");
    r.secret.members[free] = uid;
    r.state.names[free] = name;
  });
  return viewFor(code, row, uid);
}

export async function act(code: string, uid: string, action: Action) {
  let completed = false;
  const row = await mutate(code, (r) => {
    const seat = seatOf(r.secret, uid);
    if (!seat) throw new HttpError(403, "Not in this room", "not-member");
    let n = 0;
    const res = reduce(r.state, r.secret, seat, action, {
      now: Date.now(),
      id: () => `${Date.now().toString(36)}${(n++).toString(36)}${Math.random().toString(36).slice(2, 5)}`,
      rand: Math.random,
      getCase,
    });
    if (res.error !== null) throw new HttpError(409, res.error, "rule");
    completed = res.completed;
  });
  if (completed && row.state.result && row.secret.members.p1 && row.secret.members.p2) {
    const [a, b] = [row.secret.members.p1, row.secret.members.p2].sort();
    const res = row.state.result;
    await store
      .addCompletion({
        couple_key: `${a}:${b}`, user_a: a, user_b: b, case_id: row.state.caseId!, case_version: getCase(row.state.caseId!)?.version ?? 1,
        duration_ms: res.durationMs, hints: res.hints, accuracy: res.accuracy, agreement: res.agreement, score: res.score, rank: res.rank,
      })
      .catch(() => {}); // history is best-effort; the game result already lives in the room
  }
  return viewFor(code, row, uid);
}

export function errorResponse(e: unknown) {
  if (e instanceof HttpError) return Response.json({ error: e.message, code: e.code, ...e.extra }, { status: e.status });
  console.error(e);
  return Response.json({ error: "Something went wrong" }, { status: 500 });
}
