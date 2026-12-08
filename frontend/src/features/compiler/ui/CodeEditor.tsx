"use client";

import Editor, { type BeforeMount } from "@monaco-editor/react";
import { useTheme } from "@/shared/theme/ThemeProvider";
import { Spinner } from "@/shared/ui/Spinner";

type Props = {
  path?: string;
  language: string;
  value: string;
  onChange: (value: string) => void;
  readOnly?: boolean;
};

/** Monaco themes matched to the --surface / --line tokens in globals.css. */
const defineThemes: BeforeMount = (monaco) => {
  monaco.editor.defineTheme("codespace-dark", {
    base: "vs-dark",
    inherit: true,
    rules: [],
    colors: {
      "editor.background": "#111418",
      "editorGutter.background": "#111418",
      "editor.lineHighlightBackground": "#181c22",
      "editor.lineHighlightBorder": "#00000000",
      "editorLineNumber.foreground": "#4b5360",
      "editorLineNumber.activeForeground": "#c5f06b",
      "editorCursor.foreground": "#c5f06b",
    },
  });
  monaco.editor.defineTheme("codespace-light", {
    base: "vs",
    inherit: true,
    rules: [],
    colors: {
      "editor.background": "#ffffff",
      "editor.lineHighlightBackground": "#f4f5f7",
      "editor.lineHighlightBorder": "#00000000",
      "editorLineNumber.foreground": "#a0a7b1",
    },
  });
};

export function CodeEditor({ path, language, value, onChange, readOnly = false }: Props) {
  const { theme } = useTheme();
  return (
    <Editor
      height="100%"
      path={path}
      beforeMount={defineThemes}
      theme={theme === "dark" ? "codespace-dark" : "codespace-light"}
      language={language}
      value={value}
      onChange={(next) => onChange(next ?? "")}
      loading={<Spinner className="h-5 w-5" />}
      options={{
        minimap: { enabled: false },
        fontSize: 14,
        fontFamily: "var(--font-geist-mono), ui-monospace, monospace",
        lineHeight: 22,
        padding: { top: 12 },
        automaticLayout: true,
        readOnly,
        scrollBeyondLastLine: false,
        renderLineHighlight: "all",
      }}
    />
  );
}
