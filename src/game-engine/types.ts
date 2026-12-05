import { z } from "zod";
import type { Case, Seat } from "@/schemas/case";

export type { Seat };
export type Phase = "lobby" | "briefing" | "investigation" | "challenge" | "accusation" | "reveal";
export type Mark = "unclear" | "suspicious" | "innocent";
export type SeatMap<T> = Partial<Record<Seat, T>>;

export const Theory = z.object({
  culprit: z.string().max(12),
  motive: z.string().max(12),
  method: z.string().max(12),
  evidence: z.string().max(12),
});
export type Theory = z.infer<typeof Theory>;

export interface Note {
  id: string;
  by: Seat;
  text: string;
  kind: "note" | "question" | "link" | "pin";
  refs: string[];
  resolved?: boolean;
  at: number;
}

export interface ChallengeState {
  index: number;
  submitted: SeatMap<boolean>;
  /** Copied from private state only once both players have answered. */
  picks?: SeatMap<string>;
  mismatch?: boolean;
  solved?: boolean;
  done: boolean;
  tries: number;
  startedAt: number;
  doneAt?: number;
}

export interface Result {
  correct: { culprit: boolean; motive: boolean; method: boolean; evidence: boolean };
  theory: Theory;
  attempt: 1 | 2;
  accuracy: number;
  score: number;
  rank: string;
  durationMs: number;
  hints: number;
  found: { p1: number; p2: number; unique: number; total: number };
  agreement: number;
  changes: number;
  fastestMs: number | null;
  deductions: number;
  mostSuspicious: Seat | null;
  breakdown: { label: string; points: number }[];
}

/** Public room state. Safe to send to both phones by construction. */
export interface RoomState {
  phase: Phase;
  createdAt: number;
  names: SeatMap<string>;
  caseId: string | null;
  timerOn: boolean;
  timer: { start: number | null; pausedAt: number | null; paused: number };
  ready: SeatMap<boolean>;
  round: 1 | 2 | 3;
  startedAt: number | null;
  ch: ChallengeState | null;
  doneCh: number[];
  unlocked: string[];
  board: { order: string[]; checked: boolean | null; checks: number; credited: boolean };
  notebook: Note[];
  opened: SeatMap<number>;
  hints: { used: number; votes: SeatMap<number> };
  acc: {
    attempt: 1 | 2;
    stage: "private" | "compare" | "confirm";
    submitted: SeatMap<boolean>;
    theories?: Record<Seat, Theory>;
    discussUntil?: number;
    holds: SeatMap<number>;
    changes: number;
    firstMatch: boolean | null;
    corrective: boolean;
  };
  result: Result | null;
  stats: { compares: number; agrees: number; fastestMs: number | null; deductions: number };
}

export interface PrivateSeat {
  marks: Record<string, Mark>;
  important: string[];
  highlights: string[];
  opened: string[];
  pick?: string;
  theory?: Theory;
}

/** Never sent to clients as-is. members maps seat -> anonymous user id. */
export interface RoomPrivate {
  members: SeatMap<string>;
  p1: PrivateSeat;
  p2: PrivateSeat;
}

const id = z.string().max(12);
export const Action = z.discriminatedUnion("type", [
  z.object({ type: z.literal("name"), name: z.string().trim().min(1).max(24) }),
  z.object({ type: z.literal("swap") }),
  z.object({ type: z.literal("shuffle") }),
  z.object({ type: z.literal("case"), caseId: z.string().max(60) }),
  z.object({ type: z.literal("timerOn"), on: z.boolean() }),
  z.object({ type: z.literal("ready"), on: z.boolean() }),
  z.object({ type: z.literal("open"), id }),
  z.object({ type: z.literal("mark"), id, mark: z.enum(["unclear", "suspicious", "innocent"]).nullable() }),
  z.object({ type: z.literal("important"), id, on: z.boolean() }),
  z.object({ type: z.literal("highlight"), key: z.string().max(16), on: z.boolean() }),
  z.object({ type: z.literal("note"), text: z.string().trim().min(1).max(280), kind: z.enum(["note", "question", "link", "pin"]), refs: z.array(id).max(4) }),
  z.object({ type: z.literal("noteResolve"), id: z.string().max(24) }),
  z.object({ type: z.literal("noteDelete"), id: z.string().max(24) }),
  z.object({ type: z.literal("boardAdd"), id }),
  z.object({ type: z.literal("boardMove"), id, to: z.number().int().min(0).max(40) }),
  z.object({ type: z.literal("boardRemove"), id }),
  z.object({ type: z.literal("boardSet"), order: z.array(id).max(40) }),
  z.object({ type: z.literal("boardCheck") }),
  z.object({ type: z.literal("pick"), value: id }),
  z.object({ type: z.literal("hint"), level: z.number().int().min(1).max(3).nullable() }),
  z.object({ type: z.literal("pause"), on: z.boolean() }),
  z.object({ type: z.literal("theory"), theory: Theory }),
  z.object({ type: z.literal("hold") }),
  z.object({ type: z.literal("revise") }),
  z.object({ type: z.literal("restart"), replay: z.boolean() }),
]);
export type Action = z.infer<typeof Action>;

export interface CaseSummary {
  id: string;
  version: number;
  title: string;
  subtitle: string;
  hook: string;
  location: string;
  setting: string;
  cover: Case["cover"];
  difficulty: Case["difficulty"];
  minutes: number;
  mood: Case["mood"];
  categories: Case["categories"];
  addedAt: string;
  featured: boolean;
}
