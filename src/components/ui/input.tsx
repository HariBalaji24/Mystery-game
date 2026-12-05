import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

const base =
  "w-full rounded-2xl border border-gold/25 bg-navy/70 px-4 text-base text-cream placeholder:text-slate focus-visible:border-gold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold/40 aria-[invalid=true]:border-evidence";

export const Input = ({ className, ...p }: ComponentProps<"input">) => <input className={cn(base, "min-h-12", className)} {...p} />;
export const Textarea = ({ className, ...p }: ComponentProps<"textarea">) => <textarea className={cn(base, "min-h-24 py-3", className)} {...p} />;
