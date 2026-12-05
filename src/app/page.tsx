import { Clock, Lock, MessagesSquare, Search, Smartphone, Users } from "lucide-react";
import Link from "next/link";
import { catalog } from "@/cases";
import { DeskScene } from "@/components/landing/DeskScene";
import { CaseFolder } from "@/components/room/Lobby";
import { Button } from "@/components/ui/button";

const STEPS = [
  { icon: Users, h: "Create a private room", p: "One of you opens a room and shares a six-letter code. No accounts, no downloads." },
  { icon: Search, h: "Investigate separate clues", p: "Each phone shows different evidence. Describe yours aloud — your partner can't see it." },
  { icon: MessagesSquare, h: "Solve the case together", p: "Compare theories, argue it out, then hold the seal together to accuse." },
];

const FAQ = [
  ["Do we both need the website open?", "Yes — each of you plays on your own phone. One creates a room, the other joins with the code or QR code."],
  ["Is it scary?", "No. These are cosy, elegant whodunits: no gore, no jump scares. Deaths happen off the page."],
  ["Can one of us solve it alone?", "Not fairly. Each detective holds clues the other needs, and every case is checked so both of you contribute something essential."],
  ["What if my connection drops?", "Just reopen the page. You'll rejoin the same room as the same detective, and the game picks up where you left off."],
  ["What if we get stuck?", "Ask for a hint together — a gentle nudge first, then stronger leads. Each costs a few points, nothing more."],
  ["Do we need to sign up?", "No. You get an anonymous identity on your device, so there is nothing to register."],
];

export default function Home() {
  const cases = catalog();
  return (
    <main className="overflow-x-clip">
      <section className="pt-safe mx-auto grid min-h-[92dvh] max-w-6xl items-center gap-8 px-5 py-10 lg:grid-cols-2">
        <div>
          <p className="text-rose">A date-night mystery for two phones</p>
          <h1 className="mt-3 text-[clamp(52px,12vw,96px)] leading-[0.95] text-cream">Two of a Kind</h1>
          <p className="serif mt-4 text-[clamp(24px,5vw,34px)] italic text-gold-soft">Two detectives. Two sets of clues. One truth.</p>
          <p className="mt-4 max-w-md text-cream/80">Sit across from each other, open the case on your own phones, and talk your way to the culprit in about fifteen minutes.</p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Button size="lg" asChild><Link href="/play">Begin an Investigation</Link></Button>
            <Button size="lg" variant="ghost" asChild><Link href="#how">How it works</Link></Button>
          </div>
        </div>
        <DeskScene />
      </section>

      <section id="how" className="mx-auto max-w-6xl px-5 py-14">
        <h2 className="text-4xl">Three steps to the truth</h2>
        <ol className="mt-6 grid gap-4 md:grid-cols-3">
          {STEPS.map(({ icon: I, h, p }, i) => (
            <li key={h} className="glass p-6">
              <span className="seal size-12 font-serif text-xl font-bold">{i + 1}</span>
              <h3 className="mt-4 flex items-center gap-2 text-2xl text-gold-soft"><I className="size-5" aria-hidden />{h}</h3>
              <p className="mt-2 text-cream/80">{p}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-10">
        <h2 className="text-4xl">Open case files</h2>
        <p className="mt-2 text-cream/75">More folders arrive regularly. Each one is a different puzzle, never a renamed copy.</p>
        <div className="mt-6 grid gap-5 md:grid-cols-3">
          {cases.map((c) => <CaseFolder key={c.id} c={c} />)}
        </div>
      </section>

      <section className="mx-auto grid max-w-6xl gap-6 px-5 py-14 md:grid-cols-2">
        <div className="glass p-7">
          <Smartphone className="size-8 text-gold" aria-hidden />
          <h2 className="mt-3 text-3xl">How two-phone play works</h2>
          <p className="mt-3 text-cream/85">The <b className="text-gold-soft">Lead Detective</b> holds testimony, motives and who-was-where. The <b className="text-rose">Forensic Partner</b> holds the objects, receipts, photographs and reports.</p>
          <p className="mt-3 text-cream/85">Neither of you can crack it alone. Read your clues aloud, merge your halves of a torn letter, line up the timeline and catch the lie together.</p>
        </div>
        <div className="grid gap-6">
          <div className="glass p-7">
            <Clock className="size-8 text-gold" aria-hidden />
            <h2 className="mt-3 text-3xl">10–15 minutes a case</h2>
            <p className="mt-2 text-cream/85">Three rounds of evidence, a few playful couple challenges and a joint accusation. Add an optional shared 15-minute timer for extra tension.</p>
          </div>
          <div className="glass p-7">
            <Lock className="size-8 text-gold" aria-hidden />
            <h2 className="mt-3 text-3xl">Private by design</h2>
            <p className="mt-2 text-cream/85">No sign-up. Your private clues and secret choices are never sent to your partner's phone until the reveal. Inactive rooms are deleted after 24 hours.</p>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-3xl px-5 py-10">
        <h2 className="text-4xl">Questions</h2>
        <div className="mt-5 grid gap-3">
          {FAQ.map(([q, a]) => (
            <details key={q} className="glass p-5">
              <summary className="serif min-h-11 cursor-pointer content-center text-2xl text-gold-soft">{q}</summary>
              <p className="mt-2 text-cream/85">{a}</p>
            </details>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-3xl px-5 py-16 text-center">
        <h2 className="text-[clamp(40px,8vw,64px)]">The lamp is lit.</h2>
        <p className="serif mt-2 text-2xl italic text-gold-soft">Your partner is waiting.</p>
        <Button size="lg" className="mt-7" asChild><Link href="/play">Begin an Investigation</Link></Button>
      </section>
      <footer className="border-t border-gold/15 px-5 py-8 pb-[max(2rem,env(safe-area-inset-bottom))] text-center text-[14px] text-slate">
        Two of a Kind · fictional cases, no real persons
      </footer>
    </main>
  );
}
