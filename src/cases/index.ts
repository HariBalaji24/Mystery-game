import "server-only";
import type { Case } from "@/schemas/case";
import { validateCase, type Issue } from "@/game-engine/validate";
import { summarize } from "@/game-engine/view";
import type { CaseSummary } from "@/game-engine/types";
import { rawCases } from "./registry.generated";

/**
 * Server-only registry. Case files hold private clues and solutions, so they must
 * never be imported from a client component ("server-only" enforces that at build time).
 * Malformed cases are excluded and their issues reported, so they can never begin.
 */
const loaded = rawCases.map((raw) => ({ raw, ...validateCase(raw) }));

export const cases: Case[] = loaded.filter((l) => l.ok).map((l) => l.data!);
export const invalidCases: { id: string; issues: Issue[] }[] = loaded
  .filter((l) => !l.ok)
  .map((l) => ({ id: String((l.raw as { id?: unknown })?.id ?? "unknown"), issues: l.issues }));

if (invalidCases.length && process.env.NODE_ENV !== "production") {
  for (const c of invalidCases) {
    console.error(`[cases] "${c.id}" cannot be played:\n` + c.issues.map((i) => `  ${i.level} @ ${i.where}: ${i.message}`).join("\n"));
  }
}

const byId = new Map(cases.map((c) => [c.id, c]));
export const getCase = (id: string): Case | null => byId.get(id) ?? null;
export const catalog = (): CaseSummary[] => cases.map(summarize);
