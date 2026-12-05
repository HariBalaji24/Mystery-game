import { CaseSchema, type Case, type Seat } from "@/schemas/case";
import { initialState } from "./reducer";
import { buildCaseView } from "./view";

export interface Issue {
  level: "error" | "warning";
  where: string;
  message: string;
}

const words = (s: string) => s.split(/\s+/).filter(Boolean).length;

/** Estimated minutes for a case: reading per player, discussion per clue, challenges and the accusation. */
export function estimateMinutes(c: Case) {
  const text = (seat: Seat) =>
    [
      ...c.evidence.filter((e) => e.visibility === seat || e.visibility !== "p1" && e.visibility !== "p2").map((e) => `${e.title} ${e.summary} ${e.detail}`),
      ...c.interviews.filter((i) => i.visibility === seat || i.visibility === "shared").flatMap((i) => i.lines.map((l) => l.text)),
      ...c.suspects.map((s) => `${s.bio} ${s.alibi} ${s.motive}`),
      ...c.briefing.scenes,
      c.briefing.incident,
    ].join(" ");
  const reading = Math.max(words(text("p1")), words(text("p2"))) / 180;
  const talk = c.evidence.length * 0.45 + c.challenges.length * 1.2 + 2.5;
  return Math.round(reading + talk);
}

/** Parses then checks the logic a schema cannot: fairness, privacy, spoilers and pacing. */
export function validateCase(input: unknown): { ok: boolean; issues: Issue[]; data?: Case } {
  const parsed = CaseSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      issues: parsed.error.issues.map((i) => ({ level: "error" as const, where: i.path.join(".") || "case", message: i.message })),
    };
  }
  const c = parsed.data;
  const issues: Issue[] = [];
  const err = (where: string, message: string) => issues.push({ level: "error", where, message });
  const warn = (where: string, message: string) => issues.push({ level: "warning", where, message });
  const culprit = c.suspects.find((s) => s.id === c.solution.culprit)!;

  for (const seat of ["p1", "p2"] as const) {
    const priv = c.evidence.filter((e) => e.visibility === seat);
    if (priv.length < 2) err("evidence", `${seat === "p1" ? "Lead Detective" : "Forensic Partner"} needs at least two private clues`);
    if (!priv.some((e) => e.essential)) err("evidence", `${seat === "p1" ? "Lead Detective" : "Forensic Partner"} must hold at least one essential clue, or one player can solve alone`);
  }
  if (!c.evidence.some((e) => e.visibility === "shared")) err("evidence", "Add at least one shared clue");
  for (const r of [1, 2, 3]) {
    if (!c.evidence.some((e) => e.round === r) && !c.interviews.some((i) => i.round === r)) err(`round ${r}`, "Round has no new evidence or interviews");
  }

  // Motive, method, opportunity
  if (!c.contradictions.some((ct) => c.interviews.find((i) => i.id === ct.interviewId)?.suspectId === culprit.id))
    err("contradictions", "No contradiction exposes the culprit's own statement (opportunity is unproven)");
  if (!c.interviews.some((i) => i.suspectId === culprit.id)) err("interviews", "The culprit is never interviewed");

  // Every reveal step rests on evidence the players could actually see
  const unlockable = new Set(c.challenges.flatMap((ch) => (ch.type === "split-puzzle" ? ch.unlocks : [])));
  const reachable = (id: string) => {
    const e = c.evidence.find((x) => x.id === id);
    return !!e && (e.visibility !== "discussion" || unlockable.has(id));
  };
  c.reveal.clues.forEach((cl) => !reachable(cl.evidenceId) && err("reveal.clues", `${cl.evidenceId} is never visible to the players`));
  if (!reachable(c.solution.evidence)) err("solution.evidence", "Decisive evidence is never visible before the accusation");
  c.evidence.filter((e) => e.visibility === "discussion" && !unlockable.has(e.id)).forEach((e) => err(`evidence.${e.id}`, "Discussion clue is never unlocked by a challenge"));

  // Red herrings must be disprovable and must not be the culprit
  const targets = new Set(c.redHerrings.map((r) => r.target));
  if (targets.size < 2) err("redHerrings", "Need two distinct red herrings");
  c.redHerrings.forEach((r, i) => {
    if (r.target === culprit.id) err(`redHerrings.${i}`, "A red herring cannot point at the real culprit");
    if (!c.suspects.some((s) => s.id === r.target) && !c.evidence.some((e) => e.id === r.target)) err(`redHerrings.${i}`, `Unknown target ${r.target}`);
  });

  // Spoiler checks
  const decisive = c.evidence.find((e) => e.id === c.solution.evidence)!;
  if (decisive.round === 1) warn("solution.evidence", "Decisive evidence appears in round 1 — the case may resolve too early");
  const first = culprit.name.split(" ").pop()!.toLowerCase();
  if (c.hints[0].toLowerCase().includes(first)) err("hints.0", "The gentle nudge names the culprit");
  if (c.briefing.scenes.join(" ").toLowerCase().includes(c.accusation.methods.find((m) => m.id === c.solution.method)!.text.toLowerCase()))
    err("briefing", "The briefing gives away the method");
  if (!c.challenges.some((ch) => ch.type === "split-puzzle" || ch.type === "explain")) err("challenges", "Add a cooperative mini-puzzle (split-puzzle or explain)");
  c.interviews.forEach((i) => i.visibility === "discussion" && err(`interviews.${i.id}`, "Only evidence can use the discussion visibility"));
  c.timeline.forEach((t) => t.visibility === "discussion" && err(`timeline.${t.id}`, "Only evidence can use the discussion visibility"));

  // Privacy: simulate the fullest view each phone can receive before the reveal
  const st = initialState(0);
  st.phase = "accusation";
  st.round = 3;
  st.caseId = c.id;
  st.unlocked = [...unlockable];
  for (const seat of ["p1", "p2"] as const) {
    const partner = seat === "p1" ? "p2" : "p1";
    const v = buildCaseView(c, st, seat);
    const leaked = [...v.evidence, ...v.interviews, ...v.timeline].filter((x) => x.visibility === partner);
    if (leaked.length) err("privacy", `${leaked.map((x) => x.id).join(", ")} would leak to ${seat}`);
    if (v.solution) err("privacy", "Solution would be sent before the reveal");
  }

  const est = estimateMinutes(c);
  if (est < 8 || est > 18) warn("length", `Estimated ${est} min — aim for 10–15`);
  return { ok: !issues.some((i) => i.level === "error"), issues, data: c };
}
