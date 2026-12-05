# Writing a case

Every case lives in its own folder: `src/cases/<slug>/case.ts`, default-exporting a `CaseInput`.
The registry picks up new folders automatically (`npm run cases:sync` runs before `dev` and `build`).
Folders starting with `_` are ignored.

## Steps

1. Copy `midnight-express/` to `src/cases/<your-slug>/` and set `id` to the same slug.
2. Rewrite the content. Keep ids opaque: suspects `s1…`, evidence `e1…`, interviews `i1…`, timeline `t1…`,
   options `m1` / `x1` / `a1` / `o1`. Opaque ids mean a shared note never leaks a private clue's title.
3. Run `npm test`. The validator rejects the case (it will not appear in the game) and prints each problem
   with its path if anything is wrong.
4. `npm run dev` and play it on two browser windows.

## Rules the validator enforces

- 3–5 suspects, 6–10 evidence items, ≥3 interviews, 5–14 timeline events, 3 hints, ≥2 red herrings.
- Each player (`p1` Lead Detective, `p2` Forensic Partner) has ≥2 private clues and ≥1 `essential` clue —
  so neither can solve alone.
- At least one contradiction exposes the culprit's own interview (opportunity).
- Every reveal clue and the decisive evidence are visible before the accusation; `discussion` evidence
  must be unlocked by a `split-puzzle`.
- Red herrings never point at the culprit; the gentle hint never names the culprit.
- Accusation options contain the real motive, method and decisive evidence.
- Privacy is simulated for both phones: no partner-private item can reach the other view.
- Estimated play time should land in 10–15 minutes (warning outside 8–18).

## Visibility

| value        | who sees it                                              |
| ------------ | -------------------------------------------------------- |
| `p1`         | Lead Detective only                                      |
| `p2`         | Forensic Partner only                                    |
| `shared`     | both                                                     |
| `discussion` | both, once the round's `split-puzzle` is solved (evidence only) |

Items appear in their `round` (1–3). Timeline halves with the same `pair` (one `p1`, one `p2`) merge on the
shared board using the text in `merges`. Use `nextDay: true` for events after midnight.

## Challenges

- `secret-pick` — both secretly choose a suspect, revealed together.
- `explain` — the `explainer` describes one of their private clues; the partner picks its meaning.
- `split-puzzle` — each player reads half (`p1Text` / `p2Text`), both must agree on the answer.
- `defend` — each argues one suspect's innocence for `seconds`.
