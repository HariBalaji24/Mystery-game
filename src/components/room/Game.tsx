"use client";
import { Clock, FolderOpen, Lightbulb, NotebookPen, Pause, Play, Search, Users } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/dialog";
import { HINT_COST } from "@/scoring/score";
import { cn, mmss, ROLE } from "@/lib/utils";
import { useUi, type Tab } from "@/stores/ui";
import { Challenge } from "./Challenge";
import { EvidenceList } from "./Evidence";
import { TopBar } from "./Lobby";
import { Notebook } from "./Notebook";
import { Suspects } from "./Suspects";
import { Timeline } from "./Timeline";
import { Panel, partnerOf, RoundSeals, sfx, useNow, useRoomCtx, WaitingNote } from "./shared";

const TABS: { id: Tab; label: string; icon: typeof Clock; status: string }[] = [
  { id: "case", label: "Case", icon: FolderOpen, status: "Reviewing the case" },
  { id: "evidence", label: "Evidence", icon: Search, status: "Examining evidence" },
  { id: "suspects", label: "Suspects", icon: Users, status: "Interviewing a suspect" },
  { id: "timeline", label: "Timeline", icon: Clock, status: "Updating the timeline" },
  { id: "notebook", label: "Notebook", icon: NotebookPen, status: "Writing in the notebook" },
];
const HINT_NAMES = ["Gentle Nudge", "Strong Lead", "Near Revelation"];
const LIMIT = 15 * 60 * 1000;

function objective(phase: string, round: number) {
  if (phase === "challenge") return "Couple challenge — work it out together, out loud.";
  if (phase === "accusation") return "Build your theory, compare it, then accuse together.";
  return [
    "Round I — Describe your private clues aloud and start the shared timeline.",
    "Round II — New evidence. Hunt for a statement that doesn't fit the facts.",
    "Round III — Final clues. Who had motive, method and opportunity?",
  ][round - 1];
}

function GameTimer() {
  const { v, act, offset } = useRoomCtx();
  const now = useNow(offset);
  const t = v.st.timer;
  if (!v.st.timerOn || t.start === null) return null;
  const left = LIMIT - ((t.pausedAt ?? now) - t.start - t.paused);
  return (
    <div className="flex items-center gap-1">
      <span role="timer" aria-label="Time remaining" className={cn("font-mono text-[15px] tabular-nums", left <= 60_000 ? "text-rose" : "text-cream/85")}>
        {left > 0 ? mmss(left) : "Time's up"}
      </span>
      <Button variant="ghost" size="icon" aria-label={t.pausedAt ? "Resume timer" : "Pause timer"} onClick={() => act({ type: "pause", on: !t.pausedAt })}>
        {t.pausedAt ? <Play /> : <Pause />}
      </Button>
    </div>
  );
}

function Hints() {
  const { v, c, act } = useRoomCtx();
  const [ask, setAsk] = useState(false);
  const me = v.me, other = partnerOf(me);
  const h = v.st.hints, next = h.used + 1;
  return (
    <Panel title={<span className="flex items-center gap-2"><Lightbulb className="size-6" aria-hidden /> Hints</span>} id="hints-h">
      {c.hints.length === 0 && <p className="text-cream/75">Stuck? Hints cost {HINT_COST} points each and need both of you to agree. No shame in asking.</p>}
      <ol className="grid gap-3">
        {c.hints.map((t, i) => (
          <motion.li key={i} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="paper rounded-xl p-4">
            <p className="text-[13px] font-semibold uppercase tracking-wide text-burgundy/80">{HINT_NAMES[i]}</p>
            <p className="mt-1 text-navy">{t}</p>
          </motion.li>
        ))}
      </ol>
      {next <= 3 && (
        <div className="mt-4">
          {h.votes[other] === next && h.votes[me] !== next && <p className="mb-2 text-[15px] text-gold-soft">Your partner would like the {HINT_NAMES[next - 1]}.</p>}
          {h.votes[me] === next ? (
            <>
              <WaitingNote>Waiting for your partner to agree to the {HINT_NAMES[next - 1]}</WaitingNote>
              <Button variant="ghost" size="sm" className="mt-2" onClick={() => act({ type: "hint", level: null })}>Cancel request</Button>
            </>
          ) : (
            <Button variant="secondary" onClick={() => setAsk(true)}>{h.votes[other] === next ? "Agree to" : "Ask for"} the {HINT_NAMES[next - 1]}</Button>
          )}
        </div>
      )}
      <ConfirmDialog open={ask} onOpenChange={setAsk} title={`The ${HINT_NAMES[next - 1] ?? ""}`} confirm="Request hint" onConfirm={() => act({ type: "hint", level: next })}>
        Hints reveal only when you both agree, and each costs {HINT_COST} points from your shared score. Great detectives ask for help too.
      </ConfirmDialog>
    </Panel>
  );
}

function CaseTab() {
  const { v, c, act } = useRoomCtx();
  const me = v.me, other = partnerOf(me);
  const ready = !!v.st.ready[me];
  return (
    <div className="grid gap-4">
      <Panel>
        <p className="text-rose">{c.briefing.time} · {c.briefing.place}</p>
        <h2 className="mt-1 text-3xl text-gold-soft">{c.briefing.victim.name}</h2>
        <p className="mt-2 text-cream/85">{c.briefing.incident}</p>
        <details className="mt-3">
          <summary className="min-h-11 cursor-pointer content-center text-[15px] text-gold-soft">Your private role — {ROLE[me]}</summary>
          <p className="mt-1 text-cream/85">{c.myRole}</p>
        </details>
      </Panel>
      <Panel title="Finish this round" id="round-h">
        <p className="text-cream/80">When you've shared what you hold, mark the round complete. The next round opens when you're both done.</p>
        <Button className={cn("mt-4 w-full", ready && "animate-pulse-ring")} variant={ready ? "secondary" : "primary"} onClick={() => (sfx("tap"), act({ type: "ready", on: !ready }))}>
          {ready ? "Round complete ✓ — tap to keep investigating" : `Mark round ${["I", "II", "III"][v.st.round - 1]} complete`}
        </Button>
        {ready && !v.st.ready[other] && <WaitingNote>Your partner is still investigating — perhaps they noticed something you missed.</WaitingNote>}
        {!ready && v.st.ready[other] && <p className="mt-3 text-[15px] text-gold-soft">Your partner has finished this round.</p>}
      </Panel>
      <Hints />
    </div>
  );
}

export function Game({ conn, accusation }: { conn: "connected" | "reconnecting" | "offline"; accusation?: ReactNode }) {
  const { v, c, partner, setStatus } = useRoomCtx();
  const { tab, setTab } = useUi();
  const phase = v.st.phase;
  const unopened = c.evidence.filter((e) => !v.mine.opened.includes(e.id)).length;

  useEffect(() => {
    if (phase === "challenge" || phase === "accusation") setTab("case");
  }, [phase, v.st.round, setTab]);
  useEffect(() => {
    const status = v.st.ready[v.me] ? "Ready for the next round"
      : tab === "case" && phase === "challenge" ? "Working on the challenge"
      : tab === "case" && phase === "accusation" ? "Building a theory"
      : TABS.find((t) => t.id === tab)!.status;
    setStatus(status);
  }, [tab, phase, v.st.ready, v.me, setStatus]);

  const body =
    tab === "case" ? (phase === "challenge" ? <Challenge key={`${v.st.ch?.index}-${v.st.ch?.tries}`} /> : phase === "accusation" ? accusation : <CaseTab />)
    : tab === "evidence" ? <EvidenceList />
    : tab === "suspects" ? <Suspects />
    : tab === "timeline" ? <Timeline />
    : <Notebook />;

  return (
    <div className="pb-nav min-h-dvh">
      <TopBar conn={conn} />
      <div className="sticky top-0 z-10 border-b border-gold/15 bg-navy/85 backdrop-blur">
        <div className="mx-auto flex max-w-3xl flex-col gap-2 px-4 py-3">
          <div className="flex items-center justify-between gap-3">
            <h1 className="serif truncate text-xl text-cream">{c.title}</h1>
            <RoundSeals round={v.st.round} phase={phase} />
          </div>
          <p className="text-[15px] leading-snug text-gold-soft">{objective(phase, v.st.round)}</p>
          <div className="flex items-center justify-between gap-2 text-[14px] text-slate">
            <span aria-live="polite" className="truncate">
              <span className={cn("mr-1.5 inline-block size-2 rounded-full", partner ? "bg-rose" : "bg-slate/50")} aria-hidden />
              {v.st.names[partnerOf(v.me)] ?? "Partner"}: {partner?.status ?? "away for a moment"}
            </span>
            <GameTimer />
          </div>
        </div>
      </div>
      <main className="mx-auto max-w-3xl px-4 py-4">
        <AnimatePresence mode="wait">
          <motion.div key={tab + phase} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }}>
            {body}
          </motion.div>
        </AnimatePresence>
      </main>
      <nav aria-label="Investigation" className="fixed inset-x-0 bottom-0 z-20 border-t border-gold/20 bg-navy/95 pb-[env(safe-area-inset-bottom)] backdrop-blur">
        <ul className="mx-auto grid max-w-3xl grid-cols-5">
          {TABS.map(({ id, label, icon: I }) => (
            <li key={id}>
              <button type="button" onClick={() => (sfx("tap"), setTab(id))} aria-current={tab === id ? "page" : undefined}
                className={cn("relative flex min-h-16 w-full flex-col items-center justify-center gap-0.5 text-[12px]", tab === id ? "text-gold" : "text-cream/70")}>
                <I className="size-6" aria-hidden />
                {label}
                {id === "evidence" && unopened > 0 && <span className="absolute right-[22%] top-2 grid size-5 place-items-center rounded-full bg-evidence text-[11px] text-cream" aria-label={`${unopened} unread`}>{unopened}</span>}
                {id === "case" && phase !== "investigation" && tab !== "case" && <span className="absolute right-[26%] top-2 size-2.5 rounded-full bg-gold animate-pulse-ring" aria-label="Needs you" />}
              </button>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
