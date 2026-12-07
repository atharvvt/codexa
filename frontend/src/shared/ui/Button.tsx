import { cn } from "@/shared/lib/cn";
import type { ButtonHTMLAttributes } from "react";

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "ghost" | "danger";
  size?: "sm" | "md" | "icon";
};

export function Button({
  className,
  variant = "primary",
  size = "md",
  type = "button",
  ...props
}: Props) {
  return (
    <button
      type={type}
      className={cn(
        "inline-flex items-center justify-center gap-1.5 rounded-md font-medium transition-colors disabled:pointer-events-none disabled:opacity-50",
        size === "md" && "h-9 px-3.5 text-sm",
        size === "sm" && "h-7 px-2.5 text-xs",
        size === "icon" && "h-8 w-8",
        variant === "primary" && "bg-accent text-accent-fg hover:bg-accent/85",
        variant === "secondary" &&
          "border border-line bg-elevated text-fg hover:border-muted/50 hover:bg-line/60",
        variant === "ghost" && "text-muted hover:bg-elevated hover:text-fg",
        variant === "danger" && "text-danger hover:bg-danger/10",
        className,
      )}
      {...props}
    />
  );
}
