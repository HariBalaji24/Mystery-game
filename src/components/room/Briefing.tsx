"use client";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { ROLE } from "@/lib/utils";
import { TopBar } from "./Lobby";
import { Avatar, partnerOf, sfx, useRoomCtx, WaitingNote } from "./shared";

export function Briefing({ conn }: { conn: "connected" | "reconnecting" | "offline" }) {
  const { v, c, act, setStatus } = useRoomCtx();
  const b = c.briefing;
  const me = v.me, other = partnerOf(me);
  const slides = [
    <div key="t" className="text-center">
      <p className="text-rose">{b.time}</p>
      <h1 className="mt-3 text-5xl text-gold-soft">{b.place}</h1>
      <p className="mt-4 text-cream/70">{c.setting}</p>
    </div>,
    ...b.scenes.map((s, i) => (
      <p key={`s${i}`} className="serif text-center text-3xl leading-snug text-cream">{s}</p>
    )),
    <div key="v" className="paper mx-auto max-w-md rounded-2xl p-6 text-center">
      <p className="text-[13px] font-semibold uppercase tracking-wide text-burgundy/80">The victim</p>
      <h2 className="mt-1 text-4xl text-navy">{b.victim.name}</h2>
      <p className="mt-3 text-navy/80">{b.victim.description}</p>
    </div>,
    <div key="i" className="mx-auto max-w-md text-center">
      <p className="text-rose">What happened</p>
      <p className="serif mt-3 text-[28px] leading-snug">{b.incident}</p>
    </div>,
    <div key="sus" className="mx-auto w-full max-w-md">
      <p className="text-center text-rose">The suspects</p>
      <ul className="mt-4 grid gap-3">
        {c.suspects.map((s, i) => (
          <motion.li key={s.id} initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.12 }} className="glass flex items-center gap-3 p-3">
            <Avatar name={s.name} seat={i % 2 ? "p2" : "p1"} />
            <div>
              <p className="serif text-xl text-cream">{s.name}</p>
              <p className="text-[14px] text-slate">{s.occupation}</p>
            </div>
          </motion.li>
        ))}
      </ul>
    </div>,
    <div key="r" className="mx-auto max-w-md text-center">
      <p className="text-rose">Private briefing — for your eyes only</p>
      <h2 className="mt-2 text-4xl text-gold-soft">You are the {ROLE[me]}</h2>
      <p className="mt-4 text-cream/90">{c.myRole}</p>
      <p className="mt-4 text-[15px] text-slate">Some clues will be marked “Visible only to you”. Describe them to your partner in your own words — that's the game.</p>
    </div>,
  ];
  const [i, setI] = useState(0);
  const last = i >= slides.length - 1;
  useEffect(() => setStatus(v.st.ready[me] ? "Ready to investigate" : "Reading the briefing"), [v.st.ready, me, setStatus]);

  return (
    <div className="flex min-h-dvh flex-col">
      <TopBar conn={conn} />
      <main className="relative flex flex-1 flex-col items-center justify-center overflow-hidden px-5 py-8">
        <div aria-hidden className="animate-lamp pointer-events-none absolute left-1/2 top-[-20%] h-[70vh] w-[90vw] -translate-x-1/2 rounded-full bg-[radial-gradient(closest-side,rgb(200_169_107/.18),transparent)]" />
        <AnimatePresence mode="wait">
          <motion.div key={i} initial={{ opacity: 0, y: 14, filter: "blur(4px)" }} animate={{ opacity: 1, y: 0, filter: "blur(0px)" }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.45 }} className="w-full" aria-live="polite">
            {slides[i]}
          </motion.div>
        </AnimatePresence>
      </main>
      <footer className="px-5 pb-[max(20px,env(safe-area-inset-bottom))]">
        <div className="mx-auto flex max-w-md flex-col gap-3">
          <div className="flex justify-center gap-1.5" aria-hidden>
            {slides.map((_, k) => <span key={k} className={`h-1.5 rounded-full transition-all ${k === i ? "w-6 bg-gold" : "w-1.5 bg-slate/50"}`} />)}
          </div>
          {!last ? (
            <div className="flex gap-3">
              <Button variant="ghost" className="flex-1" onClick={() => setI(slides.length - 1)}>Skip</Button>
              <Button className="flex-[2]" onClick={() => (sfx("soft"), setI(i + 1))}>Continue</Button>
            </div>
          ) : (
            <>
              <Button onClick={() => (sfx("tap"), act({ type: "ready", on: !v.st.ready[me] }))} className={v.st.ready[me] ? "animate-pulse-ring" : ""}>
                {v.st.ready[me] ? "Ready ✓ — tap to undo" : "Ready to investigate"}
              </Button>
              <Button variant="ghost" onClick={() => setI(0)}>Replay briefing</Button>
              {v.st.ready[me] && !v.st.ready[other] && <WaitingNote>Waiting for your partner to finish the briefing</WaitingNote>}
            </>
          )}
        </div>
      </footer>
    </div>
  );
}
