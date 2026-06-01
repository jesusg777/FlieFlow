import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid } from "recharts";
import { useStore } from "../store/useStore";
import { formatBytes, getExtColor, CATEGORY_COLORS, getCategory } from "../lib/colors";
import { HardDrive, Files, Folder, Hash } from "lucide-react";

export function StatsPanel() {
  const { scanResult } = useStore();
  if (!scanResult) return null;

  const { stats } = scanResult;

  // By category
  const byCat: Record<string, { size: number; count: number }> = {};
  Object.entries(stats.byExtension).forEach(([ext, info]) => {
    const cat = getCategory(ext);
    if (!byCat[cat]) byCat[cat] = { size: 0, count: 0 };
    byCat[cat].size += info.size;
    byCat[cat].count += info.count;
  });
  const catData = Object.entries(byCat)
    .sort((a, b) => b[1].size - a[1].size)
    .map(([name, v]) => ({ name, ...v, color: CATEGORY_COLORS[name] || "#888" }));

  // Top extensions by size
  const extData = Object.entries(stats.byExtension)
    .sort((a, b) => b[1].size - a[1].size)
    .slice(0, 12)
    .map(([ext, v]) => ({ ext: ext || "?", size: v.size, count: v.count, color: getExtColor(ext) }));

  const cards = [
    { label: "Tamaño total", value: formatBytes(stats.totalSize), icon: HardDrive },
    { label: "Archivos", value: stats.totalFiles.toLocaleString(), icon: Files },
    { label: "Carpetas", value: scanResult.tree.dirCount?.toLocaleString() ?? "—", icon: Folder },
    { label: "Tipos únicos", value: Object.keys(stats.byExtension).length.toString(), icon: Hash },
  ];

  return (
    <div className="flex-1 overflow-y-auto p-6 bg-[#0a0a14]">
      {/* Metric cards */}
      <div className="grid grid-cols-4 gap-3 mb-6">
        {cards.map((c) => (
          <div key={c.label} className="bg-[#111122] border border-[#1e1e3a] rounded-xl p-4">
            <div className="flex items-center gap-2 mb-2">
              <c.icon size={14} className="text-[#4a4a6a]" />
              <p className="text-xs text-[#8888aa]">{c.label}</p>
            </div>
            <p className="text-xl font-semibold text-[#e8e8f0]">{c.value}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-4 mb-6">
        {/* Pie chart by category */}
        <div className="bg-[#111122] border border-[#1e1e3a] rounded-xl p-4">
          <h3 className="text-sm font-medium text-[#8888aa] mb-4">Distribución por categoría</h3>
          <div className="flex items-center gap-4">
            <ResponsiveContainer width={160} height={160}>
              <PieChart>
                <Pie data={catData} cx="50%" cy="50%" innerRadius={40} outerRadius={70} dataKey="size" strokeWidth={0}>
                  {catData.map((entry, i) => (
                    <Cell key={i} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(v: number) => formatBytes(v)}
                  contentStyle={{ background: "#111122", border: "1px solid #1e1e3a", borderRadius: 8, fontSize: 12 }}
                  labelStyle={{ color: "#e8e8f0" }}
                  itemStyle={{ color: "#8888aa" }}
                />
              </PieChart>
            </ResponsiveContainer>
            <div className="flex flex-col gap-1.5">
              {catData.map((c) => (
                <div key={c.name} className="flex items-center gap-2">
                  <div className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ background: c.color }} />
                  <span className="text-xs text-[#8888aa]">{c.name}</span>
                  <span className="text-xs text-[#4a4a6a] ml-auto">{formatBytes(c.size)}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Bar chart by extension */}
        <div className="bg-[#111122] border border-[#1e1e3a] rounded-xl p-4">
          <h3 className="text-sm font-medium text-[#8888aa] mb-4">Top extensiones por tamaño</h3>
          <ResponsiveContainer width="100%" height={160}>
            <BarChart data={extData} layout="vertical" margin={{ left: 0, right: 8 }}>
              <CartesianGrid horizontal={false} strokeDasharray="3 3" stroke="#1e1e3a" />
              <XAxis type="number" tickFormatter={(v) => formatBytes(v)} tick={{ fontSize: 10, fill: "#4a4a6a" }} axisLine={false} tickLine={false} />
              <YAxis type="category" dataKey="ext" tick={{ fontSize: 11, fill: "#8888aa", fontFamily: "JetBrains Mono, monospace" }} axisLine={false} tickLine={false} width={36} />
              <Tooltip
                formatter={(v: number) => formatBytes(v)}
                contentStyle={{ background: "#111122", border: "1px solid #1e1e3a", borderRadius: 8, fontSize: 12 }}
                labelStyle={{ color: "#e8e8f0" }}
                itemStyle={{ color: "#8888aa" }}
              />
              <Bar dataKey="size" radius={[0, 4, 4, 0]} maxBarSize={14}>
                {extData.map((entry, i) => (
                  <Cell key={i} fill={entry.color} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Top 10 largest */}
      <div className="bg-[#111122] border border-[#1e1e3a] rounded-xl p-4">
        <h3 className="text-sm font-medium text-[#8888aa] mb-3">Archivos más pesados</h3>
        <div className="space-y-1">
          {stats.top10Largest.map((f, i) => (
            <div key={i} className="flex items-center gap-3 px-2 py-1.5 rounded-lg hover:bg-[#161630] transition-colors">
              <span className="text-xs text-[#4a4a6a] w-5 text-right">{i + 1}</span>
              <span
                className="text-xs font-medium px-1.5 py-0.5 rounded font-mono"
                style={{ background: getExtColor(f.ext) + "22", color: getExtColor(f.ext) }}
              >
                .{f.ext || "?"}
              </span>
              <span className="flex-1 text-sm text-[#e8e8f0] truncate font-mono">{f.name}</span>
              <span className="text-xs text-[#8888aa] whitespace-nowrap">{formatBytes(f.size)}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
