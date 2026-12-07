import { Panel } from "@/features/compiler/ui/Panel";

type Props = {
  value: string;
  onChange: (value: string) => void;
  /** Source reads stdin but the box is empty. */
  needsInput?: boolean;
};

export function StdinPanel({ value, onChange, needsInput = false }: Props) {
  return (
    <Panel
      title="Input"
      className="h-40 shrink-0"
      actions={
        needsInput ? (
          <span className="text-[11px] text-accent">Your code reads input — type it here</span>
        ) : null
      }
    >
      <textarea
        aria-label="Standard input"
        className="h-full w-full resize-none bg-transparent p-3 font-mono text-sm text-fg outline-none placeholder:text-muted/60"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={
          needsInput
            ? "e.g. Atharv\n(one value per line, entered before you press Run)"
            : "stdin (optional)"
        }
        spellCheck={false}
      />
    </Panel>
  );
}
