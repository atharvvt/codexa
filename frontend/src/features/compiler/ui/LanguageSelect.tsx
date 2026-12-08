import { ChevronDown } from "lucide-react";
import type { Language } from "@/features/compiler/domain/types";

type Props = {
  languages: Language[];
  value: string;
  onChange: (slug: string) => void;
  disabled?: boolean;
};

export function LanguageSelect({ languages, value, onChange, disabled = false }: Props) {
  return (
    <label className="relative">
      <span className="sr-only">Language</span>
      <select
        className="h-7 max-w-[10rem] appearance-none truncate rounded-md border border-line bg-elevated pl-2.5 pr-7 text-xs text-fg outline-none hover:border-muted/50 focus:border-accent/70 disabled:opacity-60"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        disabled={disabled}
      >
        {languages.map((language) => (
          <option key={language.id} value={language.slug}>
            {language.name}
            {language.version ? ` ${language.version}` : ""}
          </option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted" />
    </label>
  );
}
