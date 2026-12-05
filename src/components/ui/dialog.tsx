"use client";
import { Dialog as D } from "radix-ui";
import type { ReactNode } from "react";
import { Button } from "./button";

/** Accessible confirmation dialog (focus trap, Esc to close, labelled). */
export function ConfirmDialog(props: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  title: string;
  children: ReactNode;
  confirm: string;
  onConfirm: () => void;
  cancel?: string;
}) {
  return (
    <D.Root open={props.open} onOpenChange={props.onOpenChange}>
      <D.Portal>
        <D.Overlay className="fixed inset-0 z-40 bg-navy/75 backdrop-blur-sm data-[state=open]:animate-[fade_.2s_ease-out]" />
        <D.Content className="glass fixed inset-x-4 bottom-[max(1rem,env(safe-area-inset-bottom))] z-50 mx-auto max-w-md p-6 data-[state=open]:animate-[rise_.25s_var(--ease-soft)] sm:bottom-auto sm:top-1/2 sm:-translate-y-1/2">
          <D.Title className="serif text-2xl text-gold-soft">{props.title}</D.Title>
          <D.Description asChild>
            <div className="mt-2 text-cream/85">{props.children}</div>
          </D.Description>
          <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <D.Close asChild>
              <Button variant="ghost">{props.cancel ?? "Not yet"}</Button>
            </D.Close>
            <Button onClick={() => (props.onConfirm(), props.onOpenChange(false))}>{props.confirm}</Button>
          </div>
        </D.Content>
      </D.Portal>
    </D.Root>
  );
}
