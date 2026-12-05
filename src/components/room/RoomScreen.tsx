"use client";
import Link from "next/link";
import { use, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { View } from "@/game-engine/view";
import { ApiError } from "@/multiplayer/client";
import { useAct, useJoin, useOnline, useRoom, useTabGuard } from "@/multiplayer/hooks";
import { Accusation } from "./Accusation";
import { Briefing } from "./Briefing";
import { Game } from "./Game";
import { Lobby } from "./Lobby";
import { Reveal } from "./Reveal";
import { partnerOf, RoomProvider, sfx, type RoomCtx } from "./shared";

export function Splash({ text = "Opening the case file…" }: { text?: string }) {
  return (
    <main className="grid min-h-dvh place-items-center p-6" aria-busy>
      <div className="text-center">
        <span className="seal mx-auto size-16 animate-pulse-ring font-serif text-2xl">II</span>
        <p className="serif mt-5 text-2xl text-gold-soft">{text}</p>
      </div>
    </main>
  );
}

function Notice({ title, children, actions }: { title: string; children: React.ReactNode; actions?: React.ReactNode }) {
  return (
    <main className="grid min-h-dvh place-items-center p-5">
      <div className="glass w-full max-w-md p-6 text-center">
        <span className="seal mx-auto mb-4 size-14 font-serif text-xl">?</span>
        <h1 className="text-3xl text-gold-soft">{title}</h1>
        <div className="mt-3 text-cream/85">{children}</div>
        <div className="mt-6 flex flex-col gap-3">{actions ?? <Button asChild><Link href="/play">Start or join a room</Link></Button>}</div>
      </div>
    </main>
  );
}

function JoinCard({ code, host }: { code: string; host: string }) {
  const join = useJoin(code);
  const [name, setName] = useState("");
  // eslint-disable-next-line react-hooks/set-state-in-effect -- localStorage is only readable after hydration
  useEffect(() => setName(localStorage.getItem("mystery-name") ?? ""), []);
  return (
    <main className="grid min-h-dvh place-items-center p-5">
      <form
        className="glass w-full max-w-md p-6"
        onSubmit={(e) => {
          e.preventDefault();
          localStorage.setItem("mystery-name", name.trim());
          join.mutate(name.trim());
        }}
      >
        <p className="text-rose">Room {code}</p>
        <h1 className="mt-1 text-4xl text-gold-soft">{host} is waiting for a partner</h1>
        <label htmlFor="jn" className="mt-6 block text-[15px] text-cream/85">Your detective name</label>
        <Input id="jn" value={name} onChange={(e) => setName(e.target.value)} maxLength={24} autoComplete="nickname" required className="mt-2" />
        {join.error && <p role="alert" className="mt-3 text-[15px] text-rose">{join.error.message}</p>}
        <Button type="submit" className="mt-5 w-full" disabled={!name.trim() || join.isPending}>
          {join.isPending ? "Joining…" : "Join the investigation"}
        </Button>
      </form>
    </main>
  );
}

/** Watches state changes and announces partner activity without revealing private content. */
function useAnnouncements(v: View | undefined) {
  const prev = useRef<View | undefined>(undefined);
  useEffect(() => {
    const p = prev.current;
    prev.current = v;
    if (!p || !v) return;
    const partner = partnerOf(v.me);
    const pname = v.st.names[partner] ?? "Your partner";
    if (!p.partnerJoined && v.partnerJoined) (toast.success(`${pname} joined the room`), sfx("join"));
    if ((v.st.opened[partner] ?? 0) > (p.st.opened[partner] ?? 0)) toast(`${pname} has discovered a clue`);
    if (v.st.hints.used > p.st.hints.used) (toast("A hint has been revealed"), sfx("reveal"));
    if (v.st.board.order.length > p.st.board.order.length && v.st.board.order.some((id) => !p.st.board.order.includes(id) && !v.case?.timeline.find((t) => t.id === id)?.mine))
      toast(`${pname} added to the shared timeline`);
    if (v.st.notebook.length > p.st.notebook.length && v.st.notebook.at(-1)?.by === partner) toast("Your notes are synchronized");
    if (!p.st.acc.theories && v.st.acc.theories) (toast("Both theories are ready"), sfx("reveal"));
    if (v.st.round > p.st.round || v.st.phase !== p.st.phase) sfx("reveal");
    if (!p.st.ready[partner] && v.st.ready[partner]) toast(`${pname} is ready`);
  }, [v]);
}

export function RoomScreen({ params }: { params: Promise<{ code: string }> }) {
  const code = use(params).code.toUpperCase();
  const room = useRoom(code);
  const act = useAct(code);
  const online = useOnline();
  const { tabState, takeOver } = useTabGuard(code);
  const v = room.data;
  useAnnouncements(v);

  const conn = !online ? "offline" : room.isError && !(room.error instanceof ApiError && room.error.status < 500) || !room.channelOk ? "reconnecting" : "connected";
  const wasDown = useRef(false);
  useEffect(() => {
    if (conn !== "connected") wasDown.current = true;
    else if (wasDown.current) (wasDown.current = false, toast.success("Connection restored"));
  }, [conn]);

  const offset = v?.offset ?? 0;
  const ctx: RoomCtx | null = v?.case || v
    ? {
        v: v!,
        c: v!.case!,
        act: (a) => act.mutate(a),
        busy: act.isPending,
        partner: room.partner,
        setStatus: (status, holding) => room.setPresence({ seat: v!.me, status, holding }),
        offset,
      }
    : null;

  if (tabState === "duplicate" || tabState === "moved")
    return (
      <Notice
        title={tabState === "moved" ? "Continued in another tab" : "Open in another tab"}
        actions={<Button onClick={takeOver}>Use this tab instead</Button>}
      >
        This room is already open on this device. Use one tab so your moves stay in step.
      </Notice>
    );
  if (!v) {
    const e = room.error;
    if (!e) return <Splash />;
    if (e.code === "not-member") return <JoinCard code={code} host={String(e.body?.host ?? "Your partner")} />;
    if (e.code === "full") return <Notice title="This room is full">Two detectives are already on this case. Ask your partner for a fresh code.</Notice>;
    if (e.code === "invalid") return <Notice title="That code doesn't look right">{e.message}</Notice>;
    if (e.status === 404) return <Notice title="This room has expired">Rooms close after 24 hours without activity. Your case history is safe — start a new room.</Notice>;
    if (e.code === "auth") return <Notice title="Couldn't start your session">{e.message}. Check your connection and refresh.</Notice>;
    return <Splash text="Reconnecting to the case file…" />;
  }

  const phase = v.st.phase;
  return (
    <RoomProvider value={ctx!}>
      {phase === "lobby" && <Lobby conn={conn} />}
      {phase === "briefing" && v.case && <Briefing conn={conn} />}
      {(phase === "investigation" || phase === "challenge") && v.case && <Game conn={conn} />}
      {phase === "accusation" && v.case && <Game conn={conn} accusation={<Accusation />} />}
      {phase === "reveal" && v.case && <Reveal />}
    </RoomProvider>
  );
}
