import { ChevronDown, FileCode, Folder } from "lucide-react";

type Props = {
  rootName: string;
  fileName: string;
  footer?: React.ReactNode;
};

export function Explorer({ rootName, fileName, footer }: Props) {
  return (
    <aside className="hidden w-56 shrink-0 flex-col border-r border-line bg-surface xl:flex">
      <div className="flex h-10 items-center px-3 text-xs font-medium uppercase tracking-wider text-muted">
        Explorer
      </div>
      <div className="flex-1 overflow-y-auto px-1.5 text-sm">
        <div className="flex items-center gap-1.5 rounded-md px-1.5 py-1 text-fg">
          <ChevronDown className="h-3.5 w-3.5 text-muted" />
          <Folder className="h-4 w-4 text-muted" />
          <span className="truncate">{rootName}</span>
        </div>
        <div className="ml-5 flex items-center gap-1.5 rounded-md bg-accent/10 px-1.5 py-1 text-fg">
          <FileCode className="h-4 w-4 text-accent" />
          <span className="truncate">{fileName}</span>
        </div>
      </div>
      {footer ? <div className="border-t border-line p-2">{footer}</div> : null}
    </aside>
  );
}
