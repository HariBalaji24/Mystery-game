"use client";
import { ChevronDown, Highlighter } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import type { Mark } from "@/game-engine/types";
import { cn } from "@/lib/utils";
import { Avatar, partnerOf, sfx, useRoomCtx, VisLabel, type CV } from "./shared";

const MARKS: { id: Mark; label: string; cls: string }[] = [
  { id: "unclear", label: "Unclear", cls: "bg-slate/30 text-cream" },
  { id: "suspicious", label: "Suspicious", cls: "bg-evidence text-cream" },
  { id: "innocent", label: "Likely innocent", cls: "bg-[#3f5f4f] text-cream" },
];
const markLabel = (m?: Mark) => MARKS.find((x) => x.id === m)?.label ?? "Not marked";

function Interview({ iv }: { iv: CV["interviews"][number] }) {
  const { v, act } = useRoomCtx();
  return (
    <div className="mt-3">
      {iv.visibility !== "shared" && <VisLabel vis={iv.visibility} />}
      <ol className="mt-2 grid gap-2">
        {iv.lines.map((l, i) => {
          const key = `${iv.id}:${i}`;
          const hl = v.mine.highlights.includes(key);
          if (l.who === "q")
            return <li key={i} className="max-w-[85%] text-[15px] italic text-slate">Detective: {l.text}</li>;
          return (
            <li key={i} className="ml-auto max-w-[92%]">
              <button type="button" aria-pressed={hl} onClick={() => (sfx("tap"), act({ type: "highlight", key, on: !hl }))}
                className={cn("relative w-full rounded-2xl rounded-tr-sm px-4 py-3 text-left text-[16px] text-navy transition-colors", hl ? "bg-gold-soft ring-2 ring-gold" : "bg-cream")}>
                {l.time && <span className="mb-1 block text-[12px] font-semibold text-burgundy/80">{l.time}</span>}
                “{l.text}”
                {l.flag && (
                  <span className="absolute -left-1.5 -top-1.5 size-3.5 rounded-full bg-gold shadow-[0_0_10px_rgb(200_169_107)]" title="This statement may deserve attention">
                    <span className="sr-only">This statement may deserve attention.</span>
                  </span>
                )}
                {hl && <span className="sr-only"> (highlighted as suspicious)</span>}
              </button>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

function Dossier({ s }: { s: CV["suspects"][number] }) {
  const { v, c, act } = useRoomCtx();
  const [open, setOpen] = useState(false);
  const ivs = c.interviews.filter((i) => i.suspectId === s.id);
  const mark = v.mine.marks[s.id];
  const pm = v.partnerMarks?.[s.id];
  const highlights = ivs.flatMap((iv) => iv.lines.map((l, i) => ({ key: `${iv.id}:${i}`, text: l.text }))).filter((x) => v.mine.highlights.includes(x.key));
  return (
    <article className="paper overflow-hidden rounded-2xl" aria-labelledby={`${s.id}-n`}>
      <button type="button" className="flex w-full items-center gap-4 p-4 text-left" aria-expanded={open} onClick={() => setOpen(!open)}>
        <span className="grid h-20 w-16 shrink-0 place-items-center rounded-[50%] border-4 border-[#d9c9a3] bg-navy-2" aria-hidden>
          <Avatar name={s.name} seat="p1" />
        </span>
        <span className="min-w-0 flex-1">
          <span id={`${s.id}-n`} className="block font-serif text-2xl font-semibold text-navy">{s.name}</span>
          <span className="block text-[15px] text-navy/75">{s.occupation}</span>
          <span className="mt-1 block text-[13px] font-medium text-burgundy">You: {markLabel(mark)}{pm ? ` · Partner: ${markLabel(pm)}` : ""}{ivs.length ? ` · ${ivs.length} interview${ivs.length > 1 ? "s" : ""}` : ""}</span>
        </span>
        <ChevronDown className={cn("size-5 shrink-0 text-navy/60 transition-transform", open && "rotate-180")} aria-hidden />
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
            <div className="grid gap-3 border-t border-navy/15 p-4 text-navy">
              <dl className="grid gap-2 text-[15px]">
                <div><dt className="font-semibold text-burgundy">Relationship</dt><dd>{s.relation}</dd></div>
                <div><dt className="font-semibold text-burgundy">Background</dt><dd>{s.bio}</dd></div>
                <div><dt className="font-semibold text-burgundy">Stated alibi</dt><dd>{s.alibi}</dd></div>
                <div><dt className="font-semibold text-burgundy">Possible motive</dt><dd>{s.motive}</dd></div>
              </dl>
              <fieldset>
                <legend className="text-[14px] font-semibold text-burgundy">Your private read <span className="font-normal text-navy/60">(shared at Compare Theories)</span></legend>
                <div className="mt-2 grid grid-cols-3 gap-2">
                  {MARKS.map((m) => (
                    <button key={m.id} type="button" aria-pressed={mark === m.id}
                      onClick={() => (sfx("tap"), act({ type: "mark", id: s.id, mark: mark === m.id ? null : m.id }))}
                      className={cn("min-h-11 rounded-xl px-2 text-[14px] font-medium", mark === m.id ? m.cls : "bg-navy/10 text-navy")}>
                      {m.label}
                    </button>
                  ))}
                </div>
              </fieldset>
              {ivs.length > 0 && (
                <section aria-label={`Interviews with ${s.name}`}>
                  <h4 className="text-xl text-burgundy">Interviews</h4>
                  <p className="text-[13px] text-navy/60">Tap a statement to highlight it.</p>
                  {ivs.map((iv) => <Interview key={iv.id} iv={iv} />)}
                </section>
              )}
              {highlights.length > 0 && (
                <section aria-label="Statements you flagged">
                  <h4 className="flex items-center gap-2 text-xl text-burgundy"><Highlighter className="size-5" aria-hidden /> Statements you flagged</h4>
                  <ul className="mt-1 list-disc pl-5 text-[15px]">{highlights.map((h) => <li key={h.key}>{h.text}</li>)}</ul>
                </section>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </article>
  );
}

export function Suspects() {
  const { c, v } = useRoomCtx();
  return (
    <div className="grid gap-4">
      {v.partnerMarks && <p className="glass p-4 text-[15px] text-gold-soft">Compare Theories: {v.st.names[partnerOf(v.me)] ?? "Your partner"}'s private reads are now visible on each dossier.</p>}
      {c.suspects.map((s) => <Dossier key={s.id} s={s} />)}
    </div>
  );
}
