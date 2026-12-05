"use client";
import { ArrowLeftRight, Clock, Copy, Dices, Lock, Share2, Timer, Volume2, VolumeX } from "lucide-react";
import { motion } from "motion/react";
import Link from "next/link";
import QRCode from "qrcode";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { CaseSummary } from "@/game-engine/types";
import { cn, ROLE } from "@/lib/utils";
import { useUi } from "@/stores/ui";
import { ConnectionPill, DetectiveCard, partnerOf, sfx, useRoomCtx, WaitingNote } from "./shared";

const COMING = [
  "The Missing Minute at Hotel Azure", "The Masquerade's Silent Guest", "A Fatal Course at Table Seven", "The Secret Beneath Gallery Nine",
  "The Lighthouse Keeper's Final Signal", "The Locked Room at Wintermere", "The Vanishing Violinist", "Midnight at the Observatory", "The Poisoned Page",
];
const LEVELS = ["all", "beginner", "intermediate", "advanced"] as const;

export function TopBar({ conn }: { conn: "connected" | "reconnecting" | "offline" }) {
  const { sound, toggleSound } = useUi();
  return (
    <header className="pt-safe mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 pb-2">
      <Link href="/" className="serif text-xl text-gold-soft">Two of a Kind</Link>
      <div className="flex items-center gap-1">
        <ConnectionPill state={conn} />
        <Button variant="ghost" size="icon" onClick={toggleSound} aria-label={sound ? "Mute sounds" : "Turn sounds on"} aria-pressed={sound}>
          {sound ? <Volume2 /> : <VolumeX />}
        </Button>
      </div>
    </header>
  );
}

export function CaseFolder({ c, selected, onSelect, disabled }: { c: CaseSummary; selected?: boolean; onSelect?: () => void; disabled?: boolean }) {
  const Comp = onSelect ? "button" : "div";
  return (
    <Comp
      {...(onSelect ? { type: "button" as const, onClick: onSelect, disabled, "aria-pressed": selected } : {})}
      className={cn("group relative block w-full pt-4 text-left transition-transform", onSelect && "active:scale-[.98]")}
    >
      <span aria-hidden className={cn("absolute left-5 top-0 h-5 w-28 rounded-t-xl", selected ? "bg-gold" : "bg-[#d9c9a3]")} />
      <span
        className={cn(
          "paper relative block rounded-2xl rounded-tl-none border-2 p-5",
          selected ? "border-gold shadow-[0_0_0_4px_rgb(200_169_107/.25)]" : "border-transparent",
        )}
      >
        <span className="flex items-start justify-between gap-3">
          <span className="text-[13px] font-semibold uppercase tracking-wide text-burgundy/80">{c.location}</span>
          {selected && <span className="seal seal-gold size-9 shrink-0 text-[10px] font-bold">CHOSEN</span>}
        </span>
        <span className="mt-1 block font-serif text-[26px] font-semibold leading-tight text-navy">{c.title}</span>
        <span className="mt-2 block text-[15px] leading-snug text-navy/80">{c.hook}</span>
        <span className="mt-3 flex flex-wrap gap-2 text-[13px] text-navy/80">
          <span className="label-chip bg-navy/10 capitalize">{c.difficulty}</span>
          <span className="label-chip bg-navy/10"><Clock className="size-3.5" aria-hidden /> ~{c.minutes} min</span>
          <span className="label-chip bg-navy/10 capitalize">{c.mood}</span>
        </span>
      </span>
    </Comp>
  );
}

function RoomCode({ code }: { code: string }) {
  const [qr, setQr] = useState("");
  const link = typeof window === "undefined" ? "" : `${location.origin}/r/${code}`;
  useEffect(() => {
    QRCode.toDataURL(`${location.origin}/r/${code}`, { margin: 1, width: 240, color: { dark: "#0b1020", light: "#f3e9d2" } }).then(setQr);
  }, [code]);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      toast.success("Invite link copied");
    } catch {
      toast("Copy failed — read the code aloud instead");
    }
  };
  const share = () => navigator.share?.({ title: "Two of a Kind", text: `Join my investigation — room ${code}`, url: link }).catch(() => {});
  return (
    <section aria-labelledby="code-h" className="glass flex flex-col items-center gap-4 p-5 sm:flex-row sm:items-center">
      {qr ? <img src={qr} alt={`QR code to join room ${code}`} className="size-36 rounded-xl" /> : <div className="size-36 rounded-xl bg-cream/10" />}
      <div className="min-w-0 flex-1 text-center sm:text-left">
        <h2 id="code-h" className="text-[15px] font-sans font-normal text-slate">Room code</h2>
        <p className="font-serif text-5xl font-semibold tracking-[0.18em] text-gold-soft" aria-label={code.split("").join(" ")}>{code}</p>
        <div className="mt-3 flex flex-wrap justify-center gap-2 sm:justify-start">
          <Button size="sm" variant="secondary" onClick={copy}><Copy /> Copy link</Button>
          {typeof navigator !== "undefined" && "share" in navigator && <Button size="sm" variant="secondary" onClick={share}><Share2 /> Share</Button>}
        </div>
      </div>
    </section>
  );
}

export function Lobby({ conn }: { conn: "connected" | "reconnecting" | "offline" }) {
  const { v, act, partner, setStatus, busy } = useRoomCtx();
  const me = v.me, other = partnerOf(me);
  const [name, setName] = useState(v.st.names[me] ?? "");
  const [level, setLevel] = useState<(typeof LEVELS)[number]>("all");
  const cases = (v.catalog ?? []).filter((c) => level === "all" || c.difficulty === level);
  const chosen = v.catalog?.find((c) => c.id === v.st.caseId);
  useEffect(() => setStatus(v.st.ready[me] ? "Ready to begin" : "Choosing a case"), [v.st.ready, me, setStatus]);

  const canReady = v.partnerJoined && !!v.st.caseId;
  return (
    <div className="pb-28">
      <TopBar conn={conn} />
      <main className="mx-auto grid max-w-5xl gap-5 px-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
        <div className="flex flex-col gap-5">
          <div>
            <h1 className="text-4xl text-cream">The waiting room</h1>
            <p className="mt-1 text-cream/75">Two detectives, one case. Pick roles, choose a folder, then both press ready.</p>
          </div>
          <RoomCode code={v.code} />
          <div className="grid gap-3 sm:grid-cols-2" style={{ perspective: 800 }}>
            {(["p1", "p2"] as const).map((s) => (
              <DetectiveCard key={s + (v.st.names[s] ?? "")} seat={s} name={v.st.names[s]} you={s === me} joined={s === me || v.partnerJoined} status={s === other ? partner?.status : undefined} ready={!!v.st.ready[s]} />
            ))}
          </div>
          <form
            className="glass flex flex-col gap-3 p-4"
            onSubmit={(e) => {
              e.preventDefault();
              if (name.trim() && name.trim() !== v.st.names[me]) (act({ type: "name", name: name.trim() }), localStorage.setItem("mystery-name", name.trim()));
            }}
          >
            <label htmlFor="nm" className="text-[15px] text-cream/85">You are the <b className="text-gold-soft">{ROLE[me]}</b>. Your name:</label>
            <div className="flex gap-2">
              <Input id="nm" value={name} onChange={(e) => setName(e.target.value)} maxLength={24} />
              <Button type="submit" variant="secondary" disabled={!name.trim() || name.trim() === v.st.names[me]}>Save</Button>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button type="button" size="sm" variant="ghost" onClick={() => act({ type: "swap" })} disabled={!v.partnerJoined}><ArrowLeftRight /> Swap roles</Button>
              <Button type="button" size="sm" variant="ghost" onClick={() => act({ type: "shuffle" })} disabled={!v.partnerJoined}><Dices /> Random roles</Button>
            </div>
            <p className="text-[14px] text-slate">The Lead Detective holds testimony and motives. The Forensic Partner holds objects, receipts and reports.</p>
          </form>
        </div>

        <section aria-labelledby="cases-h" className="flex flex-col gap-3">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <h2 id="cases-h" className="text-3xl text-gold-soft">Choose a case</h2>
            <div role="group" aria-label="Filter by difficulty" className="flex flex-wrap gap-1">
              {LEVELS.map((l) => (
                <button key={l} type="button" aria-pressed={level === l} onClick={() => setLevel(l)}
                  className={cn("min-h-11 rounded-full px-3 text-[14px] capitalize", level === l ? "bg-gold text-navy" : "text-cream/80 hover:bg-cream/10")}>
                  {l}
                </button>
              ))}
            </div>
          </div>
          {cases.length === 0 && <p className="glass p-5 text-cream/80">No cases at this level yet — try another filter.</p>}
          {cases.map((c) => (
            <CaseFolder key={c.id} c={c} selected={c.id === v.st.caseId} onSelect={() => (sfx("tap"), act({ type: "case", caseId: c.id }))} />
          ))}
          <details className="glass p-4">
            <summary className="min-h-11 cursor-pointer content-center text-cream/85">Sealed folders — coming soon ({COMING.length})</summary>
            <ul className="mt-3 grid gap-2">
              {COMING.map((t) => (
                <li key={t} className="flex items-center gap-3 text-cream/70">
                  <span className="seal size-8 shrink-0"><Lock className="size-3.5" aria-hidden /></span>
                  <span className="serif text-lg">{t}</span>
                </li>
              ))}
            </ul>
          </details>
          <label className="glass flex min-h-14 cursor-pointer items-center justify-between gap-3 px-5">
            <span className="flex items-center gap-2"><Timer className="size-5 text-gold" aria-hidden /> Synchronized 15-minute timer</span>
            <input type="checkbox" className="size-6 accent-[#c8a96b]" checked={v.st.timerOn} onChange={(e) => act({ type: "timerOn", on: e.target.checked })} />
          </label>
        </section>
      </main>

      <motion.div initial={{ y: 80 }} animate={{ y: 0 }} className="fixed inset-x-0 bottom-0 z-20 border-t border-gold/20 bg-navy/90 px-4 pt-3 pb-[max(12px,env(safe-area-inset-bottom))] backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center gap-3">
          <div className="min-w-0 flex-1 text-[15px]">
            {!v.partnerJoined ? <span className="text-rose">Waiting for your partner to join…</span>
              : !chosen ? <span className="text-cream/80">Choose a case together.</span>
              : <span className="text-cream/85"><b className="serif text-lg text-gold-soft">{chosen.title}</b> · {chosen.difficulty} · ~{chosen.minutes} min{v.st.ready[other] ? " · partner ready" : ""}</span>}
          </div>
          <Button disabled={!canReady || busy} onClick={() => (sfx("tap"), act({ type: "ready", on: !v.st.ready[me] }))} className={cn(v.st.ready[me] && "animate-pulse-ring")}>
            {v.st.ready[me] ? "Ready ✓" : "Ready"}
          </Button>
        </div>
        {v.st.ready[me] && !v.st.ready[other] && <div className="mx-auto max-w-5xl"><WaitingNote>Waiting for your partner</WaitingNote></div>}
      </motion.div>
    </div>
  );
}
