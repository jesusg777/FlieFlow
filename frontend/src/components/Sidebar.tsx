import { Star, Clock, HardDrive, Trash2 } from "lucide-react";
import { useStore } from "../store/useStore";
import { startScan, deleteFavorite, fetchFavorites, fetchHistory } from "../lib/api";
import { formatBytes } from "../lib/colors";

export function Sidebar() {
  const { favorites, history, drives, setFavorites, setHistory, setScanResult, setScanning, setScanError, setInputPath, scanning } = useStore();

  async function scanPath(path: string) {
    if (scanning) return;
    setInputPath(path);
    setScanning(true);
    setScanError(null);
    try {
      const res = await startScan(path);
      setScanResult(res.data);
      fetchHistory().then((r) => setHistory(r.data));
    } catch (err: any) {
      setScanError(err.response?.data?.error || err.message);
      setScanning(false);
    }
  }

  async function removeFav(id: number) {
    await deleteFavorite(id);
    fetchFavorites().then((r) => setFavorites(r.data));
  }

  return (
    <aside className="w-52 flex-shrink-0 border-r border-[#1e1e3a] bg-[#0d0d1e] flex flex-col overflow-hidden">
      {/* Drives */}
      {drives.length > 0 && (
        <section className="p-3 border-b border-[#1e1e3a]">
          <p className="text-[10px] font-medium text-[#4a4a6a] uppercase tracking-wider mb-2 flex items-center gap-1.5">
            <HardDrive size={10} /> Unidades
          </p>
          {drives.map((d) => (
            <button
              key={d}
              onClick={() => scanPath(d)}
              className="w-full text-left px-2 py-1.5 rounded-md text-xs text-[#8888aa] hover:bg-[#1e1e3a] hover:text-[#e8e8f0] transition-colors font-mono"
            >
              {d}
            </button>
          ))}
        </section>
      )}

      {/* Favorites */}
      <section className="p-3 border-b border-[#1e1e3a] flex-shrink-0">
        <p className="text-[10px] font-medium text-[#4a4a6a] uppercase tracking-wider mb-2 flex items-center gap-1.5">
          <Star size={10} /> Favoritos
        </p>
        {favorites.length === 0 && (
          <p className="text-[11px] text-[#4a4a6a] italic">Sin favoritos aún</p>
        )}
        {favorites.map((fav) => (
          <div key={fav.id} className="group flex items-center gap-1">
            <button
              onClick={() => scanPath(fav.path)}
              className="flex-1 text-left px-2 py-1.5 rounded-md text-xs text-[#8888aa] hover:bg-[#1e1e3a] hover:text-[#e8e8f0] transition-colors truncate"
              title={fav.path}
            >
              {fav.label}
            </button>
            <button
              onClick={() => removeFav(fav.id)}
              className="opacity-0 group-hover:opacity-100 p-1 rounded hover:text-red-400 text-[#4a4a6a] transition-all"
            >
              <Trash2 size={11} />
            </button>
          </div>
        ))}
      </section>

      {/* History */}
      <section className="p-3 flex-1 overflow-y-auto">
        <p className="text-[10px] font-medium text-[#4a4a6a] uppercase tracking-wider mb-2 flex items-center gap-1.5">
          <Clock size={10} /> Recientes
        </p>
        {history.length === 0 && (
          <p className="text-[11px] text-[#4a4a6a] italic">Sin historial</p>
        )}
        {history.map((h) => (
          <button
            key={h.id}
            onClick={() => scanPath(h.path)}
            className="w-full text-left px-2 py-2 rounded-md hover:bg-[#1e1e3a] transition-colors mb-0.5 group"
          >
            <p className="text-xs text-[#8888aa] group-hover:text-[#e8e8f0] transition-colors truncate">
              {h.path.split(/[\\/]/).pop()}
            </p>
            <p className="text-[10px] text-[#4a4a6a] mt-0.5">
              {formatBytes(h.total_size)} · {h.total_files.toLocaleString()} archivos
            </p>
          </button>
        ))}
      </section>
    </aside>
  );
}
