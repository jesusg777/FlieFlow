import { readdirSync, statSync } from "fs";
import path from "path";

export interface FileNode {
  name: string;
  path: string;
  isDir: boolean;
  size: number;
  ext: string;
  children?: FileNode[];
  lastModified: number;
  fileCount?: number;
  dirCount?: number;
}

export interface ScanProgress {
  type: "progress";
  scanned: number;
  current: string;
}

export interface ScanResult {
  type: "done";
  tree: FileNode;
  stats: ScanStats;
  duplicates: DuplicateGroup[];
}

export interface ScanStats {
  totalSize: number;
  totalFiles: number;
  totalDirs: number;
  byExtension: Record<string, { count: number; size: number }>;
  top10Largest: Array<{ path: string; name: string; size: number; ext: string }>;
  avgFileSize: number;
}

export interface DuplicateGroup {
  name: string;
  size: number;
  count: number;
  wastedBytes: number;
  paths: string[];
}

const SKIP_DIRS = new Set([
  "node_modules", ".git", ".svn", "__pycache__", ".cache",
  "dist", "build", ".next", "target", "vendor", "Thumbs.db",
  "$RECYCLE.BIN", "System Volume Information", "Windows",
]);

let scannedCount = 0;

export async function scanDirectory(
  dirPath: string,
  onProgress?: (p: ScanProgress) => void
): Promise<ScanResult> {
  scannedCount = 0;
  const allFiles: FileNode[] = [];

  const tree = scanRecursive(dirPath, null, allFiles, onProgress);

  const stats = buildStats(allFiles);
  const duplicates = findDuplicates(allFiles);

  return {
    type: "done",
    tree,
    stats,
    duplicates,
  };
}

function scanRecursive(
  dirPath: string,
  parent: string | null,
  allFiles: FileNode[],
  onProgress?: (p: ScanProgress) => void
): FileNode {
  const name = path.basename(dirPath) || dirPath;
  const node: FileNode = {
    name,
    path: dirPath,
    isDir: true,
    size: 0,
    ext: "",
    children: [],
    lastModified: 0,
    fileCount: 0,
    dirCount: 0,
  };

  let entries: string[] = [];
  try {
    entries = readdirSync(dirPath);
  } catch {
    return node;
  }

  for (const entry of entries) {
    if (SKIP_DIRS.has(entry)) continue;
    const fullPath = path.join(dirPath, entry);

    let stat;
    try {
      stat = statSync(fullPath);
    } catch {
      continue;
    }

    if (stat.isDirectory()) {
      const child = scanRecursive(fullPath, dirPath, allFiles, onProgress);
      node.children!.push(child);
      node.size += child.size;
      node.fileCount! += child.fileCount!;
      node.dirCount! += 1 + child.dirCount!;
    } else if (stat.isFile()) {
      const ext = path.extname(entry).replace(".", "").toLowerCase();
      const fileNode: FileNode = {
        name: entry,
        path: fullPath,
        isDir: false,
        size: stat.size,
        ext,
        lastModified: stat.mtimeMs,
      };
      node.children!.push(fileNode);
      node.size += stat.size;
      node.fileCount! += 1;
      allFiles.push(fileNode);

      scannedCount++;
      if (scannedCount % 200 === 0 && onProgress) {
        onProgress({ type: "progress", scanned: scannedCount, current: fullPath });
      }
    }
  }

  node.lastModified = Date.now();
  return node;
}

function buildStats(files: FileNode[]): ScanStats {
  const byExtension: Record<string, { count: number; size: number }> = {};
  let totalSize = 0;

  for (const f of files) {
    totalSize += f.size;
    const ext = f.ext || "(sin extensión)";
    if (!byExtension[ext]) byExtension[ext] = { count: 0, size: 0 };
    byExtension[ext].count++;
    byExtension[ext].size += f.size;
  }

  const top10Largest = [...files]
    .sort((a, b) => b.size - a.size)
    .slice(0, 10)
    .map((f) => ({ path: f.path, name: f.name, size: f.size, ext: f.ext }));

  return {
    totalSize,
    totalFiles: files.length,
    totalDirs: 0,
    byExtension,
    top10Largest,
    avgFileSize: files.length ? Math.round(totalSize / files.length) : 0,
  };
}

function findDuplicates(files: FileNode[]): DuplicateGroup[] {
  const groups: Record<string, FileNode[]> = {};

  for (const f of files) {
    if (f.size === 0) continue;
    const key = `${f.name}|${f.size}`;
    if (!groups[key]) groups[key] = [];
    groups[key].push(f);
  }

  return Object.values(groups)
    .filter((g) => g.length > 1)
    .map((g) => ({
      name: g[0].name,
      size: g[0].size,
      count: g.length,
      wastedBytes: g[0].size * (g.length - 1),
      paths: g.map((f) => f.path),
    }))
    .sort((a, b) => b.wastedBytes - a.wastedBytes);
}
