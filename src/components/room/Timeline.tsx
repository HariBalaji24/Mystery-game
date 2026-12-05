"use client";
import { ArrowDown, ArrowUp, CheckCircle2, GripVertical, Plus, X } from "lucide-react";
import { motion, Reorder, useDragControls } from "motion/react";
import { useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { sfx, useRoomCtx, VisLabel, type CV } from "./shared";

type Ev = CV["timeline"][number];
type Item = { key: string; ids: string[]; time: string | null; text: string; kind: Ev["kind"]; merged: boolean; mine: boolean };

const KIND = {
  confirmed: { label: "Confirmed", cls: "border-l-4 border-gold" },
  claim: { label: "Witness claim", cls: "border-l-4 border-dashed border-rose" },
  estimate: { label: "Estimated", cls: "border-l-4 border-dotted border-slate" },
  contradicted: { label: "Contradicted", cls: "border-l-4 border-evidence" },
} as const;

function Entry({ it, index, count, move, remove, onDrop }: { it: Item; index: number; count: number; move: (from: number, to: number) => void; remove: () => void; onDrop: () => void }) {
  const controls = useDragControls();
  return (
    <Reorder.Item value={it.key} dragListener={false} dragControls={controls} onDragEnd={onDrop} layoutId={it.merged ? it.key : undefined}
      initial={it.merged ? { scale: 0.9, opacity: 0 } : false} animate={{ scale: 1, opacity: 1 }}
      className="relative pl-8">
      <span aria-hidden className={cn("absolute left-[9px] top-5 size-3.5 rounded-full ring-4 ring-navy", it.merged ? "bg-gold" : "bg-rose")} />
      <div className={cn("paper flex items-start gap-2 rounded-xl p-3 text-navy", KIND[it.kind].cls, it.merged && "ring-2 ring-gold")}>
        <button type="button" aria-label="Drag to reorder" onPointerDown={(e) => controls.start(e)} className="grid size-11 shrink-0 touch-none place-items-center text-navy/50">
          <GripVertical className="size-5" aria-hidden />
        </button>
        <div className="min-w-0 flex-1">
          <p className="text-[13px] font-semibold text-burgundy">
            {it.time ?? "Time unknown"} · {KIND[it.kind].label}
            {it.merged ? " · Combined" : !it.mine ? " · From your partner" : ""}
          </p>
          <p className="text-[16px] leading-snug">{it.text}</p>
        </div>
        <div className="flex shrink-0 flex-col">
          <Button size="icon" variant="ghost" className="text-navy hover:bg-navy/10" aria-label="Move earlier" disabled={index === 0} onClick={() => move(index, index - 1)}><ArrowUp /></Button>
          <Button size="icon" variant="ghost" className="text-navy hover:bg-navy/10" aria-label="Move later" disabled={index === count - 1} onClick={() => move(index, index + 1)}><ArrowDown /></Button>
        </div>
        {it.mine && !it.merged && (
          <Button size="icon" variant="ghost" className="text-navy/60 hover:bg-navy/10" aria-label="Remove from shared timeline" onClick={remove}><X /></Button>
        )}
      </div>
    </Reorder.Item>
  );
}

export function Timeline() {
  const { v, c, act } = useRoomCtx();
  const byId = useMemo(() => new Map(c.timeline.map((t) => [t.id, t])), [c.timeline]);
  const items: Item[] = useMemo(() => {
    const out: Item[] = [];
    const used = new Set<string>();
    for (const id of v.st.board.order) {
      const t = byId.get(id);
      if (!t || used.has(id)) continue;
      const m = t.pair ? c.merges.find((x) => x.pair === t.pair) : undefined;
      if (m) {
        const ids = c.timeline.filter((x) => x.pair === t.pair).map((x) => x.id);
        ids.forEach((x) => used.add(x));
        out.push({ key: m.pair, ids, time: m.time, text: m.text, kind: m.kind, merged: true, mine: true });
      } else out.push({ key: id, ids: [id], time: t.time, text: t.text, kind: t.kind, merged: false, mine: t.mine });
    }
    return out;
  }, [v.st.board.order, byId, c.merges, c.timeline]);

  const serverKeys = items.map((i) => i.key);
  const [local, setLocal] = useState<string[] | null>(null);
  const keysRef = useRef<string[] | null>(null);
  if (local && local.join() === serverKeys.join()) setLocal(null); // server caught up
  const keys = local ?? serverKeys;
  const setKeys = (k: string[]) => ((keysRef.current = k), setLocal(k));
  const commit = (k: string[]) => act({ type: "boardSet", order: k.flatMap((key) => items.find((i) => i.key === key)!.ids) });
  const move = (from: number, to: number) => {
    const k = [...keys];
    k.splice(to, 0, k.splice(from, 1)[0]);
    setKeys(k);
    commit(k);
  };
  const ordered = keys.map((k) => items.find((i) => i.key === k)).filter(Boolean) as Item[];
  const hand = c.timeline.filter((t) => t.mine && !v.st.board.order.includes(t.id));
  const checked = v.st.board.checked;

  return (
    <div className="grid gap-5">
      <section aria-labelledby="hand-h" className="glass p-5">
        <h2 id="hand-h" className="text-2xl text-gold-soft">Your timeline cards</h2>
        <p className="mt-1 text-[15px] text-cream/75">Add moments to the shared timeline. When you and your partner each hold half of the same moment, they merge.</p>
        {hand.length === 0 && <p className="mt-3 text-[15px] text-slate">All your cards are on the shared timeline.</p>}
        <ul className="mt-3 grid gap-2">
          {hand.map((t) => (
            <li key={t.id} className={cn("paper flex items-center gap-3 rounded-xl p-3 text-navy", KIND[t.kind].cls)}>
              <div className="min-w-0 flex-1">
                <p className="text-[13px] font-semibold text-burgundy">{t.time ?? "Time unknown"} · {KIND[t.kind].label}</p>
                <p className="text-[16px] leading-snug">{t.text}</p>
                {t.visibility !== "shared" && <div className="mt-1"><VisLabel vis={t.visibility} /></div>}
              </div>
              <Button size="sm" variant="secondary" className="shrink-0 text-cream" onClick={() => (sfx("tap"), act({ type: "boardAdd", id: t.id }))}><Plus /> Add</Button>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="board-h">
        <div className="flex items-end justify-between gap-2">
          <h2 id="board-h" className="text-2xl text-gold-soft">Shared timeline</h2>
          <Button size="sm" disabled={ordered.length < 2} onClick={() => act({ type: "boardCheck" })}><CheckCircle2 /> Check order</Button>
        </div>
        {checked !== null && (
          <motion.p role="status" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className={cn("mt-2 text-[15px]", checked ? "text-gold-soft" : "text-rose")}>
            {checked ? "The timeline holds together." : "Something is out of order — compare times and claims."}
          </motion.p>
        )}
        {ordered.length === 0 ? (
          <p className="glass mt-3 p-5 text-cream/75">Empty for now. Add your first card above, or ask your partner what they hold.</p>
        ) : (
          <Reorder.Group axis="y" values={keys} onReorder={setKeys} className="relative mt-3 grid gap-3 before:absolute before:bottom-4 before:left-[15px] before:top-4 before:w-0.5 before:bg-gold/30">
            {ordered.map((it, i) => (
              <Entry key={it.key} it={it} index={i} count={ordered.length} move={move} remove={() => act({ type: "boardRemove", id: it.ids[0] })}
                onDrop={() => keysRef.current && keysRef.current.join() !== serverKeys.join() && commit(keysRef.current)} />
            ))}
          </Reorder.Group>
        )}
      </section>
    </div>
  );
}
