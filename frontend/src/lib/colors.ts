export const EXT_COLORS: Record<string, string> = {
  // JavaScript / TypeScript
  js: "#F0C419", ts: "#3178C6", jsx: "#61DAFB", tsx: "#61DAFB",
  mjs: "#F0C419", cjs: "#F0C419",
  // Backend languages
  py: "#3572A5", java: "#B07219", cs: "#178600", go: "#00ADD8",
  rb: "#701516", php: "#4F5D95", rs: "#DEA584", cpp: "#F34B7D",
  c: "#555555", kt: "#A97BFF", swift: "#FA7343", dart: "#0075BA",
  lua: "#000080", r: "#276DC3", scala: "#DC322F",
  // Web
  html: "#E34C26", css: "#563D7C", scss: "#C6538C", vue: "#41B883",
  svelte: "#FF3E00", astro: "#FF5D01",
  // Data / Config
  json: "#8bc34a", yaml: "#CB171E", yml: "#CB171E", toml: "#9C4221",
  xml: "#0060AC", csv: "#217346", sql: "#e38c00",
  // Docs
  md: "#083FA1", mdx: "#1B1F24", txt: "#888780", pdf: "#E24B4A",
  doc: "#2B579A", docx: "#2B579A", xls: "#217346", xlsx: "#217346",
  ppt: "#D24726", pptx: "#D24726",
  // Images
  png: "#639922", jpg: "#639922", jpeg: "#639922", gif: "#e040fb",
  svg: "#FFB13B", webp: "#639922", ico: "#639922", bmp: "#639922",
  // Media
  mp4: "#BA7517", mp3: "#BA7517", mov: "#BA7517", avi: "#BA7517",
  mkv: "#BA7517", wav: "#BA7517", flac: "#BA7517",
  // Archives
  zip: "#888780", gz: "#888780", tar: "#888780", rar: "#888780",
  "7z": "#888780",
  // System / Config
  env: "#A32D2D", sh: "#89E051", bat: "#C1F12E", ps1: "#012456",
  lock: "#666666", gitignore: "#F05032",
};

export const EXT_CATEGORY: Record<string, string> = {
  js: "código", ts: "código", jsx: "código", tsx: "código",
  py: "código", java: "código", cs: "código", go: "código",
  rb: "código", php: "código", rs: "código", cpp: "código",
  c: "código", kt: "código", swift: "código",
  html: "web", css: "web", scss: "web", vue: "web", svelte: "web",
  json: "datos", yaml: "datos", yml: "datos", xml: "datos", csv: "datos", sql: "datos",
  md: "docs", txt: "docs", pdf: "docs", doc: "docs", docx: "docs",
  png: "imagen", jpg: "imagen", jpeg: "imagen", gif: "imagen",
  svg: "imagen", webp: "imagen",
  mp4: "media", mp3: "media", mov: "media", mkv: "media",
  zip: "archivo", gz: "archivo", tar: "archivo", rar: "archivo",
};

export function getExtColor(ext: string): string {
  return EXT_COLORS[ext.toLowerCase()] || "#6b7280";
}

export function getCategory(ext: string): string {
  return EXT_CATEGORY[ext.toLowerCase()] || "otro";
}

export function formatBytes(bytes: number): string {
  if (bytes === 0) return "0 B";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
  return `${(bytes / 1024 / 1024 / 1024).toFixed(2)} GB`;
}

export const CATEGORY_COLORS: Record<string, string> = {
  código: "#7c6ff7",
  web: "#3178C6",
  datos: "#F0C419",
  docs: "#639922",
  imagen: "#41B883",
  media: "#BA7517",
  archivo: "#888780",
  otro: "#4b5563",
};
