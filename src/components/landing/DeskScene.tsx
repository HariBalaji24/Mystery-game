"use client";
import { motion, useMotionValue, useReducedMotion, useSpring, useTransform, type MotionValue } from "motion/react";
import { useEffect } from "react";

function Layer({ x, y, depth, className, children, rotate }: { x: MotionValue<number>; y: MotionValue<number>; depth: number; className: string; children?: React.ReactNode; rotate: number }) {
  const tx = useTransform(x, (v) => v * depth);
  const ty = useTransform(y, (v) => v * depth);
  return <motion.div style={{ x: tx, y: ty, rotate }} className={`absolute ${className}`}>{children}</motion.div>;
}

/** Layered CSS desk: two case files, a photograph, a key, a handwritten note and a lamp. */
export function DeskScene() {
  const reduce = useReducedMotion();
  const mx = useMotionValue(0), my = useMotionValue(0);
  const x = useSpring(mx, { stiffness: 60, damping: 18 }), y = useSpring(my, { stiffness: 60, damping: 18 });
  useEffect(() => {
    if (reduce) return;
    const move = (e: PointerEvent) => (mx.set((e.clientX / innerWidth - 0.5) * 24), my.set((e.clientY / innerHeight - 0.5) * 18));
    const scroll = () => my.set(Math.min(scrollY, 400) * -0.04);
    addEventListener("pointermove", move);
    addEventListener("scroll", scroll, { passive: true });
    return () => (removeEventListener("pointermove", move), removeEventListener("scroll", scroll));
  }, [reduce, mx, my]);

  return (
    <div role="img" aria-label="A detective's desk at night: two case files, a photograph, a brass key and a handwritten note under a warm lamp"
      className="relative mx-auto aspect-[5/4] w-full max-w-[560px] overflow-hidden rounded-[28px] border border-gold/20 bg-[radial-gradient(120%_90%_at_70%_10%,#3a1a28,#160d1c_55%,#0b1020)] shadow-[0_40px_80px_-40px_#000]">
      <div aria-hidden className="animate-lamp absolute -right-16 -top-24 size-[380px] rounded-full bg-[radial-gradient(closest-side,rgb(240_200_130/.45),rgb(200_169_107/.12)_55%,transparent)]" />
      <div aria-hidden className="fingerprint absolute bottom-6 left-6 size-32 opacity-70" />
      <Layer x={x} y={y} depth={0.4} rotate={-9} className="left-[6%] top-[16%] h-[58%] w-[52%]">
        <div className="absolute -top-4 left-4 h-5 w-24 rounded-t-lg bg-[#b89a62]" />
        <div className="h-full w-full rounded-xl rounded-tl-none bg-[linear-gradient(160deg,#cdb07a,#a88a52)] p-4 shadow-[0_20px_30px_-15px_#000]">
          <p className="font-serif text-[clamp(12px,2.6vw,16px)] font-semibold uppercase tracking-widest text-[#4a3412]">Case file</p>
          <p className="font-serif text-[clamp(16px,3.6vw,24px)] font-semibold leading-tight text-[#2a1c08]">The Midnight Express</p>
          <span className="seal absolute bottom-4 right-4 size-12 text-[10px] font-bold">SEALED</span>
        </div>
      </Layer>
      <Layer x={x} y={y} depth={0.7} rotate={7} className="right-[8%] top-[30%] h-[52%] w-[46%]">
        <div className="absolute -top-4 right-6 h-5 w-20 rounded-t-lg bg-[#7a3a48]" />
        <div className="h-full w-full rounded-xl rounded-tr-none bg-[linear-gradient(160deg,#6a2a3a,#421827)] p-4 shadow-[0_20px_30px_-15px_#000]">
          <p className="font-serif text-[clamp(12px,2.6vw,16px)] font-semibold uppercase tracking-widest text-rose">Forensics</p>
          <div className="mt-2 grid gap-1.5" aria-hidden>{[80, 65, 72, 50].map((w) => <span key={w} className="h-1.5 rounded bg-cream/25" style={{ width: `${w}%` }} />)}</div>
        </div>
      </Layer>
      <Layer x={x} y={y} depth={1.1} rotate={12} className="left-[40%] top-[8%] w-[28%]">
        <div className="bg-[#fbf6ea] p-2 pb-6 shadow-[0_18px_25px_-12px_#000]">
          <div className="animate-develop aspect-square bg-[linear-gradient(180deg,#2b3550_0%,#1b2238_55%,#0f1424_56%,#131a2c)]">
            <div className="relative h-full w-full overflow-hidden">
              <span className="absolute bottom-[44%] left-[18%] h-[22%] w-[64%] rounded-t-md bg-[#0d1220]" />
              {[24, 40, 56, 72].map((l) => <span key={l} className="absolute bottom-[50%] h-[8%] w-[8%] bg-gold/70" style={{ left: `${l}%` }} />)}
            </div>
          </div>
        </div>
      </Layer>
      <Layer x={x} y={y} depth={1.4} rotate={-5} className="bottom-[8%] left-[14%] w-[44%]">
        <div className="paper rounded-sm px-4 py-3">
          <p className="font-serif text-[clamp(14px,3.2vw,20px)] italic leading-snug text-navy">“Meet me after the last toast. Trust the timeline, not the alibi.”</p>
        </div>
      </Layer>
      <Layer x={x} y={y} depth={1.8} rotate={-28} className="bottom-[14%] right-[12%] w-[26%]">
        <svg viewBox="0 0 120 40" aria-hidden className="w-full drop-shadow-[0_8px_8px_rgba(0,0,0,.6)]">
          <defs><linearGradient id="brass" x1="0" x2="1"><stop offset="0" stopColor="#f1dfb0" /><stop offset=".5" stopColor="#c8a96b" /><stop offset="1" stopColor="#8a6d36" /></linearGradient></defs>
          <circle cx="18" cy="20" r="14" fill="none" stroke="url(#brass)" strokeWidth="7" />
          <rect x="30" y="16" width="76" height="8" rx="3" fill="url(#brass)" />
          <rect x="88" y="22" width="8" height="12" fill="url(#brass)" /><rect x="100" y="22" width="6" height="9" fill="url(#brass)" />
        </svg>
      </Layer>
    </div>
  );
}
