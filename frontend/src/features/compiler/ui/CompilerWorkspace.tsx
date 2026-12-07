"use client";

import { useState } from "react";
import { FileCode, Lock, Play } from "lucide-react";
import { useLanguages } from "@/features/compiler/application/useLanguages";
import { useRunCode } from "@/features/compiler/application/useRunCode";
import {
  DEFAULT_SLUG,
  DEFAULT_SOURCES,
  ENTRY_FILE_NAMES,
} from "@/features/compiler/domain/defaults";
import { readsStdin } from "@/features/compiler/domain/stdinHints";
import { ActivityBar } from "@/features/compiler/ui/ActivityBar";
import { CodeEditor } from "@/features/compiler/ui/CodeEditor";
import { Explorer } from "@/features/compiler/ui/Explorer";
import { LanguageSelect } from "@/features/compiler/ui/LanguageSelect";
import { OutputPanel } from "@/features/compiler/ui/OutputPanel";
import { StatusBar, type WorkspaceStatus } from "@/features/compiler/ui/StatusBar";
import { StdinPanel } from "@/features/compiler/ui/StdinPanel";
import { cn } from "@/shared/lib/cn";
import { Button } from "@/shared/ui/Button";
import { ErrorState } from "@/shared/ui/ErrorState";

export type EditorState = {
  slug: string;
  source: string;
};

type Props = {
  initialSlug?: string;
  initialSource?: string;
  lockLanguage?: boolean;
  readOnly?: boolean;
  onSourceChange?: (source: string) => void;
  /** Receives live editor state so callers can save the current buffer. */
  toolbarExtra?: (state: EditorState) => React.ReactNode;
  projectId?: string;
  /** Explorer root label: project name, or "scratch" for the anonymous playground. */
  rootName?: string;
  fileName?: string;
  status?: WorkspaceStatus;
  explorerFooter?: React.ReactNode;
};

export function CompilerWorkspace({
  initialSlug = DEFAULT_SLUG,
  initialSource,
  lockLanguage = false,
  readOnly = false,
  onSourceChange,
  toolbarExtra,
  projectId,
  rootName = "scratch",
  fileName,
  status,
  explorerFooter,
}: Props) {
  const { languages, error: languagesError, isLoading } = useLanguages();
  const { run, result, error: runError, isRunning } = useRunCode();
  const [slug, setSlug] = useState(initialSlug);
  const [source, setSource] = useState(initialSource ?? DEFAULT_SOURCES[initialSlug] ?? "");
  const [stdin, setStdin] = useState("");
  const [lastRunStdin, setLastRunStdin] = useState("");

  const activeFile = fileName ?? ENTRY_FILE_NAMES[slug] ?? "main.txt";
  const language = languages.find((l) => l.slug === slug);
  const languageLabel = language
    ? `${language.name}${language.version ? ` ${language.version}` : ""}`
    : slug;

  function onLanguageChange(next: string) {
    setSlug(next);
    updateSource(DEFAULT_SOURCES[next] ?? "");
  }

  function updateSource(next: string) {
    setSource(next);
    onSourceChange?.(next);
  }

  async function onRun() {
    setLastRunStdin(stdin);
    try {
      await run({
        language_slug: slug,
        source,
        stdin: stdin || undefined,
        project_id: projectId,
      });
    } catch {
      // surfaced through useRunCode
    }
  }

  return (
    <div className="flex min-h-full flex-col md:h-full">
      <div className="flex min-h-0 flex-1">
        <ActivityBar />
        <Explorer rootName={rootName} fileName={activeFile} footer={explorerFooter} />

        <div className="flex min-w-0 flex-1 flex-col gap-2 p-2 md:flex-row">
          <section className="flex h-[60vh] min-w-0 flex-col overflow-hidden rounded-xl border border-line bg-surface md:h-auto md:flex-1">
            <div className="flex h-10 shrink-0 items-center justify-between gap-2 border-b border-line pr-2">
              <div className="flex h-full items-center gap-2 border-r border-line bg-elevated/60 px-3 text-sm text-fg">
                <FileCode className="h-4 w-4 text-accent" />
                <span>{activeFile}</span>
                {readOnly ? <Lock className="h-3 w-3 text-muted" aria-label="Read-only" /> : null}
                {status?.pending ? (
                  <span className="h-1.5 w-1.5 rounded-full bg-accent" aria-label="Saving" />
                ) : null}
              </div>
              <div className="flex items-center gap-1.5">
                <LanguageSelect
                  languages={languages}
                  value={slug}
                  onChange={onLanguageChange}
                  disabled={lockLanguage || isLoading}
                />
                {toolbarExtra?.({ slug, source })}
                <Button
                  size="sm"
                  onClick={onRun}
                  disabled={isRunning || isLoading || !source.trim()}
                  className="min-w-[72px]"
                >
                  <Play className={cn("h-3.5 w-3.5", isRunning && "animate-pulse")} />
                  {isRunning ? "Running" : "Run"}
                </Button>
              </div>
            </div>
            {languagesError ? (
              <div className="p-2">
                <ErrorState description={languagesError} />
              </div>
            ) : null}
            <div className="min-h-0 flex-1">
              <CodeEditor
                language={slug}
                value={source}
                onChange={updateSource}
                readOnly={readOnly}
              />
            </div>
          </section>

          <aside className="flex min-h-0 flex-col gap-2 md:w-[300px] md:shrink-0 lg:w-[360px]">
            <StdinPanel
              value={stdin}
              onChange={setStdin}
              needsInput={!stdin.trim() && readsStdin(slug, source)}
            />
            <OutputPanel
              result={result}
              error={runError}
              isRunning={isRunning}
              ranWithoutInput={!lastRunStdin.trim()}
            />
          </aside>
        </div>
      </div>
      <StatusBar isRunning={isRunning} languageLabel={languageLabel} status={status} />
    </div>
  );
}
