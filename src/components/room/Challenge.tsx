"use client";
import { Check, Gavel, Lock, MessageCircle, Scissors, X } from "lucide-react";
import { motion } from "motion/react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import type { Seat } from "@/game-engine/types";
import { cn, mmss } from "@/lib/utils";
import { Panel, partnerOf, sfx, useNow, useRoomCtx, WaitingNote } from "./shared";

function Options({ options, value, onChange, disabled }: { options: { id: string; text: string }[]; value: string; onChange: (v: string) => void; disabled?: boolean }) {
  return (
    <div role="radiogroup" className="grid gap-2">
      {options.map((o) => (
        <button key={o.id} type="button" role="radio" aria-checked={value === o.id} disabled={disabled} onClick={() => (sfx("tap"), onChange(o.id))}
          className={cn("min-h-12 rounded-2xl border px-4 py-3 text-left text-[16px] transition-colors", value === o.id ? "border-gold bg-gold/20 text-cream" : "border-cream/15 bg-navy/40 text-cream/90 hover:border-gold/50")}>
          {o.text}
        </button>
      ))}
    </div>
  );
}

/** Two private answers that merge into one reveal. */
function TwoChoices({ picks, label }: { picks: Partial<Record<Seat, string>>; label: (id: string) => string }) {
  const { v } = useRoomCtx();
  return (
    <div className="grid grid-cols-2 gap-3">
      {(["p1", "p2"] as const).filter((s) => picks[s]).map((s, i) => (
        <motion.div key={s} initial={{ x: i ? 40 : -40, opacity: 0, rotate: i ? 4 : -4 }} animate={{ x: 0, opacity: 1, rotate: 0 }} transition={{ type: "spring", bounce: 0.35 }} className="paper rounded-2xl p-4 text-center text-navy">
          <p className="text-[13px] font-semibold text-burgundy">{s === v.me ? "You" : v.st.names[s]}</p>
          <p className="mt-1 font-serif text-xl font-semibold">{label(picks[s]!)}</p>
        </motion.div>
      ))}
    </div>
  );
}

export function Challenge() {
  const { v, c, act, offset, busy } = useRoomCtx();
  const me = v.me, other = partnerOf(me);
  const [pick, setPick] = useState("");
  const now = useNow(offset, 500);
  // May still render for a moment during the exit animation after the challenge closes.
  if (!c.challenge || !v.st.ch) return null;
  const ch = c.challenge;
  const s = v.st.ch;
  const submitted = !!s.submitted[me];
  const suspectName = (id: string) => c.suspects.find((x) => x.id === id)?.name ?? id;
  const optText = (id: string) => ("options" in ch ? ch.options.find((o) => o.id === id)?.text : undefined) ?? suspectName(id);

  const done = s.done && (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="grid gap-4">
      {s.picks && Object.keys(s.picks).length > 0 && <TwoChoices picks={s.picks} label={optText} />}
      {"answer" in ch && ch.answer && (
        <div className={cn("rounded-2xl p-4", s.solved ? "bg-gold/15 text-gold-soft" : "bg-evidence/20 text-cream")}>
          <p className="flex items-center gap-2 font-semibold">{s.solved ? <Check aria-hidden /> : <X aria-hidden />}{s.solved ? "Deduction confirmed" : `Not quite — the answer was: ${optText(ch.answer)}`}</p>
          {"explanation" in ch && ch.explanation && <p className="mt-1 text-cream/90">{ch.explanation}</p>}
        </div>
      )}
      {ch.type === "secret-pick" && s.picks && (
        <p className="text-cream/85">{s.picks.p1 === s.picks.p2 ? "Great minds. You suspect the same person — but can you prove it?" : "Different suspects! Take turns explaining why."}</p>
      )}
      {ch.type === "split-puzzle" && <p className="text-gold-soft">A new shared clue is in your evidence file.</p>}
      <Button onClick={() => act({ type: "ready", on: !v.st.ready[me] })} variant={v.st.ready[me] ? "secondary" : "primary"}>
        {v.st.ready[me] ? "Ready ✓" : "Continue"}
      </Button>
      {v.st.ready[me] && !v.st.ready[other] && <WaitingNote>Waiting for your partner</WaitingNote>}
    </motion.div>
  );

  let body: React.ReactNode = null;
  if (ch.type === "secret-pick") {
    body = (
      <>
        <p className="text-cream/90">{ch.prompt} Your choice stays sealed until you've both chosen.</p>
        <Options options={c.suspects.map((x) => ({ id: x.id, text: `${x.name} — ${x.occupation}` }))} value={pick} onChange={setPick} disabled={submitted} />
      </>
    );
  } else if (ch.type === "split-puzzle") {
    body = (
      <>
        <p className="text-cream/90">{ch.prompt}</p>
        <div className="paper relative rounded-xl p-5 font-serif text-[20px] leading-relaxed text-navy [clip-path:polygon(0_0,100%_0,100%_92%,94%_100%,86%_93%,76%_100%,66%_94%,55%_100%,44%_93%,33%_100%,22%_94%,11%_100%,0_93%)]">
          <p className="mb-1 flex items-center gap-1.5 font-sans text-[13px] font-semibold text-burgundy"><Scissors className="size-4" aria-hidden /> Your half — read it aloud</p>
          {ch.myText}
        </div>
        {s.mismatch && s.picks && (
          <div className="grid gap-2" role="status">
            <p className="text-rose">You chose differently. Talk it through, then answer again.</p>
            <TwoChoices picks={s.picks} label={optText} />
          </div>
        )}
        <p className="serif text-2xl text-gold-soft">{ch.question}</p>
        <Options options={ch.options} value={pick} onChange={setPick} disabled={submitted} />
      </>
    );
  } else if (ch.type === "explain") {
    body = ch.explainer === me ? (
      <>
        <p className="text-cream/90">Explain this clue to your partner in your own words — don't read it out word for word.</p>
        <p className="paper rounded-xl p-4 font-serif text-2xl text-navy">{ch.evidenceTitle}</p>
        <p className="text-[15px] text-slate">Find it in your Evidence tab. Your partner will choose what they think it means.</p>
      </>
    ) : (
      <>
        <p className="flex items-center gap-2 text-cream/90"><MessageCircle className="size-5 text-gold" aria-hidden /> Your partner will describe one of their private clues. Listen, ask questions, then choose.</p>
        <p className="serif text-2xl text-gold-soft">{ch.question}</p>
        <Options options={ch.options} value={pick} onChange={setPick} disabled={submitted} />
      </>
    );
  } else if (ch.type === "defend") {
    const mine = me === "p1" ? ch.p1Defends : ch.p2Defends;
    const theirs = me === "p1" ? ch.p2Defends : ch.p1Defends;
    const left = ch.seconds * 1000 * 2 - (now - s.startedAt);
    const myTurn = me === "p1" ? left > ch.seconds * 1000 : left <= ch.seconds * 1000 && left > 0;
    body = (
      <>
        <p className="text-cream/90">Each of you argues for one suspect's innocence for {ch.seconds} seconds. The Lead Detective goes first.</p>
        <div className="grid grid-cols-2 gap-3">
          <div className="paper rounded-2xl p-4 text-center text-navy"><p className="text-[13px] font-semibold text-burgundy">You defend</p><p className="font-serif text-xl font-semibold">{suspectName(mine)}</p></div>
          <div className="paper rounded-2xl p-4 text-center text-navy/80"><p className="text-[13px] font-semibold text-burgundy">Partner defends</p><p className="font-serif text-xl font-semibold">{suspectName(theirs)}</p></div>
        </div>
        <p role="timer" className="serif text-center text-5xl text-gold-soft tabular-nums">{left > 0 ? mmss(left > ch.seconds * 1000 ? left - ch.seconds * 1000 : left) : "Time!"}</p>
        <p className="text-center text-rose">{left <= 0 ? "Both cases made. Convinced?" : myTurn ? "Your turn — make the case!" : "Listen to your partner's defence."}</p>
      </>
    );
  }

  const canSubmit = ch.type === "defend" || (ch.type === "explain" && ch.explainer === me) || !!pick;
  return (
    <Panel title={<span className="flex items-center gap-2"><Gavel className="size-6" aria-hidden /> {"title" in ch ? ch.title : ch.type === "secret-pick" ? "Secret suspicion" : ch.type === "defend" ? "For the defence" : "Explain it to me"}</span>} id="ch-h">
      <div className="grid gap-4">
        {s.done ? done : (
          <>
            {body}
            {submitted ? (
              <p role="status" className="flex items-center gap-2 text-gold-soft"><Lock className="size-4" aria-hidden /> Your answer is sealed. {s.submitted[other] ? "" : "Waiting for your partner…"}</p>
            ) : (
              <Button disabled={!canSubmit || busy} onClick={() => (sfx("tap"), act({ type: "pick", value: pick || "done" }))}>
                {ch.type === "defend" ? "I've made my case" : ch.type === "explain" && ch.explainer === me ? "I've explained it" : "Seal my answer"}
              </Button>
            )}
            {!submitted && s.submitted[other] && <p className="text-[15px] text-rose">Your partner has answered.</p>}
          </>
        )}
      </div>
    </Panel>
  );
}
