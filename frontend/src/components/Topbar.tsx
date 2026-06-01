import { useState } from "react";
import { Globe2, FolderOpen, Map, BarChart3, Copy, Wifi, WifiOff, ChevronRight, Star } from "lucide-react";
import { useStore } from "../store/useStore";
import { startScan, addFavorite, fetchFavorites, fetchHistory } from "../lib/api";

export function Topbar() {
  const {
    activeTab, setActiveTab, inputPath, setInputPath,
    scanning, wsConnected, pathStack, jumpToPath,
    scanResult, setScanning, setScanResult, setScanError,
    setFavorites, setHistory, currentNode,
  } = useStore();
  const [localPath, setLocalPath] = useState(inputPath);

  async function handleScan() {
    if (!localPath.trim() || scanning) return;
    setInputPath(localPath.trim());
    setScanning(true);
    setScanError(null);
    try {
      const res = await startScan(localPath.trim());
      setScanResult(res.data);
      setActiveTab("map");
      fetchHistory().then((r) => setHistory(r.data));
    } catch (err: any) {
      setScanError(err.response?.data?.error || err.message);
      setScanning(false);
    }
  }

  async function handleFavorite() {
    if (!currentNode) return;
    await addFavorite(currentNode.path);
    fetchFavorites().then((r) => setFavorites(r.data));
  }

  const tabs = [
    { id: "map", label: "Mapa", icon: Map },
    { id: "stats", label: "Estadísticas", icon: BarChart3 },
    { id: "duplicates", label: "Duplicados", icon: Copy },
  ] as const;

  return (
    <header className="flex items-center gap-3 px-4 h-12 border-b border-[#1e1e3a] bg-[#0d0d1e] flex-shrink-0">
      <div className="flex items-center gap-2 mr-2">
        <Globe2 size={18} className="text-[#7c6ff7]" />
        <span className="font-semibold text-sm tracking-tight">FileFlow</span>
      </div>

      {/* Path input */}
      <div className="flex items-center gap-2 flex-1 max-w-xl">
        <div className="flex flex-1 items-center bg-[#111122] border border-[#1e1e3a] rounded-lg overflow-hidden focus-within:border-[#7c6ff7] transition-colors">
          <FolderOpen size={14} className="ml-3 text-[#8888aa] flex-shrink-0" />
          <input
            className="flex-1 bg-transparent px-2 py-1.5 text-sm text-[#e8e8f0] placeholder:text-[#4a4a6a] outline-none font-mono"
            placeholder="C:\Users\tu_usuario\proyectos"
            value={localPath}
            onChange={(e) => setLocalPath(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleScan()}
          />
        </div>
        <button
          onClick={handleScan}
          disabled={scanning || !localPath.trim()}
          className="px-3 py-1.5 bg-[#7c6ff7] hover:bg-[#6a5ee0] disabled:opacity-40 disabled:cursor-not-allowed text-white text-sm rounded-lg font-medium transition-colors"
        >
          {scanning ? "Escaneando..." : "Escanear"}
        </button>
        {scanResult && (
          <button
            onClick={handleFavorite}
            title="Guardar en favoritos"
            className="p-1.5 rounded-lg hover:bg-[#1e1e3a] text-[#8888aa] hover:text-[#f0c419] transition-colors"
          >
            <Star size={15} />
          </button>
        )}
      </div>

      {/* Breadcrumb */}
      {pathStack.length > 0 && (
        <div className="flex items-center gap-1 flex-1 overflow-hidden">
          {pathStack.map((n, i) => (
            <span key={i} className="flex items-center gap-1 min-w-0">
              {i > 0 && <ChevronRight size={12} className="text-[#4a4a6a] flex-shrink-0" />}
              <button
                onClick={() => jumpToPath(i)}
                className={`text-xs truncate max-w-[120px] transition-colors ${i === pathStack.length - 1
                  ? "text-[#e8e8f0] font-medium"
                  : "text-[#7c6ff7] hover:text-[#a89cf0]"
                  }`}
              >
                {n.name}
              </button>
            </span>
          ))}
        </div>
      )}

      <div className="flex items-center gap-1 ml-auto">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            disabled={!scanResult}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors disabled:opacity-30 disabled:cursor-not-allowed ${activeTab === tab.id
              ? "bg-[#1e1e3a] text-[#7c6ff7]"
              : "text-[#8888aa] hover:text-[#e8e8f0] hover:bg-[#111122]"
              }`}
          >
            <tab.icon size={13} />
            {tab.label}
          </button>
        ))}
      </div>

      <div className="flex items-center gap-1.5 ml-2">
        {wsConnected ? (
          <Wifi size={13} className="text-green-400" />
        ) : (
          <WifiOff size={13} className="text-red-400" />
        )}
        <span className="text-xs text-[#4a4a6a]">{wsConnected ? "online" : "offline"}</span>
      </div>
    </header>
  );
}
