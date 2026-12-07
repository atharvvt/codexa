import { looksLikeMissingInput } from "@/features/compiler/domain/stdinHints";
import type { RunResult } from "@/features/compiler/domain/types";
import { Panel } from "@/features/compiler/ui/Panel";
import { cn } from "@/shared/lib/cn";

type Props = {
  result: RunResult | null;
  error: string | null;
  isRunning: boolean;
  /** Stdin sent with the last run was empty. */
  ranWithoutInput?: boolean;
};

export function OutputPanel({ result, error, isRunning, ranWithoutInput = false }: Props) {
  const showInputHint =
    !isRunning && ranWithoutInput && looksLikeMissingInput(result?.stderr ?? null);

  const meta = result
    ? [
        result.execution_time != null ? `${result.execution_time}s` : null,
        result.memory_kb != null ? `${result.memory_kb} KB` : null,
      ]
        .filter(Boolean)
        .join(" · ")
    : null;

  let body: React.ReactNode = (
    <span className="text-muted/70">$ Press Run to execute your code.</span>
  );
  if (isRunning) {
    body = <span className="animate-pulse text-muted">$ Running in sandbox…</span>;
  } else if (error) {
    body = <span className="text-danger">{error}</span>;
  } else if (result) {
    body = (
      <>
        {result.stdout ? <span>{result.stdout}</span> : null}
        {result.stderr ? <span className="text-danger">{result.stderr}</span> : null}
        {!result.stdout && !result.stderr ? (
          <span className="text-muted">(no output)</span>
        ) : null}
      </>
    );
  }

  const ok = result?.status === "completed";

  return (
    <Panel
      title="Output"
      className="min-h-56 flex-1"
      actions={
        result ? (
          <span className="flex items-center gap-2 text-xs">
            <span
              className={cn(
                "rounded-full px-2 py-0.5 font-medium",
                ok ? "bg-success/15 text-success" : "bg-danger/15 text-danger",
              )}
            >
              {result.status}
            </span>
            {meta ? <span className="text-muted">{meta}</span> : null}
          </span>
        ) : null
      }
    >
      <div className="flex h-full flex-col">
        {showInputHint ? (
          <div className="m-2 mb-0 rounded-lg border border-accent/30 bg-accent/10 p-2.5 text-xs text-fg">
            <p className="font-medium">Your program asked for input, but the Input box was empty.</p>
            <p className="mt-1 text-muted">
              Code runs in a sandbox, not an interactive terminal. Type the values into{" "}
              <span className="text-fg">Input</span> (one per line), then press Run again.
            </p>
          </div>
        ) : null}
        <pre className="min-h-0 flex-1 overflow-auto whitespace-pre-wrap p-3 font-mono text-sm leading-relaxed text-fg">
          {body}
        </pre>
      </div>
    </Panel>
  );
}
