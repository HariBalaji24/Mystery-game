import { Suspense } from "react";
import { RoomScreen, Splash } from "@/components/room/RoomScreen";

export const metadata = { title: "Investigation" };

export default function RoomPage({ params }: PageProps<"/r/[code]">) {
  return (
    <Suspense fallback={<Splash />}>
      <RoomScreen params={params} />
    </Suspense>
  );
}
