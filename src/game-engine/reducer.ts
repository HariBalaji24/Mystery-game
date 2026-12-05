import { timeKey, type Case, type Seat } from "@/schemas/case";
import { computeResult, judge } from "@/scoring/score";
import { canSee } from "./view";
import type { Action, PrivateSeat, RoomPrivate, RoomState, SeatMap, Theory } from "./types";

export const other = (s: Seat): Seat => (s === "p1" ? "p2" : "p1");
const both = (m: SeatMap<unknown>) => !!m.p1 && !!m.p2;
const ACTIVE = ["investigation", "challenge", "accusation"];
export const DISCUSS_MS = 120_000;
export const HOLD_WINDOW_MS = 6_000;

const blankSeat = (): PrivateSeat => ({ marks: {}, important: [], highlights: [], opened: [] });

export function initialState(now: number): RoomState {
  return {
    phase: "lobby",
    createdAt: now,
    names: {},
    caseId: null,
    timerOn: false,
    timer: { start: null, pausedAt: null, paused: 0 },
    ready: {},
    round: 1,
    startedAt: null,
    ch: null,
    doneCh: [],
    unlocked: [],
    board: { order: [], checked: null, checks: 0, credited: false },
    notebook: [],
    opened: {},
    hints: { used: 0, votes: {} },
    acc: { attempt: 1, stage: "private", submitted: {}, holds: {}, changes: 0, firstMatch: null, corrective: false },
    result: null,
    stats: { compares: 0, agrees: 0, fastestMs: null, deductions: 0 },
  };
}

export const initialPrivate = (): RoomPrivate => ({ members: {}, p1: blankSeat(), p2: blankSeat() });

export interface Ctx {
  now: number;
  id: () => string;
  rand: () => number;
  getCase: (id: string) => Case | null;
}

export type ReduceResult = { error: string } | { error: null; completed: boolean };

/**
 * Authoritative game rules. Runs only on the server. Mutates st/pv in place
 * (caller passes clones and discards them on error).
 */
export function reduce(st: RoomState, pv: RoomPrivate, seat: Seat, a: Action, ctx: Ctx): ReduceResult {
  const ok = (completed = false): ReduceResult => ({ error: null, completed });
  const fail = (error: string): ReduceResult => ({ error });
  const c = st.caseId ? ctx.getCase(st.caseId) : null;
  const me = pv[seat];
  const now = ctx.now;
  const visible = (item: { id: string; round: number; visibility: string } | undefined) => !!item && canSee(st, seat, item);

  if (["name", "swap", "shuffle", "case", "timerOn"].includes(a.type) && st.phase !== "lobby") return fail("Only in the lobby");
  if (["open", "mark", "important", "highlight", "note", "noteResolve", "noteDelete", "boardAdd", "boardMove", "boardRemove", "boardSet", "boardCheck", "hint", "pause"].includes(a.type)) {
    if (!ACTIVE.includes(st.phase) || !c) return fail("The investigation has not started");
  }

  switch (a.type) {
    case "name":
      st.names[seat] = a.name;
      return ok();
    case "swap":
    case "shuffle": {
      if (a.type === "shuffle" && ctx.rand() < 0.5) return ok();
      [pv.members.p1, pv.members.p2] = [pv.members.p2, pv.members.p1];
      [st.names.p1, st.names.p2] = [st.names.p2, st.names.p1];
      [pv.p1, pv.p2] = [pv.p2, pv.p1];
      st.ready = {};
      return ok();
    }
    case "case":
      if (!ctx.getCase(a.caseId)) return fail("That case is unavailable");
      st.caseId = a.caseId;
      st.ready = {};
      return ok();
    case "timerOn":
      st.timerOn = a.on;
      return ok();

    case "ready": {
      st.ready[seat] = a.on;
      if (!a.on || !both(st.ready)) return ok();
      if (st.phase === "lobby") {
        if (!c) return fail("Choose a case first");
        if (!both(pv.members)) return fail("Your partner has not joined yet");
        st.phase = "briefing";
      } else if (st.phase === "briefing") {
        st.phase = "investigation";
        st.round = 1;
        st.startedAt = now;
        if (st.timerOn) st.timer = { start: now, pausedAt: null, paused: 0 };
      } else if (st.phase === "investigation" || (st.phase === "challenge" && st.ch?.done)) {
        advance(st, c!, now);
      } else {
        st.ready[seat] = false;
        return fail("Not ready yet");
      }
      st.ready = {};
      return ok();
    }

    case "open": {
      if (!visible(c!.evidence.find((e) => e.id === a.id))) return fail("Unknown evidence");
      if (!me.opened.includes(a.id)) me.opened.push(a.id);
      st.opened[seat] = me.opened.length;
      return ok();
    }
    case "mark":
      if (!c!.suspects.some((s) => s.id === a.id)) return fail("Unknown suspect");
      if (a.mark) me.marks[a.id] = a.mark;
      else delete me.marks[a.id];
      return ok();
    case "important":
      if (!visible(c!.evidence.find((e) => e.id === a.id))) return fail("Unknown evidence");
      me.important = me.important.filter((x) => x !== a.id);
      if (a.on) me.important.push(a.id);
      return ok();
    case "highlight": {
      const [iid] = a.key.split(":");
      if (!visible(c!.interviews.find((i) => i.id === iid))) return fail("Unknown statement");
      me.highlights = me.highlights.filter((x) => x !== a.key);
      if (a.on) me.highlights.push(a.key);
      return ok();
    }

    case "note": {
      const known = new Set([...c!.evidence.map((e) => e.id), ...c!.suspects.map((s) => s.id), ...c!.timeline.map((t) => t.id)]);
      if (a.refs.some((r) => !known.has(r))) return fail("Unknown reference");
      if (st.notebook.length >= 120) return fail("The notebook is full");
      st.notebook.push({ id: ctx.id(), by: seat, text: a.text, kind: a.kind, refs: a.refs, at: now });
      return ok();
    }
    case "noteResolve": {
      const n = st.notebook.find((x) => x.id === a.id);
      if (!n) return fail("Note not found");
      n.resolved = !n.resolved;
      return ok();
    }
    case "noteDelete": {
      const n = st.notebook.find((x) => x.id === a.id);
      if (!n || n.by !== seat) return fail("You can only remove your own notes");
      st.notebook = st.notebook.filter((x) => x.id !== a.id);
      return ok();
    }

    case "boardAdd":
      if (!visible(c!.timeline.find((t) => t.id === a.id))) return fail("Unknown event");
      if (!st.board.order.includes(a.id)) st.board.order.push(a.id);
      st.board.checked = null;
      return ok();
    case "boardMove": {
      const i = st.board.order.indexOf(a.id);
      if (i < 0) return fail("Not on the timeline");
      st.board.order.splice(i, 1);
      st.board.order.splice(Math.min(a.to, st.board.order.length), 0, a.id);
      st.board.checked = null;
      return ok();
    }
    case "boardSet": {
      const cur = st.board.order;
      if (a.order.length !== cur.length || a.order.some((x) => !cur.includes(x)) || new Set(a.order).size !== a.order.length)
        return fail("The timeline changed — try that again");
      st.board.order = a.order;
      st.board.checked = null;
      return ok();
    }
    case "boardRemove":
      st.board.order = st.board.order.filter((x) => x !== a.id);
      st.board.checked = null;
      return ok();
    case "boardCheck": {
      const at = (id: string) => timeKey(c!.timeline.find((t) => t.id === id)!);
      const o = st.board.order;
      st.board.checked = o.every((id, i) => i === 0 || at(o[i - 1]) <= at(id));
      st.board.checks++;
      if (st.board.checked && o.length >= 4 && !st.board.credited) {
        st.board.credited = true;
        st.stats.deductions++;
      }
      return ok();
    }

    case "pick":
      return pick(st, pv, seat, a.value, c, now) ?? ok();

    case "hint": {
      if (a.level === null) delete st.hints.votes[seat];
      else {
        if (a.level !== st.hints.used + 1) return fail("That hint is not next");
        st.hints.votes[seat] = a.level;
        if (st.hints.votes.p1 === a.level && st.hints.votes.p2 === a.level) {
          st.hints.used = a.level;
          st.hints.votes = {};
        }
      }
      return ok();
    }
    case "pause": {
      const t = st.timer;
      if (!st.timerOn || t.start === null) return fail("No timer running");
      if (a.on && t.pausedAt === null) t.pausedAt = now;
      if (!a.on && t.pausedAt !== null) {
        t.paused += now - t.pausedAt;
        t.pausedAt = null;
      }
      return ok();
    }

    case "theory": {
      if (st.phase !== "accusation" || !c) return fail("Not time to accuse yet");
      if (st.acc.stage === "confirm") return fail("Choose “Change our theory” first");
      const t = a.theory;
      const valid =
        c.suspects.some((s) => s.id === t.culprit) &&
        c.accusation.motives.some((o) => o.id === t.motive) &&
        c.accusation.methods.some((o) => o.id === t.method) &&
        c.accusation.evidence.includes(t.evidence);
      if (!valid) return fail("Pick an option for every part of the theory");
      if (me.theory && !sameTheory(me.theory, t)) st.acc.changes++;
      me.theory = t;
      st.acc.submitted[seat] = true;
      if (both(st.acc.submitted)) compareTheories(st, pv, now);
      return ok();
    }
    case "revise":
      if (st.phase !== "accusation") return fail("Not time to accuse yet");
      st.acc.stage = "compare";
      st.acc.submitted = {};
      st.acc.holds = {};
      return ok();
    case "hold": {
      if (st.phase !== "accusation" || st.acc.stage !== "confirm" || !c) return fail("Agree on a theory first");
      st.acc.holds[seat] = now;
      const o = st.acc.holds[other(seat)];
      if (o === undefined || now - o > HOLD_WINDOW_MS) return ok();
      const theory = pv.p1.theory!;
      const j = judge(c, theory);
      const allRight = j.culprit && j.motive && j.method && j.evidence;
      if (!allRight && st.acc.attempt === 1) {
        st.acc = { ...st.acc, attempt: 2, corrective: true, stage: "private", submitted: {}, holds: {}, theories: undefined, discussUntil: undefined };
        pv.p1.theory = undefined;
        pv.p2.theory = undefined;
        return ok();
      }
      if (st.timer.pausedAt !== null) {
        st.timer.paused += now - st.timer.pausedAt;
        st.timer.pausedAt = null;
      }
      st.result = computeResult(c, st, { p1: pv.p1, p2: pv.p2 }, theory, now);
      st.phase = "reveal";
      st.ready = {};
      return ok(true);
    }

    case "restart": {
      const fresh = initialState(now);
      const keep = { names: st.names, createdAt: st.createdAt, timerOn: st.timerOn, caseId: a.replay ? st.caseId : null };
      Object.assign(st, fresh, keep);
      pv.p1 = blankSeat();
      pv.p2 = blankSeat();
      return ok();
    }
  }
}

function sameTheory(a: Theory, b: Theory) {
  return a.culprit === b.culprit && a.motive === b.motive && a.method === b.method && a.evidence === b.evidence;
}

function compareTheories(st: RoomState, pv: RoomPrivate, now: number) {
  const t1 = pv.p1.theory!, t2 = pv.p2.theory!;
  const agree = (["culprit", "motive", "method", "evidence"] as const).filter((k) => t1[k] === t2[k]).length;
  if (st.acc.firstMatch === null) {
    st.stats.compares += 4;
    st.stats.agrees += agree;
    st.acc.firstMatch = agree === 4;
  }
  st.acc.theories = { p1: t1, p2: t2 };
  st.acc.submitted = {};
  st.acc.holds = {};
  if (agree === 4) st.acc.stage = "confirm";
  else {
    st.acc.stage = "compare";
    st.acc.discussUntil = now + DISCUSS_MS;
  }
}

/** After a round (or a round's challenge) both players are ready: next challenge, next round, or the accusation. */
function advance(st: RoomState, c: Case, now: number) {
  const next = c.challenges.findIndex((ch, i) => ch.round === st.round && !st.doneCh.includes(i));
  if (next >= 0) {
    st.phase = "challenge";
    st.ch = { index: next, submitted: {}, done: false, tries: 0, startedAt: now };
    return;
  }
  st.ch = null;
  if (st.round < 3) {
    st.round = (st.round + 1) as 2 | 3;
    st.phase = "investigation";
  } else st.phase = "accusation";
}

function pick(st: RoomState, pv: RoomPrivate, seat: Seat, value: string, c: Case | null, now: number): ReduceResult | null {
  if (st.phase !== "challenge" || !st.ch || !c) return { error: "No challenge is open" };
  const ch = c.challenges[st.ch.index];
  const s = st.ch;
  if (s.done) return { error: "Already settled" };
  if (ch.type === "secret-pick" && !c.suspects.some((x) => x.id === value)) return { error: "Pick a suspect" };
  if ((ch.type === "split-puzzle" || (ch.type === "explain" && seat !== ch.explainer)) && !ch.options.some((o) => o.id === value))
    return { error: "Pick one of the options" };
  pv[seat].pick = value;
  s.submitted[seat] = true;
  if (!both(s.submitted)) return null;

  const p1 = pv.p1.pick!, p2 = pv.p2.pick!;
  const finish = (solved: boolean, credit: boolean) => {
    s.done = true;
    s.solved = solved;
    s.doneAt = now;
    st.doneCh.push(s.index);
    if (credit && solved) {
      st.stats.deductions++;
      const ms = now - s.startedAt;
      st.stats.fastestMs = st.stats.fastestMs === null ? ms : Math.min(st.stats.fastestMs, ms);
    }
    pv.p1.pick = undefined;
    pv.p2.pick = undefined;
  };
  switch (ch.type) {
    case "secret-pick":
      s.picks = { p1, p2 };
      st.stats.compares++;
      if (p1 === p2) st.stats.agrees++;
      finish(true, false);
      break;
    case "defend":
      finish(true, false);
      break;
    case "explain": {
      const listener = other(ch.explainer);
      s.picks = { [listener]: pv[listener].pick };
      finish(pv[listener].pick === ch.answer, true);
      break;
    }
    case "split-puzzle":
      s.picks = { p1, p2 };
      if (s.tries === 0) {
        st.stats.compares++;
        if (p1 === p2) st.stats.agrees++;
      }
      s.tries++;
      if (p1 !== p2) {
        s.mismatch = true;
        s.submitted = {};
        return null;
      }
      s.mismatch = false;
      st.unlocked.push(...ch.unlocks.filter((e) => !st.unlocked.includes(e)));
      finish(p1 === ch.answer, true);
      break;
  }
  return null;
}
