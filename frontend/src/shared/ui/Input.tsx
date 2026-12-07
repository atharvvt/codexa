import { cn } from "@/shared/lib/cn";
import type { InputHTMLAttributes } from "react";

type Props = InputHTMLAttributes<HTMLInputElement>;

export function Input({ className, ...props }: Props) {
  return (
    <input
      className={cn(
        "h-9 w-full rounded-md border border-line bg-elevated px-3 text-sm text-fg outline-none placeholder:text-muted/70 focus:border-accent/70",
        className,
      )}
      {...props}
    />
  );
}
