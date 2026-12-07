const READS_INPUT: Record<string, RegExp> = {
  python: /\binput\s*\(|sys\.stdin/,
  javascript: /process\.stdin|readline|require\(["']fs["']\)/,
  java: /\bScanner\b|BufferedReader|System\.in/,
  c: /\b(scanf|getchar|fgets|getline)\s*\(/,
  cpp: /\bcin\s*>>|\bgetline\s*\(|\bscanf\s*\(/,
  go: /fmt\.Scan|bufio\.NewReader\(os\.Stdin\)|bufio\.NewScanner\(os\.Stdin\)/,
};

/** Runtime errors that usually mean the program asked for more input than stdin had. */
const EOF_ERRORS =
  /EOFError|NoSuchElementException|EOF when reading|unexpected EOF|Cannot read properties of (undefined|null)/;

export function readsStdin(slug: string, source: string): boolean {
  return READS_INPUT[slug]?.test(source) ?? false;
}

export function looksLikeMissingInput(stderr: string | null): boolean {
  return Boolean(stderr && EOF_ERRORS.test(stderr));
}
