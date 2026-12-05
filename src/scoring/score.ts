import type { Case } from "@/schemas/case";
import type { PrivateSeat, Result, RoomState, Seat, Theory } from "@/game-engine/types";

export const RANKS = [
  { min: 85, name: "Legendary Detective Duo" },
  { min: 65, name: "Perfect Partners" },
  { min: 45, name: "Clever Investigators" },
  { min: 0, name: "Curious Accomplices" },
] as const;

export const HINT_COST = 5;

export function judge(c: Case, t: Theory) {
  const s = c.solution;
  return {
    culprit: t.culprit === s.culprit,
    motive: t.motive === s.motive,
    method: t.method === s.method,
    evidence: t.evidence === s.evidence || s.alsoAccept.includes(t.evidence),
  };
}

/** Shared score: accuracy, time, clues connected, hints and whether private theories matched. */
export function computeResult(c: Case, st: RoomState, priv: Record<Seat, PrivateSeat>, theory: Theory, now: number): Result {
  const correct = judge(c, theory);
  const attempt = st.acc.attempt;
  const acc = (correct.culprit ? 40 : 0) + (correct.motive ? 15 : 0) + (correct.method ? 15 : 0) + (correct.evidence ? 15 : 0);
  const accPoints = Math.round(acc * (attempt === 2 ? 0.7 : 1));
  const durationMs = st.startedAt ? now - st.startedAt - st.timer.paused : 0;
  const mins = durationMs / 60000;
  const par = c.minutes;
  const timePoints = Math.max(0, Math.round(10 * Math.min(1, (2 * par - mins) / par)));
  const deductionPoints = Math.min(10, st.stats.deductions * 3);
  const matchPoints = st.acc.firstMatch ? 5 : 0;
  const hintPoints = -HINT_COST * st.hints.used;
  const score = Math.max(0, Math.min(100, accPoints + timePoints + deductionPoints + matchPoints + hintPoints));
  const suspicious = (s: Seat) => Object.values(priv[s].marks).filter((m) => m === "suspicious").length;
  const a = suspicious("p1"), b = suspicious("p2");
  return {
    correct,
    theory,
    attempt,
    accuracy: Math.round((acc / 85) * 100),
    score,
    rank: RANKS.find((r) => score >= r.min)!.name,
    durationMs,
    hints: st.hints.used,
    found: { p1: priv.p1.opened.length, p2: priv.p2.opened.length, unique: new Set([...priv.p1.opened, ...priv.p2.opened]).size, total: c.evidence.length },
    agreement: st.stats.compares ? Math.round((st.stats.agrees / st.stats.compares) * 100) : 100,
    changes: st.acc.changes,
    fastestMs: st.stats.fastestMs,
    deductions: st.stats.deductions,
    mostSuspicious: a === b ? null : a > b ? "p1" : "p2",
    breakdown: [
      { label: attempt === 2 ? "Accuracy (second attempt)" : "Accuracy", points: accPoints },
      { label: "Pace", points: timePoints },
      { label: "Clues connected", points: deductionPoints },
      { label: "Theories matched first time", points: matchPoints },
      { label: "Hints", points: hintPoints },
    ],
  };
}
