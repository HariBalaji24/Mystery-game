import { expect, test, type Page } from "@playwright/test";

let afterAll = () => {};
test.afterEach(() => afterAll());

const tab = (p: Page, name: string) => p.getByRole("navigation", { name: "Investigation" }).getByRole("button", { name });
const both = (a: Page, b: Page, fn: (p: Page) => Promise<unknown>) => Promise.all([fn(a), fn(b)]);

test("two phones solve Death on the Midnight Express", async ({ browser }) => {
  const ctxA = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const ctxB = await browser.newContext({ viewport: { width: 360, height: 740 } });
  const a = await ctxA.newPage(), b = await ctxB.newPage();
  const errors: string[] = [];
  for (const p of [a, b]) p.on("pageerror", (e) => errors.push(e.message));
  test.info().attach("errors", { body: "" });
  afterAll = () => expect(errors).toEqual([]);

  // Create and join
  await a.goto("/play");
  await a.getByLabel("Your detective name").fill("Ada");
  await a.getByRole("button", { name: "Create room" }).click();
  await a.waitForURL(/\/r\/[A-Z0-9]{6}$/);
  const code = a.url().split("/").pop()!;
  await b.goto("/play");
  await b.getByLabel("Your detective name").fill("Ben");
  await b.getByLabel("Enter their room code").fill("XYZ");
  await b.getByRole("button", { name: "Join room" }).click();
  await expect(b.getByText(/Room codes are six letters/)).toBeVisible();
  await b.getByLabel("Enter their room code").fill(code);
  await b.getByRole("button", { name: "Join room" }).click();
  await b.waitForURL(new RegExp(`/r/${code}$`));
  await expect(a.getByText("Ben joined the room")).toBeVisible();

  // Lobby: pick a case, both ready
  await a.getByRole("button", { name: /Death on the Midnight Express/ }).click();
  await expect(b.getByRole("button", { name: /Death on the Midnight Express/ })).toHaveAttribute("aria-pressed", "true");
  await b.screenshot({ path: "test-results/lobby.png", fullPage: true });
  await both(a, b, (p) => p.getByRole("button", { name: "Ready", exact: true }).click());

  // Briefing
  await both(a, b, async (p) => {
    await p.getByRole("button", { name: "Skip" }).click();
    await p.getByRole("button", { name: "Ready to investigate" }).click();
  });
  await expect(a.getByText(/Round I —/)).toBeVisible();

  // Privacy: each phone sees only its own private clues
  await both(a, b, (p) => tab(p, "Evidence").click());
  await expect(a.getByRole("heading", { name: "Conductor's notebook" })).toBeVisible();
  await expect(a.getByText("Cocoa analysis")).toHaveCount(0);
  await expect(b.getByRole("heading", { name: "Cocoa analysis" })).toBeVisible();
  await expect(b.getByText("Conductor's notebook")).toHaveCount(0);
  await a.getByRole("button", { name: /Conductor's notebook/ }).click();
  await expect(a.getByText(/forged signatures in Venice/)).toBeVisible();
  await a.screenshot({ path: "test-results/evidence.png" });
  await expect(b.getByText("Ada has discovered a clue")).toBeVisible();

  // Shared timeline
  await tab(a, "Timeline").click();
  await a.getByRole("listitem").filter({ hasText: "Vivienne leaves the dining car" }).getByRole("button", { name: "Add" }).click();
  await tab(b, "Timeline").click();
  await expect(b.getByText(/From your partner/).first()).toBeVisible();
  await b.screenshot({ path: "test-results/timeline.png" });
  await expect(b.getByText("Vivienne leaves the dining car without her green scarf.")).toBeVisible();

  const roundDone = (n: string) => both(a, b, async (p) => {
    await tab(p, "Case").click();
    await p.getByRole("button", { name: `Mark round ${n} complete` }).click();
  });
  const sealBoth = (option: string) => both(a, b, async (p) => {
    await p.getByRole("radio", { name: option }).click();
    await p.getByRole("button", { name: "Seal my answer" }).click();
  });
  const cont = () => both(a, b, (p) => p.getByRole("button", { name: "Continue" }).click());

  await roundDone("I");
  // Explain challenge: Forensic Partner (b) explains, Lead (a) answers
  await b.getByRole("button", { name: "I've explained it" }).click();
  await a.getByRole("radio", { name: "Most of a bottle of his own medicine went into one drink" }).click();
  await a.getByRole("button", { name: "Seal my answer" }).click();
  await expect(a.getByText("Deduction confirmed")).toBeVisible();
  await cont();
  // Secret pick: hidden until both answer
  await a.getByRole("radio", { name: /Clara Wynn/ }).click();
  await a.getByRole("button", { name: "Seal my answer" }).click();
  await expect(b.getByText("Your partner has answered.")).toBeVisible();
  await expect(b.getByText("Clara Wynn — Private secretary")).toBeVisible(); // the option list, not a reveal
  await b.getByRole("radio", { name: /Vivienne Hale/ }).click();
  await b.getByRole("button", { name: "Seal my answer" }).click();
  await expect(a.getByText("Different suspects!")).toBeVisible();
  await cont();

  await roundDone("II");
  await sealBoth("Exposing someone close who forged his signature");
  await expect(b.getByText("A new shared clue is in your evidence file.")).toBeVisible();
  await cont();

  await roundDone("III");
  await both(a, b, (p) => p.getByRole("button", { name: "I've made my case" }).click());
  await cont();

  // Accusation
  await both(a, b, async (p) => {
    await p.getByRole("radio", { name: "Clara Wynn" }).click();
    await p.getByRole("radio", { name: "To stop him exposing the forged signatures" }).click();
    await p.getByRole("radio", { name: "Most of his own heart tonic, stirred into a late cocoa" }).click();
    await p.getByRole("radio", { name: "Dining-car chit" }).click();
    await p.getByRole("button", { name: "Seal my theory" }).click();
  });
  await expect(a.getByText("You agree on every point.")).toBeVisible();
  await a.screenshot({ path: "test-results/accuse.png", fullPage: true });
  await expect(b.getByText("You agree on every point.")).toBeVisible();
  await both(a, b, async (p) => {
    const seal = p.getByRole("button", { name: "Hold for two seconds to submit your joint accusation" });
    await seal.scrollIntoViewIfNeeded();
    await seal.hover();
    await p.mouse.down();
    await p.waitForTimeout(2300);
    await p.mouse.up();
  });

  // Reveal + scorecard
  await expect(a.getByRole("heading", { name: "The culprit" })).toBeVisible({ timeout: 15_000 });
  await expect(a.getByText("Clara Wynn").first()).toBeVisible();
  await a.getByRole("button", { name: "Skip" }).click();
  await expect(a.getByRole("heading", { name: "Case closed" })).toBeVisible();
  await expect(a.getByText(/Detective Duo|Perfect Partners|Clever Investigators|Curious Accomplices/).first()).toBeVisible();
  await a.screenshot({ path: "test-results/scorecard.png", fullPage: true });
});

test("invalid and expired room codes are friendly", async ({ page }) => {
  await page.goto("/r/ZZZZZZ");
  await expect(page.getByRole("heading", { name: "This room has expired" })).toBeVisible();
  await page.goto("/r/abc");
  await expect(page.getByRole("heading", { name: "That code doesn't look right" })).toBeVisible();
});
