import Link from "next/link";
import { Terminal } from "lucide-react";

export function Logo() {
  return (
    <Link href="/" className="flex items-center gap-2 font-semibold tracking-tight text-fg">
      <span className="flex h-7 w-7 items-center justify-center rounded-md bg-accent text-accent-fg">
        <Terminal className="h-4 w-4" />
      </span>
      <span className="hidden sm:inline">CodeSpace</span>
    </Link>
  );
}
