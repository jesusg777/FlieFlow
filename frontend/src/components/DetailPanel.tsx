import { useStore } from "../store/useStore";
import { formatBytes, getExtColor } from "../lib/colors";
import { X, File, Calendar, Weight } from "lucide-react";

export function DetailPanel() {
  const { selectedNode, setSelectedNode } = useStore();
  if (!selectedNode) return null;

  const col = getExtColor(selectedNode.ext);
  const date = new Date(selectedNode.lastModified);

  return (
    <aside className="w-64 flex-shrink-0 border-l border-[#1e1e3a] bg-[#0d0d1e] flex flex-col overflow-hidden">
      <div className="flex items-center justify-between px-4 py-3 border-b border-[#1e1e3a]">
        <span className="text-xs font-medium text-[#8888aa] uppercase tracking-wider">Detalle</span>
        <button
          onClick={() => setSelectedNode(null)}
          className="p-1 rounded hover:bg-[#1e1e3a] text-[#4a4a6a] hover:text-[#e8e8f0] transition-colors"
        >
          <X size={14} />
        </button>
      </div>

      <div className="p-4 flex flex-col gap-4">
        {/* Icon */}
        <div className="flex items-center justify-center py-6">
          <div
            className="w-16 h-16 rounded-2xl flex items-center justify-center text-2xl font-bold font-mono"
            style={{ background: col + "22", color: col, border: `1px solid ${col}44` }}
          >
            {selectedNode.ext ? `.${selectedNode.ext}` : <File size={24} />}
          </div>
        </div>

        {/* Name */}
        <div>
          <p className="text-xs text-[#4a4a6a] mb-1">Nombre</p>
          <p className="text-sm text-[#e8e8f0] break-all">{selectedNode.name}</p>
        </div>

        {/* Path */}
        <div>
          <p className="text-xs text-[#4a4a6a] mb-1">Ruta</p>
          <p className="text-xs text-[#8888aa] font-mono break-all">{selectedNode.path}</p>
        </div>

        {/* Stats */}
        <div className="space-y-2">
          <div className="flex items-center gap-2 px-3 py-2 bg-[#111122] rounded-lg">
            <Weight size={13} className="text-[#4a4a6a]" />
            <span className="text-xs text-[#8888aa]">Tamaño</span>
            <span className="ml-auto text-xs font-medium text-[#e8e8f0]">{formatBytes(selectedNode.size)}</span>
          </div>
          <div className="flex items-center gap-2 px-3 py-2 bg-[#111122] rounded-lg">
            <Calendar size={13} className="text-[#4a4a6a]" />
            <span className="text-xs text-[#8888aa]">Modificado</span>
            <span className="ml-auto text-xs font-medium text-[#e8e8f0]">{date.toLocaleDateString("es")}</span>
          </div>
        </div>
      </div>
    </aside>
  );
}
