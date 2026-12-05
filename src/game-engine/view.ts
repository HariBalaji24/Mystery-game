import { timeKey, type Case, type Seat } from "@/schemas/case";
import type { CaseSummary, RoomPrivate, RoomState } from "./types";

type Item = { id: string; round: number; visibility: string };

/** The single privacy gate: what one phone may receive. */
export function canSee(st: RoomState, seat: Seat, item: Item): boolean {
  if (st.phase === "reveal") return true;
  if (!["investigation", "challenge", "accusation"].includes(st.phase)) return false;
  if (item.round > st.round) return false;
  return item.visibility === seat || item.visibility === "shared" || (item.visibility === "discussion" && st.unlocked.includes(item.id));
}

export function summarize(c: Case): CaseSummary {
  const { id, version, title, subtitle, hook, location, setting, cover, difficulty, minutes, mood, categories, addedAt, featured } = c;
  return { id, version, title, subtitle, hook, location, setting, cover, difficulty, minutes, mood, categories, addedAt, featured };
}

export function buildCaseView(c: Case, st: RoomState, seat: Seat) {
  const see = (i: Item) => canSee(st, seat, i);
  const onBoard = new Set(st.board.order);
  const events = c.timeline.filter((t) => see(t) || onBoard.has(t.id));
  const mergedPairs = c.merges.filter((m) => {
    const halves = c.timeline.filter((t) => t.pair === m.pair);
    return halves.length === 2 && halves.every((h) => onBoard.has(h.id));
  });
  const ch = st.ch ? c.challenges[st.ch.index] : null;
  let challenge = null;
  if (ch && st.ch) {
    const done = st.ch.done;
    if (ch.type === "split-puzzle") {
      const { p1Text, p2Text, answer, explanation, ...rest } = ch;
      challenge = { ...rest, myText: seat === "p1" ? p1Text : p2Text, answer: done ? answer : null, explanation: done ? explanation : null };
    } else if (ch.type === "explain") {
      const { answer, explanation, ...rest } = ch;
      const ev = c.evidence.find((e) => e.id === ch.evidenceId)!;
      challenge = { ...rest, evidenceTitle: seat === ch.explainer || done ? ev.title : null, answer: done ? answer : null, explanation: done ? explanation : null };
    } else challenge = ch;
  }
  const late = st.phase === "accusation" || st.phase === "reveal";
  const evTitle = (id: string) => c.evidence.find((e) => e.id === id)?.title ?? id;
  return {
    ...summarize(c),
    briefing: c.briefing,
    myRole: c.roles[seat],
    suspects: c.suspects,
    evidence: c.evidence.filter(see).map(({ essential: _e, ...e }) => e),
    interviews: c.interviews.filter(see),
    timeline: events.map(({ at, showTime, nextDay: _n, ...t }) => ({ ...t, time: showTime ? at : null, mine: see(t) })),
    merges: mergedPairs.map((m) => {
      const halves = c.timeline.filter((t) => t.pair === m.pair);
      return { ...m, time: halves.find((h) => h.showTime)?.at ?? null };
    }),
    challenge,
    challengeCount: c.challenges.length,
    hints: c.hints.slice(0, st.hints.used),
    accusation: late
      ? { motives: c.accusation.motives, methods: c.accusation.methods, evidence: c.accusation.evidence.map((id) => ({ id, title: evTitle(id) })) }
      : null,
    corrective: st.acc.corrective ? c.corrective : null,
    solution:
      st.phase === "reveal"
        ? {
            ...c.solution,
            reveal: c.reveal,
            contradictions: c.contradictions,
            redHerrings: c.redHerrings,
            fullTimeline: [...c.timeline].sort((a, b) => timeKey(a) - timeKey(b)).map((t) => ({ id: t.id, time: t.at, text: t.text, kind: t.kind, pair: t.pair })),
          }
        : null,
  };
}

export type CaseView = ReturnType<typeof buildCaseView>;

export function buildView(opts: {
  code: string;
  version: number;
  st: RoomState;
  pv: RoomPrivate;
  seat: Seat;
  c: Case | null;
  catalog: CaseSummary[] | null;
  demo: boolean;
}) {
  const { st, pv, seat, c } = opts;
  const partner: Seat = seat === "p1" ? "p2" : "p1";
  const late = st.phase === "accusation" || st.phase === "reveal";
  return {
    code: opts.code,
    version: opts.version,
    serverNow: Date.now(),
    /** Filled in by the client on arrival. */
    offset: 0,
    demo: opts.demo,
    me: seat,
    partnerJoined: !!pv.members[partner],
    st,
    mine: pv[seat],
    /** "Compare Theories": suspect marks are only exchanged once the accusation begins. */
    partnerMarks: late ? pv[partner].marks : null,
    case: c ? buildCaseView(c, st, seat) : null,
    catalog: st.phase === "lobby" ? opts.catalog : null,
  };
}

export type View = ReturnType<typeof buildView>;
