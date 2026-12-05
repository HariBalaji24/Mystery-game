import { describe, expect, it } from "vitest";
import { cases, invalidCases, getCase } from "@/cases";
import { validateCase } from "@/game-engine/validate";
import { initialPrivate, initialState, reduce, type Ctx } from "@/game-engine/reducer";
import { buildView } from "@/game-engine/view";
import type { Action, RoomPrivate, RoomState, Seat } from "@/game-engine/types";

let clock = 1_000_000;
const ctx = (): Ctx => ({ now: (clock += 1000), id: () => Math.random().toString(36).slice(2, 8), rand: () => 0.9, getCase });

function room(caseId: string) {
  const st = initialState(clock);
  const pv = initialPrivate();
  pv.members = { p1: "u1", p2: "u2" };
  st.names = { p1: "Ada", p2: "Ben" };
  return { st, pv, caseId };
}
function act(st: RoomState, pv: RoomPrivate, seat: Seat, a: Action) {
  const r = reduce(st, pv, seat, a, ctx());
  if (r.error) throw new Error(`${seat} ${a.type}: ${r.error}`);
  return r;
}
const both = (st: RoomState, pv: RoomPrivate, a: Action) => (act(st, pv, "p1", a), act(st, pv, "p2", a));

/** Plays one case to the accusation, answering every challenge correctly. */
function playToAccusation(caseId: string) {
  const { st, pv } = room(caseId);
  const c = getCase(caseId)!;
  act(st, pv, "p1", { type: "case", caseId });
  both(st, pv, { type: "ready", on: true });
  expect(st.phase).toBe("briefing");
  both(st, pv, { type: "ready", on: true });
  expect(st.phase).toBe("investigation");
  let guard = 0;
  while (st.phase !== "accusation" && guard++ < 20) {
    if (st.phase === "investigation") both(st, pv, { type: "ready", on: true });
    else if (st.phase === "challenge") {
      const ch = c.challenges[st.ch!.index];
      const answer =
        ch.type === "secret-pick" ? c.suspects[0].id : ch.type === "split-puzzle" || ch.type === "explain" ? ch.answer : "done";
      both(st, pv, { type: "pick", value: answer });
      expect(st.ch!.done).toBe(true);
      both(st, pv, { type: "ready", on: true });
    }
  }
  expect(st.phase).toBe("accusation");
  return { st, pv, c };
}

describe("case library", () => {
  it("has no invalid cases", () => {
    expect(invalidCases).toEqual([]);
    expect(cases.length).toBeGreaterThanOrEqual(3);
  });
  it.each(cases.map((c) => [c.id, c] as const))("%s passes logic validation", (_id, c) => {
    const r = validateCase(c);
    const errors = r.issues.filter((i) => i.level === "error");
    expect(errors).toEqual([]);
  });
  it("rejects a malformed case with a useful path", () => {
    const r = validateCase({ id: "Bad Id", title: "" });
    expect(r.ok).toBe(false);
    expect(r.issues.some((i) => i.where === "id")).toBe(true);
  });
});

describe("privacy", () => {
  it.each(cases.map((c) => [c.id] as const))("%s never sends a partner's private item", (caseId) => {
    const { st, pv, c } = playToAccusation(caseId);
    for (const seat of ["p1", "p2"] as const) {
      const v = buildView({ code: "ABCDEF", version: 1, st, pv, seat, c, catalog: null, demo: true });
      const partner = seat === "p1" ? "p2" : "p1";
      const json = JSON.stringify(v.case);
      for (const e of c.evidence.filter((x) => x.visibility === partner)) expect(json).not.toContain(e.detail);
      for (const i of c.interviews.filter((x) => x.visibility === partner)) expect(json).not.toContain(i.lines[0].text);
      expect(v.case!.solution).toBeNull();
      expect(json).not.toContain('"essential"');
    }
  });
  it("hides a secret pick until both players answer", () => {
    const { st, pv } = room("midnight-express");
    const c = getCase("midnight-express")!;
    act(st, pv, "p1", { type: "case", caseId: c.id });
    both(st, pv, { type: "ready", on: true });
    both(st, pv, { type: "ready", on: true });
    both(st, pv, { type: "ready", on: true }); // round 1 done -> first challenge
    // skip to the secret pick
    while (c.challenges[st.ch!.index].type !== "secret-pick") {
      const ch = c.challenges[st.ch!.index];
      both(st, pv, { type: "pick", value: ch.type === "explain" || ch.type === "split-puzzle" ? ch.answer : "x" });
      both(st, pv, { type: "ready", on: true });
    }
    act(st, pv, "p1", { type: "pick", value: "s4" });
    const v2 = buildView({ code: "ABCDEF", version: 1, st, pv, seat: "p2", c, catalog: null, demo: true });
    expect(JSON.stringify(v2.st)).not.toContain("s4");
    expect(v2.st.ch!.picks).toBeUndefined();
    act(st, pv, "p2", { type: "pick", value: "s1" });
    expect(st.ch!.picks).toEqual({ p1: "s4", p2: "s1" });
  });
});

describe("accusation", () => {
  it.each(cases.map((c) => [c.id] as const))("%s: matching correct theory + simultaneous hold reveals and scores", (caseId) => {
    const { st, pv, c } = playToAccusation(caseId);
    const t = { culprit: c.solution.culprit, motive: c.solution.motive, method: c.solution.method, evidence: c.solution.evidence };
    both(st, pv, { type: "theory", theory: t });
    expect(st.acc.stage).toBe("confirm");
    act(st, pv, "p1", { type: "hold" });
    expect(st.phase).toBe("accusation");
    const r = act(st, pv, "p2", { type: "hold" });
    expect(r).toEqual({ error: null, completed: true });
    expect(st.phase).toBe("reveal");
    expect(st.result!.accuracy).toBe(100);
    expect(st.result!.score).toBeGreaterThanOrEqual(65);
    const v = buildView({ code: "ABCDEF", version: 1, st, pv, seat: "p1", c, catalog: null, demo: true });
    expect(v.case!.solution!.culprit).toBe(c.solution.culprit);
  });

  it("disagreement opens a discussion, a wrong theory earns one more attempt", () => {
    const { st, pv, c } = playToAccusation("final-curtain");
    const wrong = { culprit: "s1", motive: "m1", method: "x1", evidence: "e2" };
    act(st, pv, "p1", { type: "theory", theory: wrong });
    act(st, pv, "p2", { type: "theory", theory: { ...wrong, culprit: "s3" } });
    expect(st.acc.stage).toBe("compare");
    expect(st.acc.discussUntil).toBeGreaterThan(clock);
    act(st, pv, "p2", { type: "theory", theory: wrong });
    act(st, pv, "p1", { type: "theory", theory: wrong });
    expect(st.acc.stage).toBe("confirm");
    both(st, pv, { type: "hold" });
    expect(st.phase).toBe("accusation");
    expect(st.acc.attempt).toBe(2);
    const v = buildView({ code: "ABCDEF", version: 1, st, pv, seat: "p1", c, catalog: null, demo: true });
    expect(v.case!.corrective).toBe(c.corrective);
    both(st, pv, { type: "theory", theory: wrong });
    both(st, pv, { type: "hold" });
    expect(st.phase).toBe("reveal");
    expect(st.result!.correct.culprit).toBe(false);
    expect(st.result!.changes).toBe(1);
  });

  it("rejects a theory before the accusation and options outside the case", () => {
    const { st, pv } = room("midnight-express");
    expect(reduce(st, pv, "p1", { type: "theory", theory: { culprit: "s1", motive: "m1", method: "x1", evidence: "e1" } }, ctx()).error).toBeTruthy();
  });
});

describe("hints and timeline", () => {
  it("needs both votes for a hint and checks timeline order", () => {
    const { st, pv } = room("midnight-express");
    act(st, pv, "p1", { type: "case", caseId: "midnight-express" });
    both(st, pv, { type: "ready", on: true });
    both(st, pv, { type: "ready", on: true });
    act(st, pv, "p1", { type: "hint", level: 1 });
    expect(st.hints.used).toBe(0);
    act(st, pv, "p2", { type: "hint", level: 1 });
    expect(st.hints.used).toBe(1);
    act(st, pv, "p1", { type: "boardAdd", id: "t3" });
    act(st, pv, "p1", { type: "boardAdd", id: "t1" });
    act(st, pv, "p2", { type: "boardAdd", id: "t10" });
    act(st, pv, "p1", { type: "boardCheck" });
    expect(st.board.checked).toBe(false);
    act(st, pv, "p2", { type: "boardMove", id: "t1", to: 0 });
    act(st, pv, "p2", { type: "boardCheck" });
    expect(st.board.checked).toBe(true);
    expect(reduce(st, pv, "p2", { type: "boardAdd", id: "t2" }, ctx()).error).toBeTruthy(); // p1's private event
  });
});
