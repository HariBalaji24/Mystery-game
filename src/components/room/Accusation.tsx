"use client";
import { Check, Lock, Scale, X } from "lucide-react";
import { motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import type { Theory } from "@/game-engine/types";
import { cn, mmss } from "@/lib/utils";
import { Avatar, Panel, partnerOf, sfx, useNow, useRoomCtx, WaitingNote } from "./shared";

const FIELDS = [
  { key: "culprit", label: "Culprit" },
  { key: "motive", label: "Motive" },
  { key: "method", label: "Method" },
  { key: "evidence", label: "Decisive evidence" },
] as const;

function useLabels() {
  const { c } = useRoomCtx();
  const a = c.accusation!;
  return (k: keyof Theory, id: string) =>
    (k === "culprit" ? c.suspects.find((s) => s.id === id)?.name : k === "motive" ? a.motives.find((o) => o.id === id)?.text : k === "method" ? a.methods.find((o) => o.id === id)?.text : a.evidence.find((o) => o.id === id)?.title) ?? "—";
}

function Builder({ onDone }: { onDone?: () => void }) {
  const { v, c, act, busy } = useRoomCtx();
  const a = c.accusation!;
  const [t, setT] = useState<Partial<Theory>>(v.mine.theory ?? {});
  const groups: { key: keyof Theory; label: string; opts: { id: string; text: string }[] }[] = [
    { key: "culprit", label: "Who did it?", opts: c.suspects.map((s) => ({ id: s.id, text: s.name })) },
    { key: "motive", label: "Why?", opts: a.motives },
    { key: "method", label: "How?", opts: a.methods },
    { key: "evidence", label: "Which clue proves it?", opts: a.evidence.map((e) => ({ id: e.id, text: e.title })) },
  ];
  const complete = groups.every((g) => t[g.key]);
  return (
    <form
      className="grid gap-5"
      onSubmit={(e) => {
        e.preventDefault();
        if (!complete) return;
        sfx("tap");
        act({ type: "theory", theory: t as Theory });
        onDone?.();
      }}
    >
      {groups.map((g, gi) => (
        <fieldset key={g.key}>
          <legend className="serif mb-2 text-2xl text-gold-soft">{gi + 1}. {g.label}</legend>
          <div role="radiogroup" className={cn("grid gap-2", g.key === "culprit" && "grid-cols-2")}>
            {g.opts.map((o) => (
              <button key={o.id} type="button" role="radio" aria-checked={t[g.key] === o.id} onClick={() => (sfx("tap"), setT({ ...t, [g.key]: o.id }))}
                className={cn(
                  "min-h-12 rounded-2xl border px-4 py-3 text-left text-[16px]",
                  t[g.key] === o.id ? "border-gold bg-gold/20 text-cream animate-glow-border" : "border-cream/15 bg-navy/40 text-cream/90",
                  g.key === "culprit" && "flex items-center gap-2",
                )}>
                {g.key === "culprit" && <Avatar name={o.text} seat="p1" />}
                <span>{o.text}</span>
              </button>
            ))}
          </div>
        </fieldset>
      ))}
      <Button type="submit" size="lg" disabled={!complete || busy}><Lock /> Seal my theory</Button>
      <p className="text-center text-[14px] text-slate">Your theory stays private until you've both sealed yours.</p>
    </form>
  );
}

function HoldButton() {
  const { v, act, setStatus, partner } = useRoomCtx();
  const [p, setP] = useState(0);
  const raf = useRef(0);
  const start = useRef(0);
  const me = v.me;
  const sent = !!v.st.acc.holds[me];
  const stop = () => {
    cancelAnimationFrame(raf.current);
    setP(0);
    setStatus("Building a theory", false);
  };
  const begin = () => {
    start.current = performance.now();
    setStatus("Holding to confirm", true);
    navigator.vibrate?.(10);
    const tick = () => {
      const x = Math.min(1, (performance.now() - start.current) / 2000);
      setP(x);
      if (x >= 1) {
        sfx("success");
        act({ type: "hold" });
        stop();
      } else raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
  };
  useEffect(() => () => cancelAnimationFrame(raf.current), []);
  return (
    <div className="grid justify-items-center gap-3">
      <button
        type="button"
        onPointerDown={begin}
        onPointerUp={stop}
        onPointerLeave={() => p > 0 && p < 1 && stop()}
        onKeyDown={(e) => (e.key === " " || e.key === "Enter") && !e.repeat && begin()}
        onKeyUp={stop}
        onContextMenu={(e) => e.preventDefault()}
        aria-label="Hold for two seconds to submit your joint accusation"
        className="seal relative size-40 touch-none select-none font-serif text-2xl font-semibold"
        style={{ background: `conic-gradient(#c8a96b ${p * 360}deg, transparent 0), radial-gradient(circle at 35% 30%, #c2585c, #7c2230 60%, #4a1320)` }}
      >
        <span className="grid size-32 place-items-center rounded-full bg-[radial-gradient(circle_at_35%_30%,#c2585c,#7c2230_60%,#4a1320)]">{p > 0 ? "Holding…" : "Hold to accuse"}</span>
      </button>
      <p role="status" className="text-center text-[15px] text-cream/85">
        {partner?.holding ? <span className="text-gold-soft">Your partner is holding — hold now!</span> : sent ? "Waiting for your partner to hold…" : "Both hold the seal together for two seconds."}
      </p>
    </div>
  );
}

export function Accusation() {
  const { v, c, act, offset } = useRoomCtx();
  const label = useLabels();
  const now = useNow(offset);
  const acc = v.st.acc;
  const me = v.me, other = partnerOf(me);
  const [revising, setRevising] = useState(false);
  const stageKey = `${acc.stage}:${acc.attempt}:${JSON.stringify(acc.theories ?? null)}`;
  const [seenKey, setSeenKey] = useState(stageKey);
  if (seenKey !== stageKey) {
    setSeenKey(stageKey);
    setRevising(false);
  }

  return (
    <div className="grid gap-4">
      <Panel>
        <h2 className="flex items-center gap-2 text-3xl text-gold-soft"><Scale className="size-7" aria-hidden /> Build your theory</h2>
        <p className="mt-1 text-cream/85">Choose the culprit, motive, method and the clue that proves it. Then compare, agree and accuse — together.</p>
        {c.corrective && (
          <motion.div initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} className="paper mt-4 rounded-xl p-4 text-navy">
            <p className="text-[13px] font-semibold uppercase tracking-wide text-evidence">Not quite — one more clue</p>
            <p className="mt-1 font-serif text-xl">{c.corrective}</p>
          </motion.div>
        )}
      </Panel>

      {acc.stage === "private" && (
        <Panel>
          {acc.submitted[me] && !revising ? (
            <>
              <p className="flex items-center gap-2 text-gold-soft"><Lock className="size-5" aria-hidden /> Your theory is sealed.</p>
              {!acc.submitted[other] && <WaitingNote>Waiting for your partner's theory</WaitingNote>}
              <Button variant="ghost" className="mt-3" onClick={() => setRevising(true)}>Change my answers</Button>
            </>
          ) : <Builder onDone={() => setRevising(false)} />}
        </Panel>
      )}

      {acc.stage !== "private" && acc.theories && (
        <Panel title="Compare theories" id="cmp-h">
          <ul className="grid gap-3">
            {FIELDS.map(({ key, label: l }) => {
              const a = acc.theories![me][key], b = acc.theories![other][key];
              const same = a === b;
              return (
                <motion.li key={key} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className={cn("rounded-2xl border p-3", same ? "border-gold/50 bg-gold/10" : "border-evidence/60 bg-evidence/10")}>
                  <p className="flex items-center gap-1.5 text-[13px] font-semibold uppercase tracking-wide text-slate">
                    {same ? <Check className="size-4 text-gold" aria-hidden /> : <X className="size-4 text-rose" aria-hidden />}{l} — {same ? "you agree" : "you disagree"}
                  </p>
                  {same ? <p className="serif mt-1 text-xl">{label(key, a)}</p> : (
                    <div className="mt-1 grid grid-cols-2 gap-2 text-[15px]">
                      <p><span className="text-slate">You: </span>{label(key, a)}</p>
                      <p><span className="text-slate">{v.st.names[other]}: </span>{label(key, b)}</p>
                    </div>
                  )}
                </motion.li>
              );
            })}
          </ul>
          {acc.stage === "compare" && (
            <div className="mt-4 grid gap-3">
              {acc.discussUntil && acc.discussUntil > now ? (
                <p role="timer" className="text-center text-gold-soft">Discussion time <span className="serif text-3xl tabular-nums">{mmss(acc.discussUntil - now)}</span></p>
              ) : <p className="text-center text-cream/80">Take your time — revise when you agree.</p>}
              {acc.submitted[me] && !revising ? (
                <WaitingNote>Your revised theory is sealed. Waiting for your partner…</WaitingNote>
              ) : revising ? <Builder onDone={() => setRevising(false)} /> : (
                <Button onClick={() => setRevising(true)}>Revise my theory</Button>
              )}
              {acc.submitted[other] && !acc.submitted[me] && <p className="text-center text-[15px] text-rose">Your partner has sealed a revised theory.</p>}
            </div>
          )}
          {acc.stage === "confirm" && (
            <div className="mt-5 grid gap-4">
              <p className="serif text-center text-2xl text-gold-soft">You agree on every point.</p>
              <HoldButton />
              <Button variant="ghost" onClick={() => act({ type: "revise" })}>Change our theory</Button>
            </div>
          )}
        </Panel>
      )}
    </div>
  );
}
