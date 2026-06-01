import { create } from "zustand";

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

export interface ScanResult {
  tree: FileNode;
  stats: ScanStats;
  duplicates: DuplicateGroup[];
}

interface AppState {
  // Scan state
  scanResult: ScanResult | null;
  scanning: boolean;
  scanProgress: { scanned: number; current: string } | null;
  scanError: string | null;

  // Navigation
  currentNode: FileNode | null;
  pathStack: FileNode[];
  selectedNode: FileNode | null;

  // UI
  activeTab: "map" | "stats" | "duplicates";
  inputPath: string;
  favorites: Array<{ id: number; path: string; label: string }>;
  drives: string[];
  history: Array<{ id: number; path: string; scanned_at: number; total_size: number; total_files: number }>;

  // WS
  wsConnected: boolean;

  // Actions
  setScanResult: (r: ScanResult) => void;
  setScanning: (v: boolean) => void;
  setScanProgress: (p: { scanned: number; current: string } | null) => void;
  setScanError: (e: string | null) => void;
  setCurrentNode: (n: FileNode) => void;
  pushPath: (n: FileNode) => void;
  jumpToPath: (idx: number) => void;
  setSelectedNode: (n: FileNode | null) => void;
  setActiveTab: (t: "map" | "stats" | "duplicates") => void;
  setInputPath: (p: string) => void;
  setFavorites: (f: Array<{ id: number; path: string; label: string }>) => void;
  setDrives: (d: string[]) => void;
  setHistory: (h: any[]) => void;
  setWsConnected: (v: boolean) => void;
}

export const useStore = create<AppState>((set) => ({
  scanResult: null,
  scanning: false,
  scanProgress: null,
  scanError: null,
  currentNode: null,
  pathStack: [],
  selectedNode: null,
  activeTab: "map",
  inputPath: "",
  favorites: [],
  drives: [],
  history: [],
  wsConnected: false,

  setScanResult: (r) =>
    set({ scanResult: r, currentNode: r.tree, pathStack: [r.tree], selectedNode: null }),
  setScanning: (v) => set({ scanning: v }),
  setScanProgress: (p) => set({ scanProgress: p }),
  setScanError: (e) => set({ scanError: e }),
  setCurrentNode: (n) => set({ currentNode: n }),
  pushPath: (n) =>
    set((s) => ({ pathStack: [...s.pathStack, n], currentNode: n, selectedNode: null })),
  jumpToPath: (idx) =>
    set((s) => ({
      pathStack: s.pathStack.slice(0, idx + 1),
      currentNode: s.pathStack[idx],
      selectedNode: null,
    })),
  setSelectedNode: (n) => set({ selectedNode: n }),
  setActiveTab: (t) => set({ activeTab: t }),
  setInputPath: (p) => set({ inputPath: p }),
  setFavorites: (f) => set({ favorites: f }),
  setDrives: (d) => set({ drives: d }),
  setHistory: (h) => set({ history: h }),
  setWsConnected: (v) => set({ wsConnected: v }),
}));
