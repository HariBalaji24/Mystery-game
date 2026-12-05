"use client";
import { Check, ChevronLeft, ChevronRight, RotateCcw, Share2, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/dialog";
import { cn, mmss, ROLE } from "@/lib/utils";
import { EvidenceCard } from "./Evidence";
import { TopBar } from "./Lobby";
import { Avatar, partnerOf, sfx, useRoomCtx, WaitingNote } from "./shared";

async function shareCard(title: string, rank: string, score: number, minutes: string, agreement: number) {
  const W = 1080, H = 1350;
  const cv = Object.assign(document.createElement("canvas"), { width: W, height: H });
  const g = cv.getContext("2d")!;
  const bg = g.createRadialGradient(W * 0.7, 0, 50, W / 2, H / 2, H);
  bg.addColorStop(0, "#421827");
  bg.addColorStop(1, "#0b1020");
  g.fillStyle = bg;
  g.fillRect(0, 0, W, H);
  g.strokeStyle = "#c8a96b";
  g.lineWidth = 4;
  g.strokeRect(50, 50, W - 100, H - 100);
  g.textAlign = "center";
  g.fillStyle = "#e2cd9c";
  g.font = "600 64px 'Cormorant Garamond', Georgia, serif";
  g.fillText("Two of a Kind", W / 2, 200);
  g.fillStyle = "#f3e9d2";
  g.font = "500 44px 'Cormorant Garamond', Georgia, serif";
  g.fillText("We solved", W / 2, 360);
  g.font = "600 58px 'Cormorant Garamond', Georgia, serif";
  const words = title.split(" ");
  let line = "", y = 450;
  for (const w of words) {
    if (g.measureText(line + w).width > W - 220) (g.fillText(line.trim(), W / 2, y), (line = ""), (y += 70));
    line += w + " ";
  }
  g.fillText(line.trim(), W / 2, y);
  g.fillStyle = "#c8a96b";
  g.beginPath();
  g.arc(W / 2, 800, 150, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = "#3a2a10";
  g.font = "700 120px 'Cormorant Garamond', Georgia, serif";
  g.fillText(String(score), W / 2, 840);
  g.fillStyle = "#e2cd9c";
  g.font = "600 56px 'Cormorant Garamond', Georgia, serif";
  g.fillText(rank, W / 2, 1050);
  g.fillStyle = "#f3e9d2";
  g.font = "400 36px Inter, system-ui, sans-serif";
  g.fillText(`${minutes} · ${agreement}% in agreement`, W / 2, 1130);
  g.fillStyle = "#8991a3";
  g.font = "400 30px Inter, system-ui, sans-serif";
  g.fillText("No spoilers. Can you two do better?", W / 2, 1220);
  const blob: Blob = await new Promise((r) => cv.toBlob((b) => r(b!), "image/png"));
  const file = new File([blob], "two-of-a-kind-result.png", { type: "image/png" });
  if (navigator.canShare?.({ files: [file] })) return navigator.share({ files: [file], text: `We became the ${rank} in “${title}”.` }).catch(() => {});
  const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(blob), download: file.name });
  a.click();
  toast.success("Result card saved");
}

function Confetti() {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-30 overflow-hidden">
      {Array.from({ length: 22 }, (_, i) => (
        <motion.span key={i} className={cn("absolute top-[-5%] block size-2.5 rounded-full", i % 3 ? "bg-gold" : "bg-rose")} style={{ left: `${(i * 37) % 100}%` }}
          initial={{ y: 0, opacity: 1 }} animate={{ y: "110vh", opacity: [1, 1, 0], rotate: 360 }} transition={{ duration: 3 + (i % 5) * 0.4, delay: (i % 7) * 0.15, ease: "easeIn" }} />
      ))}
    </div>
  );
}

export function Reveal() {
  const { v, c, act } = useRoomCtx();
  const sol = c.solution!;
  const r = v.st.result!;
  const me = v.me, other = partnerOf(me);
  const [i, setI] = useState(0);
  const [confirm, setConfirm] = useState<null | "replay" | "lobby">(null);
  const culprit = c.suspects.find((s) => s.id === sol.culprit)!;
  const ev = (id: string) => c.evidence.find((e) => e.id === id)!;
  const theoryLabel = {
    culprit: c.suspects.find((s) => s.id === r.theory.culprit)?.name,
    motive: c.accusation?.motives.find((m) => m.id === r.theory.motive)?.text,
    method: c.accusation?.methods.find((m) => m.id === r.theory.method)?.text,
    evidence: ev(r.theory.evidence)?.title,
  };
  useEffect(() => sfx(i === 7 ? "success" : "reveal"), [i]);

  const steps = [
    { h: "The culprit", body: (
      <div className="grid justify-items-center gap-4 text-center">
        <motion.div initial={{ scale: 0.6, rotate: -8, opacity: 0 }} animate={{ scale: 1, rotate: 0, opacity: 1 }} transition={{ type: "spring", bounce: 0.4 }}><Avatar name={culprit.name} seat="p1" size="lg" /></motion.div>
        <p className="serif text-5xl text-gold-soft">{culprit.name}</p>
        <p className="text-cream/90">{sol.reveal.culprit}</p>
        <p className={cn("label-chip", r.correct.culprit ? "bg-gold/20 text-gold-soft" : "bg-evidence/30 text-cream")}>{r.correct.culprit ? "You named the right person" : `You accused ${theoryLabel.culprit}`}</p>
      </div>) },
    { h: "The motive", body: <p className="serif text-3xl leading-snug">{sol.reveal.motive}</p> },
    { h: "How it happened", body: <p className="text-[18px] leading-relaxed text-cream/95">{sol.reveal.method}</p> },
    { h: "The contradiction", body: <p className="paper rounded-2xl p-5 font-serif text-2xl leading-snug text-navy">{sol.reveal.contradiction}</p> },
    { h: "How the clues fit", body: (
      <ol className="grid gap-4">{sol.reveal.clues.map((cl) => (
        <li key={cl.evidenceId} className="grid gap-2"><EvidenceCard e={ev(cl.evidenceId)} compact /><p className="text-cream/90">{cl.text}</p></li>
      ))}</ol>) },
    { h: "The red herrings", body: (
      <ul className="grid gap-3">{sol.redHerrings.map((h) => (
        <li key={h.target} className="glass p-4"><p className="serif text-xl text-rose">{c.suspects.find((s) => s.id === h.target)?.name ?? ev(h.target)?.title}</p><p className="mt-1 text-cream/90">{h.why}</p></li>
      ))}</ul>) },
    { h: "The night, reconstructed", body: (
      <ol className="relative grid gap-3 pl-6 before:absolute before:inset-y-2 before:left-[7px] before:w-0.5 before:bg-gold/40">
        {sol.fullTimeline.map((t, k) => (
          <motion.li key={t.id} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: k * 0.06 }} className="relative">
            <span aria-hidden className="absolute -left-[22px] top-1.5 size-3 rounded-full bg-gold" />
            <p className="text-[13px] font-semibold text-gold-soft">{t.time}</p><p className="text-cream/90">{t.text}</p>
          </motion.li>
        ))}
      </ol>) },
  ];

  const scorecard = (
    <div className="grid gap-5">
      {r.correct.culprit && <Confetti />}
      <div className="text-center">
        <motion.div initial={{ scale: 1.6, rotate: -14, opacity: 0 }} animate={{ scale: 1, rotate: -6, opacity: 1 }} transition={{ type: "spring", bounce: 0.45 }} className="seal seal-gold mx-auto size-36 font-serif">
          <span className="text-6xl font-bold">{r.score}</span>
        </motion.div>
        <p className="serif mt-4 text-4xl text-gold-soft">{r.rank}</p>
        <p className="text-cream/80">{v.st.names.p1} & {v.st.names.p2}</p>
      </div>
      <ul className="grid gap-2" aria-label="Your accusation">
        {(Object.keys(theoryLabel) as (keyof typeof theoryLabel)[]).map((k) => (
          <li key={k} className="flex items-start gap-2 text-[15px]">
            {r.correct[k] ? <Check className="mt-0.5 size-5 shrink-0 text-gold" aria-label="Correct" /> : <X className="mt-0.5 size-5 shrink-0 text-rose" aria-label="Incorrect" />}
            <span><span className="capitalize text-slate">{k}:</span> {theoryLabel[k]}</span>
          </li>
        ))}
      </ul>
      <dl className="grid grid-cols-2 gap-3">
        {[
          ["Accuracy", `${r.accuracy}%`], ["Time", mmss(r.durationMs)], ["Hints used", String(r.hints)], ["Evidence discovered", `${r.found.unique} of ${r.found.total}`],
          ["Agreement", `${r.agreement}%`], ["Theory changes", String(r.changes)],
          ["Fastest shared deduction", r.fastestMs ? mmss(r.fastestMs) : "—"],
          ["Most suspicious detective", r.mostSuspicious ? `${v.st.names[r.mostSuspicious]} (${ROLE[r.mostSuspicious]})` : "A perfect tie"],
        ].map(([k, val]) => (
          <div key={k} className="glass p-3"><dt className="text-[13px] text-slate">{k}</dt><dd className="serif text-2xl text-cream">{val}</dd></div>
        ))}
      </dl>
      <details className="glass p-4">
        <summary className="min-h-11 cursor-pointer content-center text-gold-soft">How the score adds up</summary>
        <ul className="mt-2 grid gap-1 text-[15px]">{r.breakdown.map((b) => <li key={b.label} className="flex justify-between"><span>{b.label}</span><span className="tabular-nums">{b.points > 0 ? "+" : ""}{b.points}</span></li>)}</ul>
      </details>
      <div className="grid gap-3 sm:grid-cols-3">
        <Button onClick={() => setConfirm("lobby")}>Choose another case</Button>
        <Button variant="secondary" onClick={() => setConfirm("replay")}><RotateCcw /> Replay case</Button>
        <Button variant="secondary" onClick={() => shareCard(c.title, r.rank, r.score, mmss(r.durationMs), r.agreement)}><Share2 /> Share result</Button>
      </div>
      <ConfirmDialog open={!!confirm} onOpenChange={(o) => !o && setConfirm(null)} title={confirm === "replay" ? "Replay this case?" : "Back to the case files?"} confirm="Yes, let's go"
        onConfirm={() => act({ type: "restart", replay: confirm === "replay" })}>
        This takes you both back to the waiting room. Your result is already saved to your shared history.
      </ConfirmDialog>
    </div>
  );

  const last = steps.length;
  return (
    <div className="min-h-dvh pb-10">
      <TopBar conn="connected" />
      <main className="mx-auto max-w-2xl px-4">
        <p className="text-rose">{c.title} · {i < last ? `Revelation ${i + 1} of ${last}` : "Your scorecard"}</p>
        <AnimatePresence mode="wait">
          <motion.section key={i} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.35 }} className="mt-2" aria-live="polite">
            <h1 className="mb-5 text-4xl text-gold-soft">{i < last ? steps[i].h : "Case closed"}</h1>
            {i < last ? steps[i].body : scorecard}
          </motion.section>
        </AnimatePresence>
        {i < last && (
          <div className="mt-8 flex gap-3">
            <Button variant="ghost" disabled={i === 0} onClick={() => setI(i - 1)} aria-label="Previous"><ChevronLeft /></Button>
            <Button className="flex-1" onClick={() => setI(i + 1)}>{i === last - 1 ? "See our scorecard" : "Next revelation"} <ChevronRight /></Button>
            <Button variant="ghost" onClick={() => setI(last)}>Skip</Button>
          </div>
        )}
        {i === last && v.st.ready[other] && <WaitingNote>Your partner is ready for the next case</WaitingNote>}
      </main>
    </div>
  );
}
