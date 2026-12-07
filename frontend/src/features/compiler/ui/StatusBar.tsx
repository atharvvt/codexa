import { cn } from "@/shared/lib/cn";

export type WorkspaceStatus = {
  label: string;
  tone?: "muted" | "success" | "danger";
  /** Shows a dot on the file tab while a save is in flight. */
  pending?: boolean;
};

type Props = {
  isRunning: boolean;
  languageLabel: string;
  status?: WorkspaceStatus;
};

export function StatusBar({ isRunning, languageLabel, status }: Props) {
  return (
    <footer className="flex h-7 shrink-0 items-center justify-between gap-4 border-t border-line bg-surface px-3 text-[11px] text-muted">
      <div className="flex items-center gap-3">
        <span className="flex items-center gap-1.5">
          <span
            className={cn(
              "h-1.5 w-1.5 rounded-full",
              isRunning ? "animate-pulse bg-accent" : "bg-success",
            )}
          />
          {isRunning ? "Running" : "Sandbox ready"}
        </span>
        <span className="hidden sm:inline">{languageLabel}</span>
      </div>
      <div className="flex items-center gap-3">
        {status ? (
          <span
            className={cn(
              status.tone === "danger" && "text-danger",
              status.tone === "success" && "text-success",
            )}
          >
            {status.label}
          </span>
        ) : null}
        <span className="hidden sm:inline">UTF-8</span>
        <span className="hidden sm:inline">Judge0</span>
      </div>
    </footer>
  );
}
