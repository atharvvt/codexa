import { cn } from "@/shared/lib/cn";

type Props = {
  /** Logical placement for future AdSense slot mapping. */
  slot?: "home" | "language" | "app" | "dashboard";
  className?: string;
};

/**
 * Reserved advertisement region outside the editor.
 * Shows a labeled placeholder until NEXT_PUBLIC_ADSENSE_CLIENT_ID is configured.
 */
export function AdBanner({ slot = "home", className }: Props) {
  const clientId = process.env.NEXT_PUBLIC_ADSENSE_CLIENT_ID?.trim();

  return (
    <aside
      aria-label="Advertisement"
      data-ad-slot={slot}
      className={cn(
        "flex min-h-[90px] w-full items-center justify-center rounded-lg border border-dashed border-line bg-surface/60 px-3 py-4 text-center",
        className,
      )}
    >
      {clientId ? (
        <p className="text-xs text-muted">
          Advertisement slot ready ({slot}). Wire AdSense unit for client {clientId.slice(0, 12)}…
        </p>
      ) : (
        <p className="text-xs uppercase tracking-wider text-muted">Advertisement</p>
      )}
    </aside>
  );
}
