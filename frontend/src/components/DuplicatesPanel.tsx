import { useStore } from "../store/useStore";
import { formatBytes, getExtColor } from "../lib/colors";
import { Copy, CheckCircle } from "lucide-react";

export function DuplicatesPanel() {
  const { scanResult } = useStore();
  if (!scanResult) return null;

  const { duplicates } = scanResult;
  const totalWasted = duplicates.reduce((s, d) => s + d.wastedBytes, 0);

  if (!duplicates.length) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center gap-3 text-[#4a4a6a]">
        <CheckCircle size={40} className="text-green-500 opacity-60" />
        <p className="text-sm">No se encontraron duplicados</p>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto p-6 bg-[#0a0a14]">
      <div className="grid grid-cols-2 gap-3 mb-6">
        <div className="bg-[#111122] border border-[#1e1e3a] rounded-xl p-4">
          <p className="text-xs text-[#8888aa] mb-1 flex items-center gap-1.5"><Copy size={12} /> Grupos duplicados</p>
          <p className="text-2xl font-semibold text-[#e8e8f0]">{duplicates.length}</p>
        </div>
        <div className="bg-[#111122] border border-[#1e1e3a] rounded-xl p-4">
          <p className="text-xs text-[#8888aa] mb-1">Espacio desperdiciado</p>
          <p className="text-2xl font-semibold text-yellow-400">{formatBytes(totalWasted)}</p>
        </div>
      </div>

      <div className="space-y-3">
        {duplicates.slice(0, 50).map((d, i) => {
          const col = getExtColor(d.name.split(".").pop() || "");
          const ext = d.name.split(".").pop() || "?";
          return (
            <div key={i} className="bg-[#111122] border border-[#1e1e3a] rounded-xl overflow-hidden">
              <div className="flex items-center gap-3 px-4 py-3 border-b border-[#1e1e3a]">
                <span
                  className="text-xs font-mono px-1.5 py-0.5 rounded font-medium"
                  style={{ background: col + "22", color: col }}
                >
                  .{ext}
                </span>
                <span className="flex-1 text-sm font-medium text-[#e8e8f0] truncate">{d.name}</span>
                <span className="text-xs text-[#8888aa]">{formatBytes(d.size)} × {d.count}</span>
                <span className="text-xs font-medium text-yellow-400">+{formatBytes(d.wastedBytes)}</span>
              </div>
              {d.paths.map((p, j) => (
                <div key={j} className="px-4 py-2 border-b border-[#0d0d1e] last:border-0">
                  <p className="text-xs text-[#8888aa] font-mono truncate" title={p}>{p}</p>
                </div>
              ))}
            </div>
          );
        })}
      </div>
    </div>
  );
}
