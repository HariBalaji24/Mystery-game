"use client";
import { ChevronDown, Pin, Star } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { KindIcon, sfx, useRoomCtx, VisLabel, type CV } from "./shared";

type Ev = CV["evidence"][number];

const reveal = {
  letter: { initial: { scaleY: 0.2, opacity: 0, transformOrigin: "top" }, animate: { scaleY: 1, opacity: 1 } },
  photo: { initial: { opacity: 0, filter: "sepia(1) brightness(1.7) blur(3px)" }, animate: { opacity: 1, filter: "sepia(0) brightness(1) blur(0px)" } },
  default: { initial: { rotateX: -70, opacity: 0, transformOrigin: "top" }, animate: { rotateX: 0, opacity: 1 } },
};

export function EvidenceCard({ e, compact }: { e: Ev; compact?: boolean }) {
  const { v, act } = useRoomCtx();
  const [open, setOpen] = useState(false);
  const seen = v.mine.opened.includes(e.id);
  const important = v.mine.important.includes(e.id);
  const anim = e.kind === "letter" || e.kind === "ticket" ? reveal.letter : e.kind === "photo" ? reveal.photo : reveal.default;
  const toggle = () => {
    if (!open && !seen && !compact) act({ type: "open", id: e.id });
    if (!open) sfx("soft");
    setOpen(!open);
  };
  return (
    <article
      aria-labelledby={`${e.id}-t`}
      className={cn(
        "paper relative overflow-hidden rounded-2xl",
        e.kind === "photo" && "border-[10px] border-b-[28px] border-[#fbf6ea]",
        e.kind === "receipt" && "border-b-4 border-dashed border-b-navy/25",
        important && "ring-2 ring-gold",
      )}
    >
      <button type="button" onClick={toggle} aria-expanded={open} aria-controls={`${e.id}-d`} className="block w-full p-4 text-left">
        <div className="flex items-start gap-3">
          <span className={cn("grid size-11 shrink-0 place-items-center rounded-full", e.visibility === "shared" ? "bg-navy/10 text-navy" : e.visibility === "discussion" ? "bg-gold/30 text-navy" : "bg-burgundy text-gold-soft")}>
            <KindIcon kind={e.kind} className="size-5" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-[13px] font-semibold tracking-wide text-burgundy/80">
              EVIDENCE {e.id.slice(1).padStart(2, "0")} · {e.location}
              {!seen && !compact && <span className="ml-2 rounded-full bg-evidence px-1.5 text-[11px] text-cream">NEW</span>}
            </p>
            <h3 id={`${e.id}-t`} className="mt-0.5 text-2xl text-navy">{e.title}</h3>
            <p className="mt-1 text-[15px] leading-snug text-navy/80">{e.summary}</p>
          </div>
          <ChevronDown className={cn("mt-2 size-5 shrink-0 text-navy/60 transition-transform", open && "rotate-180")} aria-hidden />
        </div>
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div id={`${e.id}-d`} initial={anim.initial} animate={anim.animate} exit={{ opacity: 0, height: 0 }} transition={{ duration: 0.35, ease: [0.2, 0.7, 0.2, 1] }} style={{ perspective: 600 }}>
            <div className="border-t border-navy/15 px-4 pb-4 pt-3">
              <p className={cn("text-[16px] leading-relaxed text-navy", (e.kind === "letter" || e.kind === "transcript") && "font-serif text-[19px] italic")}>{e.detail}</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      {!compact && (
        <div className="flex flex-wrap items-center gap-2 border-t border-navy/10 px-4 py-2">
          <VisLabel vis={e.visibility} />
          <span className="flex-1" />
          <Button size="sm" variant="ghost" className="text-navy hover:bg-navy/10 hover:text-navy" aria-pressed={important}
            onClick={() => (sfx("tap"), act({ type: "important", id: e.id, on: !important }))}>
            <Star className={cn(important && "fill-gold text-gold")} /> {important ? "Important" : "Mark important"}
          </Button>
          <Button size="sm" variant="ghost" className="text-navy hover:bg-navy/10 hover:text-navy"
            onClick={() => (act({ type: "note", kind: "pin", text: "Worth discussing.", refs: [e.id] }), toast.success("Pinned to the shared notebook"))}>
            <Pin /> Add to notebook
          </Button>
        </div>
      )}
    </article>
  );
}

export function EvidenceList() {
  const { c, v } = useRoomCtx();
  const [filter, setFilter] = useState<"all" | "mine" | "important">("all");
  const list = c.evidence.filter((e) => filter === "all" || (filter === "mine" ? e.visibility === v.me : v.mine.important.includes(e.id)));
  const rounds = [3, 2, 1].filter((r) => list.some((e) => e.round === r));
  return (
    <div className="grid gap-4">
      <div role="group" aria-label="Filter evidence" className="flex gap-1">
        {(["all", "mine", "important"] as const).map((f) => (
          <button key={f} type="button" aria-pressed={filter === f} onClick={() => setFilter(f)}
            className={cn("min-h-11 rounded-full px-4 text-[15px]", filter === f ? "bg-gold text-navy" : "text-cream/80 hover:bg-cream/10")}>
            {f === "all" ? "All" : f === "mine" ? "Private to me" : "Important"}
          </button>
        ))}
      </div>
      {list.length === 0 && <p className="glass p-5 text-cream/80">Nothing here yet. Mark clues as important to collect them.</p>}
      {rounds.map((r) => (
        <section key={r} aria-label={`Round ${r} evidence`} className="grid gap-4">
          <h2 className="text-xl text-rose">{r === v.st.round ? `New in round ${["I", "II", "III"][r - 1]}` : `Round ${["I", "II", "III"][r - 1]}`}</h2>
          {list.filter((e) => e.round === r).map((e) => <EvidenceCard key={e.id} e={e} />)}
        </section>
      ))}
    </div>
  );
}
