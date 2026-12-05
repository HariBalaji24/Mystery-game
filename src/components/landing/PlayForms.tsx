"use client";
import { DoorOpen, KeyRound } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { api, ApiError } from "@/multiplayer/client";
import { CODE_RE, LIVE } from "@/multiplayer/config";

export function PlayForms() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState<"" | "create" | "join">("");
  const [err, setErr] = useState<{ where: "create" | "join"; msg: string } | null>(null);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- localStorage is only readable after hydration
  useEffect(() => setName(localStorage.getItem("mystery-name") ?? ""), []);
  const clean = code.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6);

  const create = async () => {
    if (!name.trim()) return setErr({ where: "create", msg: "Add your detective name first." });
    setBusy("create");
    setErr(null);
    try {
      localStorage.setItem("mystery-name", name.trim());
      const { code } = await api<{ code: string }>("/api/rooms", { name: name.trim() });
      router.push(`/r/${code}`);
    } catch (e) {
      setErr({ where: "create", msg: e instanceof ApiError ? e.message : "No connection — check your internet and try again." });
      setBusy("");
    }
  };
  const join = async () => {
    if (!CODE_RE.test(clean)) return setErr({ where: "join", msg: "Room codes are six letters and numbers (no 0, O, 1 or I)." });
    if (!name.trim()) return setErr({ where: "join", msg: "Add your detective name first." });
    setBusy("join");
    setErr(null);
    try {
      localStorage.setItem("mystery-name", name.trim());
      await api(`/api/rooms/${clean}`, { op: "join", name: name.trim() });
      router.push(`/r/${clean}`);
    } catch (e) {
      const msg = e instanceof ApiError
        ? e.code === "full" ? "That room already has two detectives." : e.status === 404 ? "No room with that code — it may have expired. Check the code with your partner." : e.message
        : "No connection — check your internet and try again.";
      setErr({ where: "join", msg });
      setBusy("");
    }
  };

  return (
    <main className="pt-safe mx-auto grid min-h-dvh max-w-3xl content-center gap-5 px-4 pb-10">
      <Link href="/" className="serif text-xl text-gold-soft">← Two of a Kind</Link>
      <h1 className="text-5xl">Begin an investigation</h1>
      {!LIVE && <p className="glass p-4 text-[15px] text-cream/85">Demo mode: rooms live on this server only. Open a second browser window to play both sides.</p>}
      <div>
        <label htmlFor="name" className="text-[15px] text-cream/85">Your detective name</label>
        <Input id="name" className="mt-2" value={name} onChange={(e) => setName(e.target.value)} maxLength={24} autoComplete="nickname" placeholder="e.g. Ada" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <section className="glass grid content-between gap-4 p-6">
          <div>
            <DoorOpen className="size-8 text-gold" aria-hidden />
            <h2 className="mt-2 text-3xl text-gold-soft">Create a private room</h2>
            <p className="mt-1 text-cream/80">Get a six-character code and a QR code for your partner.</p>
          </div>
          {err?.where === "create" && <p role="alert" className="text-[15px] text-rose">{err.msg}</p>}
          <Button size="lg" onClick={create} disabled={!!busy}>{busy === "create" ? "Opening a room…" : "Create room"}</Button>
        </section>
        <form className="glass grid content-between gap-4 p-6" onSubmit={(e) => (e.preventDefault(), join())}>
          <div>
            <KeyRound className="size-8 text-rose" aria-hidden />
            <h2 className="mt-2 text-3xl text-gold-soft">Join your partner</h2>
            <label htmlFor="code" className="mt-1 block text-cream/80">Enter their room code</label>
            <Input id="code" className="mt-2 text-center font-serif text-3xl uppercase tracking-[0.3em]" value={clean} onChange={(e) => setCode(e.target.value)}
              inputMode="text" autoCapitalize="characters" autoComplete="off" placeholder="ABC234" aria-invalid={err?.where === "join"} />
          </div>
          {err?.where === "join" && <p role="alert" className="text-[15px] text-rose">{err.msg}</p>}
          <Button size="lg" type="submit" variant="secondary" disabled={!!busy}>{busy === "join" ? "Joining…" : "Join room"}</Button>
        </form>
      </div>
    </main>
  );
}
