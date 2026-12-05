import { cva, type VariantProps } from "class-variance-authority";
import { Slot } from "radix-ui";
import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 rounded-full font-medium transition-[transform,background-color,box-shadow,opacity] active:scale-[.97] disabled:pointer-events-none disabled:opacity-45 select-none [&_svg]:size-5 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        primary: "bg-gold text-navy shadow-[0_0_0_1px_rgb(243_233_210/.25),0_10px_30px_-10px_rgb(200_169_107/.7)] hover:bg-gold-soft",
        secondary: "border border-gold/40 bg-plum/60 text-cream hover:border-gold hover:bg-plum",
        ghost: "text-cream/85 hover:bg-cream/8 hover:text-cream",
        danger: "border border-evidence/60 bg-evidence/20 text-cream hover:bg-evidence/35",
      },
      size: {
        default: "min-h-12 px-6 text-base",
        sm: "min-h-11 px-4 text-[15px]",
        lg: "min-h-14 px-8 text-lg",
        icon: "size-11",
      },
    },
    defaultVariants: { variant: "primary", size: "default" },
  },
);

export function Button({ className, variant, size, asChild, ...props }: ComponentProps<"button"> & VariantProps<typeof buttonVariants> & { asChild?: boolean }) {
  const Comp = asChild ? Slot.Root : "button";
  return <Comp className={cn(buttonVariants({ variant, size }), className)} {...props} />;
}
export { buttonVariants };
