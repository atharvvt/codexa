import type { ProjectFile } from "@/features/projects/domain/types";

export type TreeFile = { kind: "file"; name: string; file: ProjectFile };
export type TreeDir = { kind: "dir"; name: string; path: string; children: TreeNode[] };
export type TreeNode = TreeFile | TreeDir;

type MutableDir = {
  kind: "dir";
  name: string;
  path: string;
  children: Map<string, MutableDir | TreeFile>;
};

/** Build a nested folder tree from flat `file_path` values (`apps/views.py`). */
export function buildFileTree(files: ProjectFile[]): TreeNode[] {
  const root: MutableDir = { kind: "dir", name: "", path: "", children: new Map() };

  for (const file of files) {
    const parts = file.file_path.split("/").filter(Boolean);
    if (parts.length === 0) continue;

    let node = root;
    for (let i = 0; i < parts.length - 1; i++) {
      const part = parts[i]!;
      const dirPath = parts.slice(0, i + 1).join("/");
      let child = node.children.get(part);
      if (!child || child.kind !== "dir") {
        child = { kind: "dir", name: part, path: dirPath, children: new Map() };
        node.children.set(part, child);
      }
      node = child;
    }

    const fileName = parts[parts.length - 1]!;
    node.children.set(`file:${file.id}`, { kind: "file", name: fileName, file });
  }

  return freeze(root);
}

function freeze(dir: MutableDir): TreeNode[] {
  const nodes = [...dir.children.values()];
  nodes.sort((a, b) => {
    if (a.kind !== b.kind) return a.kind === "dir" ? -1 : 1;
    return a.name.localeCompare(b.name, undefined, { sensitivity: "base" });
  });
  return nodes.map((n) =>
    n.kind === "dir"
      ? { kind: "dir", name: n.name, path: n.path, children: freeze(n) }
      : n,
  );
}

export function basename(path: string): string {
  const parts = path.split("/").filter(Boolean);
  return parts[parts.length - 1] ?? path;
}

export function dirname(path: string): string {
  const parts = path.split("/").filter(Boolean);
  return parts.slice(0, -1).join("/");
}

/** Tab label: basename, or full path when the basename is not unique. */
export function tabLabel(file: ProjectFile, all: ProjectFile[]): string {
  const base = basename(file.file_path) || file.file_name;
  const duplicates = all.filter((f) => (basename(f.file_path) || f.file_name) === base).length > 1;
  return duplicates ? file.file_path : base;
}

/** Collect folder paths that contain the active file (for auto-expand). */
export function ancestorDirs(filePath: string): string[] {
  const parts = filePath.split("/").filter(Boolean);
  const dirs: string[] = [];
  for (let i = 0; i < parts.length - 1; i++) {
    dirs.push(parts.slice(0, i + 1).join("/"));
  }
  return dirs;
}
