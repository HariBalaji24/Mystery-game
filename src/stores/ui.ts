import { create } from "zustand";
import { persist } from "zustand/middleware";

export type Tab = "case" | "evidence" | "suspects" | "timeline" | "notebook";

/** Temporary, per-device UI state. Game state lives on the server. */
export const useUi = create<{
  tab: Tab;
  setTab: (t: Tab) => void;
  sound: boolean;
  toggleSound: () => void;
}>()(
  persist(
    (set) => ({
      tab: "case",
      setTab: (tab) => set({ tab }),
      sound: true,
      toggleSound: () => set((s) => ({ sound: !s.sound })),
    }),
    { name: "mystery-ui", partialize: (s) => ({ sound: s.sound }) },
  ),
);
