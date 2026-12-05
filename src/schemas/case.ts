import { z } from "zod";

/**
 * Case schema. Every case file in src/cases/<slug>/case.ts must satisfy this.
 * p1 = Lead Detective (testimony, motives, relationships)
 * p2 = Forensic Partner (objects, receipts, photographs, reports)
 * Ids are deliberately opaque (e1, s2, t3...) so a shared reference never leaks a private clue's content.
 */
export const SEATS = ["p1", "p2"] as const;
export const Seat = z.enum(SEATS);
export type Seat = z.infer<typeof Seat>;

export const Visibility = z.enum(["p1", "p2", "shared", "discussion"]);
export const Round = z.union([z.literal(1), z.literal(2), z.literal(3)]);
const txt = (max = 600) => z.string().trim().min(1).max(max);
const hhmm = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "time must be HH:MM");
const sid = z.string().regex(/^s\d{1,2}$/, "suspect id must look like s1");
const eid = z.string().regex(/^e\d{1,2}$/, "evidence id must look like e1");
const oid = z.string().regex(/^[a-z]\d{1,2}$/, "option id must look like m1");

export const EvidenceKind = z.enum([
  "photo", "receipt", "letter", "ticket", "key", "map", "transcript", "object", "report",
]);

export const Suspect = z.object({
  id: sid,
  name: txt(60),
  occupation: txt(80),
  relation: txt(160),
  bio: txt(400),
  alibi: txt(240),
  motive: txt(240),
});

export const Evidence = z.object({
  id: eid,
  round: Round,
  visibility: Visibility,
  kind: EvidenceKind,
  title: txt(70),
  location: txt(80),
  summary: txt(160),
  detail: txt(700),
  /** Needed to solve. Never sent to players. */
  essential: z.boolean().optional(),
});

export const InterviewLine = z.object({
  who: z.enum(["q", "a"]),
  text: txt(320),
  time: hhmm.optional(),
  /** Subtle "worth a second look" marker. Never says why. */
  flag: z.boolean().optional(),
});

export const Interview = z.object({
  id: z.string().regex(/^i\d{1,2}$/),
  suspectId: sid,
  round: Round,
  visibility: Visibility,
  lines: z.array(InterviewLine).min(2).max(10),
});

export const TimelineEvent = z.object({
  id: z.string().regex(/^t\d{1,2}$/),
  round: Round,
  visibility: Visibility,
  /** True time, used to check the players' ordering. */
  at: hhmm,
  /** After midnight of the case night. */
  nextDay: z.boolean().optional(),
  /** false = players see "time unknown" and must place it by reasoning. */
  showTime: z.boolean().default(true),
  text: txt(200),
  kind: z.enum(["confirmed", "claim", "estimate", "contradicted"]),
  /** Two halves (one p1, one p2) sharing a pair id merge into one entry on the shared board. */
  pair: z.string().regex(/^m\d$/).optional(),
});

export const TimelineMerge = z.object({
  pair: z.string().regex(/^m\d$/),
  text: txt(220),
  kind: z.enum(["confirmed", "claim", "estimate", "contradicted"]),
});

export const Option = z.object({ id: oid, text: txt(140) });

const SecretPick = z.object({ type: z.literal("secret-pick"), round: Round, prompt: txt(200) });
const SplitPuzzle = z.object({
  type: z.literal("split-puzzle"),
  round: Round,
  title: txt(80),
  prompt: txt(240),
  p1Text: txt(400),
  p2Text: txt(400),
  question: txt(200),
  options: z.array(Option).min(2).max(5),
  answer: oid,
  explanation: txt(400),
  /** Evidence with visibility "discussion" that unlocks for both when this is solved. */
  unlocks: z.array(eid).default([]),
});
const Explain = z.object({
  type: z.literal("explain"),
  round: Round,
  explainer: Seat,
  evidenceId: eid,
  question: txt(200),
  options: z.array(Option).min(2).max(5),
  answer: oid,
  explanation: txt(400),
});
const Defend = z.object({
  type: z.literal("defend"),
  round: Round,
  p1Defends: sid,
  p2Defends: sid,
  seconds: z.number().int().min(15).max(90).default(30),
});
export const Challenge = z.discriminatedUnion("type", [SecretPick, SplitPuzzle, Explain, Defend]);

export const CaseSchema = z
  .object({
    id: z.string().regex(/^[a-z0-9-]+$/),
    version: z.number().int().min(1),
    title: txt(80),
    subtitle: txt(120),
    hook: txt(160),
    description: txt(500),
    location: txt(80),
    setting: txt(120),
    cover: z.enum(["brass", "velvet", "stage", "azure", "mask", "table", "gallery", "lighthouse", "snow", "strings", "stars", "ink"]),
    difficulty: z.enum(["beginner", "intermediate", "advanced"]),
    minutes: z.number().int().min(8).max(20),
    mood: z.enum(["cozy", "glamorous", "suspenseful", "whimsical", "wistful"]),
    categories: z.array(z.enum(["cozy", "travel", "party", "classic", "arts", "science"])).min(1),
    themes: z.array(txt(40)).default([]),
    contentNotes: z.array(txt(80)).default([]),
    addedAt: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    featured: z.boolean().default(false),
    briefing: z.object({
      time: txt(60),
      place: txt(80),
      scenes: z.array(txt(200)).min(2).max(5),
      victim: z.object({ name: txt(60), description: txt(240) }),
      incident: txt(320),
    }),
    roles: z.object({ p1: txt(320), p2: txt(320) }),
    suspects: z.array(Suspect).min(3).max(5),
    evidence: z.array(Evidence).min(6).max(10),
    interviews: z.array(Interview).min(3),
    timeline: z.array(TimelineEvent).min(5).max(14),
    merges: z.array(TimelineMerge).default([]),
    contradictions: z.array(z.object({ interviewId: z.string(), evidenceIds: z.array(eid).min(1), explanation: txt(400) })).min(1),
    redHerrings: z.array(z.object({ target: z.string(), why: txt(400) })).min(2),
    challenges: z.array(Challenge).min(2),
    hints: z.tuple([txt(240), txt(240), txt(240)]),
    accusation: z.object({
      motives: z.array(Option).min(3).max(5),
      methods: z.array(Option).min(3).max(5),
      evidence: z.array(eid).min(4).max(8),
    }),
    solution: z.object({
      culprit: sid,
      motive: oid,
      method: oid,
      evidence: eid,
      alsoAccept: z.array(eid).default([]),
    }),
    reveal: z.object({
      culprit: txt(400),
      motive: txt(400),
      method: txt(500),
      contradiction: txt(400),
      clues: z.array(z.object({ evidenceId: eid, text: txt(300) })).min(3),
    }),
    corrective: txt(300),
  })
  .superRefine((c, ctx) => {
    const err = (path: (string | number)[], message: string) => ctx.addIssue({ code: "custom", path, message });
    const suspects = new Set(c.suspects.map((s) => s.id));
    const evidence = new Set(c.evidence.map((e) => e.id));
    const dup = (ids: string[], path: string) =>
      ids.forEach((id, i) => ids.indexOf(id) !== i && err([path, i], `duplicate id ${id}`));
    dup(c.suspects.map((s) => s.id), "suspects");
    dup(c.evidence.map((e) => e.id), "evidence");
    dup(c.interviews.map((e) => e.id), "interviews");
    dup(c.timeline.map((e) => e.id), "timeline");
    c.interviews.forEach((iv, i) => !suspects.has(iv.suspectId) && err(["interviews", i, "suspectId"], `unknown suspect ${iv.suspectId}`));
    c.accusation.evidence.forEach((e, i) => !evidence.has(e) && err(["accusation", "evidence", i], `unknown evidence ${e}`));
    if (!suspects.has(c.solution.culprit)) err(["solution", "culprit"], "culprit is not a suspect");
    if (!c.accusation.motives.some((o) => o.id === c.solution.motive)) err(["solution", "motive"], "motive is not an accusation option");
    if (!c.accusation.methods.some((o) => o.id === c.solution.method)) err(["solution", "method"], "method is not an accusation option");
    if (!c.accusation.evidence.includes(c.solution.evidence)) err(["solution", "evidence"], "decisive evidence is not offered in the accusation");
    c.reveal.clues.forEach((cl, i) => !evidence.has(cl.evidenceId) && err(["reveal", "clues", i], `unknown evidence ${cl.evidenceId}`));
    c.contradictions.forEach((ct, i) => {
      if (!c.interviews.some((iv) => iv.id === ct.interviewId)) err(["contradictions", i, "interviewId"], "unknown interview");
      ct.evidenceIds.forEach((e) => !evidence.has(e) && err(["contradictions", i], `unknown evidence ${e}`));
    });
    c.challenges.forEach((ch, i) => {
      if (ch.type === "split-puzzle") {
        if (!ch.options.some((o) => o.id === ch.answer)) err(["challenges", i, "answer"], "answer is not an option");
        ch.unlocks.forEach((e) => {
          const ev = c.evidence.find((x) => x.id === e);
          if (!ev) err(["challenges", i, "unlocks"], `unknown evidence ${e}`);
          else if (ev.visibility !== "discussion") err(["challenges", i, "unlocks"], `${e} must have visibility "discussion"`);
        });
      }
      if (ch.type === "explain") {
        if (!ch.options.some((o) => o.id === ch.answer)) err(["challenges", i, "answer"], "answer is not an option");
        const ev = c.evidence.find((x) => x.id === ch.evidenceId);
        if (!ev) err(["challenges", i, "evidenceId"], "unknown evidence");
        else if (ev.visibility !== ch.explainer) err(["challenges", i, "evidenceId"], "explainer must privately hold this evidence");
      }
      if (ch.type === "defend") [ch.p1Defends, ch.p2Defends].forEach((s) => !suspects.has(s) && err(["challenges", i], `unknown suspect ${s}`));
    });
    const pairs = new Map<string, string[]>();
    c.timeline.forEach((t) => t.pair && pairs.set(t.pair, [...(pairs.get(t.pair) ?? []), t.visibility]));
    pairs.forEach((vis, pair) => {
      if (vis.length !== 2 || !vis.includes("p1") || !vis.includes("p2")) err(["timeline"], `pair ${pair} needs exactly one p1 half and one p2 half`);
      if (!c.merges.some((m) => m.pair === pair)) err(["merges"], `pair ${pair} has no merged text`);
    });
  });

export type Case = z.infer<typeof CaseSchema>;
/** Sortable minute count for a timeline event (handles events after midnight). */
export const timeKey = (t: { at: string; nextDay?: boolean }) =>
  (t.nextDay ? 1440 : 0) + Number(t.at.slice(0, 2)) * 60 + Number(t.at.slice(3));
export type CaseInput = z.input<typeof CaseSchema>;
export type Evidence = z.infer<typeof Evidence>;
export type Suspect = z.infer<typeof Suspect>;
export type Interview = z.infer<typeof Interview>;
export type TimelineEvent = z.infer<typeof TimelineEvent>;
export type Challenge = z.infer<typeof Challenge>;
export type Option = z.infer<typeof Option>;
