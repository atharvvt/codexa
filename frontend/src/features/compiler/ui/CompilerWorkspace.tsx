"use client";

import { useState } from "react";
import { Lock, Play } from "lucide-react";
import { useLanguages } from "@/features/compiler/application/useLanguages";
import { useRunCode } from "@/features/compiler/application/useRunCode";
import {
  DEFAULT_SLUG,
  DEFAULT_SOURCES,
  ENTRY_FILE_NAMES,
} from "@/features/compiler/domain/defaults";
import { readsStdin } from "@/features/compiler/domain/stdinHints";
import { CodeEditor } from "@/features/compiler/ui/CodeEditor";
import { EditorTabs, type EditorTab } from "@/features/compiler/ui/EditorTabs";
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
  /** Controlled editor content (multi-file projects). Omit for the scratch playground. */
  value?: string;
  /** Separate Monaco model per file so undo history does not leak between files. */
  editorKey?: string;
  /** Source sent on Run. Defaults to the editor content; projects pass the entrypoint. */
  runSource?: string;
  /** Full project tree for multi-file Judge0 runs (2+ files). */
  runFiles?: { path: string; content: string }[];
  entryPath?: string;
  lockLanguage?: boolean;
  readOnly?: boolean;
  onSourceChange?: (source: string) => void;
  initialStdin?: string;
  onStdinChange?: (stdin: string) => void;
  /** Receives live editor state so callers can save the current buffer. */
  toolbarExtra?: (state: EditorState) => React.ReactNode;
  projectId?: string;
  /** Explorer root label: project name, or "scratch" for the anonymous playground. */
  rootName?: string;
  fileName?: string;
  tabs?: EditorTab[];
  activeTabId?: string;
  onSelectTab?: (id: string) => void;
  onCloseTab?: (id: string) => void;
  onAddTab?: (name: string) => void;
  /** Replaces the default single-file explorer. */
  explorer?: React.ReactNode;
  status?: WorkspaceStatus;
  explorerFooter?: React.ReactNode;
};

export function CompilerWorkspace({
  initialSlug = DEFAULT_SLUG,
  initialSource,
  value,
  editorKey,
  runSource,
  runFiles,
  entryPath,
  lockLanguage = false,
  readOnly = false,
  onSourceChange,
  initialStdin = "",
  onStdinChange,
  toolbarExtra,
  projectId,
  rootName = "scratch",
  fileName,
  tabs,
  activeTabId,
  onSelectTab,
  onCloseTab,
  onAddTab,
  explorer,
  status,
  explorerFooter,
}: Props) {
  const { languages, error: languagesError, isLoading } = useLanguages();
  const { run, result, error: runError, isRunning } = useRunCode();
  const [slug, setSlug] = useState(initialSlug);
  const [internalSource, setInternalSource] = useState(
    initialSource ?? DEFAULT_SOURCES[initialSlug] ?? "",
  );
  const [stdin, setStdin] = useState(initialStdin);
  const [lastRunStdin, setLastRunStdin] = useState("");

  const source = value ?? internalSource;
  const sourceToRun = runSource ?? source;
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
    if (value === undefined) setInternalSource(next);
    onSourceChange?.(next);
  }

  function updateStdin(next: string) {
    setStdin(next);
    onStdinChange?.(next);
  }

  async function onRun() {
    setLastRunStdin(stdin);
    try {
      await run({
        language_slug: slug,
        source: sourceToRun,
        stdin: stdin || undefined,
        project_id: projectId,
        files: runFiles && runFiles.length >= 2 ? runFiles : undefined,
        entry_path: runFiles && runFiles.length >= 2 ? entryPath : undefined,
      });
    } catch {
      // surfaced through useRunCode
    }
  }

  const editorTabs = tabs ?? [{ id: "main", label: activeFile }];

  return (
    <div className="flex min-h-full flex-col md:h-full">
      <div className="flex min-h-0 flex-1">
        {explorer ?? (
          <Explorer rootName={rootName} fileName={activeFile} footer={explorerFooter} />
        )}

        <div className="flex min-w-0 flex-1 flex-col gap-2 p-2 md:flex-row">
          <section className="flex h-[60vh] min-w-0 flex-col overflow-hidden rounded-xl border border-line bg-surface md:h-auto md:flex-1">
            <div className="flex shrink-0 flex-wrap items-center justify-between gap-x-2 border-b border-line sm:h-10 sm:flex-nowrap sm:pr-2">
              <div className="flex h-10 w-full min-w-0 items-center border-b border-line sm:h-full sm:w-auto sm:border-b-0">
                <EditorTabs
                  tabs={editorTabs}
                  activeId={activeTabId ?? editorTabs[0]?.id}
                  onSelect={onSelectTab}
                  onClose={onCloseTab}
                  onAdd={onAddTab}
                  pending={status?.pending}
                />
                {readOnly ? (
                  <Lock className="ml-2 h-3 w-3 shrink-0 text-muted" aria-label="Read-only" />
                ) : null}
              </div>
              <div className="flex w-full items-center justify-end gap-1.5 px-2 py-1.5 sm:w-auto sm:shrink-0 sm:p-0">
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
                  disabled={isRunning || isLoading || !sourceToRun.trim()}
                  className="min-w-[72px]"
                  title={
                    runFiles && runFiles.length >= 2
                      ? "Runs the project (entrypoint + other files)"
                      : runSource !== undefined
                        ? "Runs the entrypoint file"
                        : undefined
                  }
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
                path={editorKey}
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
              onChange={updateStdin}
              needsInput={!stdin.trim() && readsStdin(slug, sourceToRun)}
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
