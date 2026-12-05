"use client";
import {
  Camera, Check, FileText, FlaskConical, KeyRound, Lock, Mail, Map as MapIcon, MessageCircle, Package, Receipt, Ticket, Users, Wifi, WifiOff,
} from "lucide-react";
import { motion } from "motion/react";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { Action, Seat } from "@/game-engine/types";
import type { CaseView, View } from "@/game-engine/view";
import type { Presence } from "@/multiplayer/hooks";
import { useUi } from "@/stores/ui";
import { cn, initials, ROLE } from "@/lib/utils";

export type CV = CaseView;
export interface RoomCtx {
  v: View;
  c: CV;
  act: (a: Action) => void;
  busy: boolean;
  partner: Presence | null;
  setStatus: (status: string, holding?: boolean) => void;
  offset: number;
}
const Ctx = createContext<RoomCtx | null>(null);
export const RoomProvider = Ctx.Provider;
export const useRoomCtx = () => useContext(Ctx)!;
export const partnerOf = (s: Seat): Seat => (s === "p1" ? "p2" : "p1");

/** Server-aligned clock so both phones show the same countdown. */
export function useNow(offset: number, every = 1000) {
  const [now, setNow] = useState(() => Date.now() + offset);
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now() + offset), every);
    return () => clearInterval(id);
  }, [offset, every]);
  return now;
}

let ctx: AudioContext | null = null;
/** Soft synthesized chimes; no audio files. */
export function sfx(kind: "tap" | "reveal" | "join" | "success" | "soft") {
  if (!useUi.getState().sound) return;
  try {
    ctx ??= new AudioContext();
    const notes = { tap: [660], soft: [520], reveal: [523, 784], join: [392, 523, 659], success: [523, 659, 784, 1047] }[kind];
    notes.forEach((f, i) => {
      const o = ctx!.createOscillator();
      const g = ctx!.createGain();
      const t = ctx!.currentTime + i * 0.11;
      o.type = "sine";
      o.frequency.value = f;
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(0.07, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.6);
      o.connect(g).connect(ctx!.destination);
      o.start(t);
      o.stop(t + 0.65);
    });
    navigator.vibrate?.(kind === "tap" ? 8 : 18);
  } catch {}
}

export const KIND_ICON = {
  photo: Camera, receipt: Receipt, letter: Mail, ticket: Ticket, key: KeyRound, map: MapIcon, transcript: MessageCircle, object: Package, report: FlaskConical,
} as const;
export const KindIcon = ({ kind, className }: { kind: keyof typeof KIND_ICON; className?: string }) => {
  const I = KIND_ICON[kind] ?? FileText;
  return <I aria-hidden className={className} />;
};

export function VisLabel({ vis }: { vis: string }) {
  if (vis === "shared")
    return (
      <span className="label-chip bg-navy/85 text-cream">
        <Users className="size-3.5" aria-hidden /> Shared with both detectives
      </span>
    );
  if (vis === "discussion")
    return (
      <span className="label-chip bg-gold text-navy">
        <MessageCircle className="size-3.5" aria-hidden /> Unlocked after discussion
      </span>
    );
  return (
    <span className="label-chip bg-burgundy text-rose ring-1 ring-rose/40">
      <Lock className="size-3.5" aria-hidden /> Visible only to you — describe it to your partner
    </span>
  );
}

export function Avatar({ name, seat, size = "md" }: { name?: string; seat: Seat; size?: "md" | "lg" }) {
  return (
    <span
      aria-hidden
      className={cn(
        "grid shrink-0 place-items-center rounded-full font-serif font-semibold ring-2",
        seat === "p1" ? "bg-burgundy text-gold-soft ring-gold/60" : "bg-navy-2 text-rose ring-rose/60",
        size === "lg" ? "size-16 text-2xl" : "size-10 text-lg",
      )}
    >
      {initials(name)}
    </span>
  );
}

export function DetectiveCard({ seat, name, you, joined, status, ready }: { seat: Seat; name?: string; you: boolean; joined: boolean; status?: string; ready?: boolean }) {
  return (
    <motion.div
      layout
      initial={{ opacity: 0, rotateY: -25, y: 10 }}
      animate={{ opacity: 1, rotateY: 0, y: 0 }}
      transition={{ duration: 0.5, ease: [0.2, 0.7, 0.2, 1] }}
      className={cn("paper relative overflow-hidden rounded-2xl p-4", !joined && "opacity-70")}
    >
      <div className="fingerprint pointer-events-none absolute -right-6 -top-6 size-28 opacity-60" />
      <p className="text-[13px] font-semibold uppercase tracking-wide text-burgundy/80">{ROLE[seat]}</p>
      <div className="mt-2 flex items-center gap-3">
        <Avatar name={joined ? name : "?"} seat={seat} />
        <div className="min-w-0">
          <p className="truncate font-serif text-2xl font-semibold text-navy">{joined ? name : "Awaiting partner…"}</p>
          <p className="text-[14px] text-navy/70">{you ? "You" : joined ? status ?? "Connected" : "Share the code to invite them"}</p>
        </div>
      </div>
      {ready && (
        <span className="seal seal-gold absolute right-3 top-3 size-10 text-[11px] font-bold" aria-label="Ready">
          <Check className="size-5" aria-hidden />
        </span>
      )}
    </motion.div>
  );
}

export function ConnectionPill({ state }: { state: "connected" | "reconnecting" | "offline" }) {
  const label = { connected: "Connected", reconnecting: "Reconnecting…", offline: "Offline — moves will sync" }[state];
  return (
    <span role="status" className={cn("label-chip", state === "connected" ? "bg-slate/15 text-slate" : "bg-evidence/25 text-cream")}>
      {state === "connected" ? <Wifi className="size-3.5" aria-hidden /> : <WifiOff className="size-3.5" aria-hidden />}
      {label}
    </span>
  );
}

export function RoundSeals({ round, phase }: { round: number; phase: string }) {
  const done = (r: number) => r < round || phase === "accusation" || phase === "reveal";
  return (
    <ol className="flex items-center" aria-label={`Round ${round} of 3`}>
      {[1, 2, 3].map((r) => (
        <li key={r} className="flex items-center">
          {r > 1 && <span aria-hidden className={cn("h-0.5 w-6", done(r - 1) ? "bg-gold" : "bg-slate/40")} />}
          <span
            className={cn("seal size-8 text-[13px] font-bold", done(r) ? "seal-gold" : r === round ? "animate-pulse-ring" : "opacity-50 grayscale")}
            aria-current={r === round && !done(r) ? "step" : undefined}
          >
            {done(r) ? <Check className="size-4" aria-label={`Round ${r} complete`} /> : <span aria-label={`Round ${r}`}>{["I", "II", "III"][r - 1]}</span>}
          </span>
        </li>
      ))}
    </ol>
  );
}

export function Panel({ children, className, title, id }: { children: ReactNode; className?: string; title?: ReactNode; id?: string }) {
  return (
    <section aria-labelledby={id} className={cn("glass p-5", className)}>
      {title && (
        <h2 id={id} className="mb-3 text-2xl text-gold-soft">
          {title}
        </h2>
      )}
      {children}
    </section>
  );
}

export function WaitingNote({ children }: { children: ReactNode }) {
  return (
    <p role="status" className="mt-3 flex items-center gap-2 text-[15px] text-rose">
      <span className="size-2.5 shrink-0 rounded-full bg-rose animate-pulse-ring" aria-hidden />
      {children}
    </p>
  );
}
