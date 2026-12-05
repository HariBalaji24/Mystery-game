"use client";
import { CircleHelp, Link2, Pin, StickyNote, Trash2 } from "lucide-react";
import { motion } from "motion/react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/input";
import type { Note } from "@/game-engine/types";
import { cn } from "@/lib/utils";
import { Avatar, sfx, useRoomCtx } from "./shared";

const TEMPLATES = ["This contradicts… ", "Possible motive… ", "Ask my partner about… ", "Who could have… "];
const KINDS = [
  { id: "note", label: "Note", icon: StickyNote },
  { id: "question", label: "Open question", icon: CircleHelp },
  { id: "link", label: "Connect clues", icon: Link2 },
] as const;

export function Notebook() {
  const { v, c, act } = useRoomCtx();
  const [text, setText] = useState("");
  const [kind, setKind] = useState<Note["kind"]>("note");
  const [refs, setRefs] = useState<string[]>([]);
  const label = (id: string) =>
    c.evidence.find((e) => e.id === id)?.title ?? c.suspects.find((s) => s.id === id)?.name ?? c.timeline.find((t) => t.id === id)?.text ?? "One of your partner's private clues";
  const options = [...c.suspects.map((s) => ({ id: s.id, label: s.name })), ...c.evidence.map((e) => ({ id: e.id, label: e.title }))];
  const notes = [...v.st.notebook].reverse();
  const toggleRef = (id: string) => setRefs((r) => (r.includes(id) ? r.filter((x) => x !== id) : r.length < 4 ? [...r, id] : r));

  return (
    <div className="grid gap-5">
      <form
        className="glass grid gap-3 p-5"
        onSubmit={(e) => {
          e.preventDefault();
          if (!text.trim()) return;
          act({ type: "note", text: text.trim(), kind: kind === "link" && refs.length < 2 ? "note" : kind, refs });
          sfx("soft");
          setText("");
          setRefs([]);
        }}
      >
        <h2 className="text-2xl text-gold-soft">Shared notebook</h2>
        <div role="group" aria-label="Note type" className="flex flex-wrap gap-1">
          {KINDS.map(({ id, label: l, icon: I }) => (
            <button key={id} type="button" aria-pressed={kind === id} onClick={() => setKind(id)}
              className={cn("flex min-h-11 items-center gap-1.5 rounded-full px-3 text-[14px]", kind === id ? "bg-gold text-navy" : "text-cream/80 hover:bg-cream/10")}>
              <I className="size-4" aria-hidden /> {l}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          {TEMPLATES.map((t) => (
            <button key={t} type="button" onClick={() => setText(t)} className="min-h-11 rounded-full border border-gold/30 px-3 text-[14px] text-cream/85 hover:border-gold">
              {t.trim()}
            </button>
          ))}
        </div>
        <label htmlFor="note-t" className="sr-only">Note</label>
        <Textarea id="note-t" value={text} onChange={(e) => setText(e.target.value)} maxLength={280} placeholder="Write what you're thinking…" />
        <details>
          <summary className="min-h-11 cursor-pointer content-center text-[15px] text-gold-soft">
            Mention suspects or clues{refs.length ? ` (${refs.length})` : ""}{kind === "link" ? " — pick two to connect" : ""}
          </summary>
          <div className="mt-2 flex flex-wrap gap-2">
            {options.map((o) => (
              <button key={o.id} type="button" aria-pressed={refs.includes(o.id)} onClick={() => toggleRef(o.id)}
                className={cn("min-h-11 rounded-full px-3 text-[14px]", refs.includes(o.id) ? "bg-rose text-navy" : "bg-cream/10 text-cream/85")}>
                {o.label}
              </button>
            ))}
          </div>
        </details>
        <Button type="submit" disabled={!text.trim()}>Add to notebook</Button>
      </form>

      <section aria-label="Notes" className="paper lined overflow-hidden rounded-2xl px-5 py-4">
        {notes.length === 0 && <p className="py-6 text-center font-serif text-xl italic text-navy/70">Blank pages. Your first deduction goes here.</p>}
        <ul className="grid gap-4">
          {notes.map((n) => {
            const K = n.kind === "pin" ? Pin : KINDS.find((k) => k.id === n.kind)?.icon ?? StickyNote;
            return (
              <motion.li key={n.id} initial={{ clipPath: "inset(0 100% 0 0)" }} animate={{ clipPath: "inset(0 0% 0 0)" }} transition={{ duration: 0.6 }} className="text-navy">
                <div className="flex items-center gap-2 text-[13px] text-navy/70">
                  <Avatar name={v.st.names[n.by]} seat={n.by} />
                  <span className="font-semibold text-burgundy">{n.by === v.me ? "You" : v.st.names[n.by]}</span>
                  <span>{new Date(n.at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span>
                  <K className="size-4" aria-label={n.kind} />
                </div>
                <p className={cn("mt-1 font-serif text-[20px] leading-[32px]", n.resolved && "line-through opacity-60")}>{n.text}</p>
                {n.refs.length > 0 && (
                  <p className="mt-1 flex flex-wrap gap-1.5">
                    {n.refs.map((r, i) => (
                      <span key={r} className="label-chip bg-navy/10 text-navy">{n.kind === "link" && i > 0 ? "↔ " : ""}{label(r)}</span>
                    ))}
                  </p>
                )}
                <div className="mt-1 flex gap-1">
                  {n.kind === "question" && (
                    <Button size="sm" variant="ghost" className="text-navy hover:bg-navy/10" onClick={() => act({ type: "noteResolve", id: n.id })}>
                      {n.resolved ? "Resolved ✓" : "Mark resolved"}
                    </Button>
                  )}
                  {n.by === v.me && (
                    <Button size="sm" variant="ghost" className="text-navy/70 hover:bg-navy/10" onClick={() => act({ type: "noteDelete", id: n.id })} aria-label="Delete note">
                      <Trash2 />
                    </Button>
                  )}
                </div>
              </motion.li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
