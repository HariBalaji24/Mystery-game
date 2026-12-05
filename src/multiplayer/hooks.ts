"use client";
import { onlineManager, useMutation, useQuery, useQueryClient, type QueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { toast } from "sonner";
import type { Action, Seat } from "@/game-engine/types";
import type { View } from "@/game-engine/view";
import { api, ApiError, browserClient } from "./client";
import { LIVE } from "./config";

export type Presence = { tab: string; seat?: Seat; status: string; holding?: boolean };
const roomKey = (code: string) => ["room", code] as const;
/** Server clock offset, measured when the response arrives, so countdowns match on both phones. */
const stamp = (v: View): View => ({ ...v, offset: v.serverNow - Date.now() });

function setIfNewer(qc: QueryClient, code: string, v: View) {
  const cur = qc.getQueryData<View>(roomKey(code));
  if (!cur || v.version >= cur.version) qc.setQueryData(roomKey(code), v);
}

export function useOnline() {
  return useSyncExternalStore(
    (cb) => onlineManager.subscribe(cb),
    () => onlineManager.isOnline(),
    () => true,
  );
}

/**
 * Room data comes from the server (the only place that knows both players' secrets).
 * Realtime carries a content-free "version changed" ping plus presence (live status, holding the accuse button).
 */
export function useRoom(code: string) {
  const qc = useQueryClient();
  const query = useQuery<View, ApiError>({
    queryKey: roomKey(code),
    queryFn: () => api<View>(`/api/rooms/${code}`).then(stamp),
    refetchInterval: LIVE ? 20_000 : 1_500,
    retry: (n, e) => !(e instanceof ApiError && [401, 403, 404].includes(e.status)) && n < 4,
  });
  const [channelOk, setChannelOk] = useState(!LIVE);
  const [peers, setPeers] = useState<Presence[]>([]);
  const tab = useRef("");
  const mine = useRef<Presence>({ tab: "", status: "Opening the case file" });
  const sendRef = useRef<(p: Presence) => void>(() => {});

  useEffect(() => {
    tab.current ||= crypto.randomUUID();
    mine.current.tab = tab.current;
    const sb = browserClient();
    if (sb) {
      const ch = sb.channel(`room:${code}`, { config: { presence: { key: tab.current, enabled: true } } });
      ch.on("broadcast", { event: "sync" }, ({ payload }) => {
        const cur = qc.getQueryData<View>(roomKey(code));
        if (!cur || payload?.v > cur.version) qc.invalidateQueries({ queryKey: roomKey(code) });
      });
      ch.on("presence", { event: "sync" }, () => setPeers(Object.values(ch.presenceState<Presence>()).flat()));
      ch.subscribe((status) => {
        setChannelOk(status === "SUBSCRIBED");
        if (status === "SUBSCRIBED") {
          ch.track(mine.current);
          qc.invalidateQueries({ queryKey: roomKey(code) }); // catch up on anything missed while away
        }
      });
      sendRef.current = (p) => void ch.track(p);
      return () => {
        sendRef.current = () => {};
        sb.removeChannel(ch);
      };
    }
    // Demo mode: presence between tabs of one browser.
    const bc = new BroadcastChannel(`presence-${code}`);
    const seen = new Map<string, Presence & { at: number }>();
    const flush = () => {
      const now = Date.now();
      for (const [k, v] of seen) if (now - v.at > 12_000) seen.delete(k);
      setPeers([mine.current, ...seen.values()]);
    };
    bc.onmessage = (e) => {
      seen.set(e.data.tab, { ...e.data, at: Date.now() });
      flush();
    };
    sendRef.current = (p) => {
      bc.postMessage(p);
      flush();
    };
    const beat = setInterval(() => sendRef.current(mine.current), 4_000);
    return () => {
      clearInterval(beat);
      bc.close();
    };
  }, [code, qc]);

  const setPresence = useCallback((p: Omit<Presence, "tab">) => {
    const next = { ...p, tab: tab.current };
    if (JSON.stringify(next) === JSON.stringify(mine.current)) return;
    mine.current = next;
    sendRef.current(next);
  }, []);

  const me = query.data?.me;
  const partner = peers.find((p) => p.seat && p.seat !== me) ?? null;
  return { ...query, channelOk, partner, setPresence };
}

export function useAct(code: string) {
  const qc = useQueryClient();
  return useMutation<View, ApiError, Action>({
    mutationKey: ["act", code],
    mutationFn: (action) => api<View>(`/api/rooms/${code}`, { op: "act", action }).then(stamp),
    onSuccess: (v) => setIfNewer(qc, code, v),
    onError: (e) => {
      toast.error(e.message);
      qc.invalidateQueries({ queryKey: roomKey(code) });
    },
  });
}

export function useJoin(code: string) {
  const qc = useQueryClient();
  return useMutation<View, ApiError, string>({
    mutationFn: (name) => api<View>(`/api/rooms/${code}`, { op: "join", name }).then(stamp),
    onSuccess: (v) => qc.setQueryData(roomKey(code), v),
  });
}

/** One live tab per room per device: a second tab asks before taking over. */
export function useTabGuard(code: string) {
  const [state, setState] = useState<"ok" | "duplicate" | "moved">("ok");
  const bc = useRef<BroadcastChannel | null>(null);
  const id = useRef("");
  useEffect(() => {
    id.current ||= crypto.randomUUID();
    const ch = (bc.current = new BroadcastChannel(`tab-${code}`));
    ch.onmessage = (e) => {
      const m = e.data as { t: string; id: string };
      if (m.id === id.current) return;
      if (m.t === "hello") ch.postMessage({ t: "here", id: id.current });
      if (m.t === "here") setState((s) => (s === "ok" ? "duplicate" : s));
      if (m.t === "takeover") setState("moved");
    };
    ch.postMessage({ t: "hello", id: id.current });
    return () => ch.close();
  }, [code]);
  const takeOver = useCallback(() => {
    bc.current?.postMessage({ t: "takeover", id: id.current });
    setState("ok");
  }, []);
  return { tabState: state, takeOver };
}
