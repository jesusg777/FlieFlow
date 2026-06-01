import { useEffect } from "react";
import { useStore } from "./store/useStore";
import { useWebSocket, fetchFavorites, fetchDrives, fetchHistory } from "./lib/api";
import { Sidebar } from "./components/Sidebar";
import { Topbar } from "./components/Topbar";
import { BubbleMap } from "./components/BubbleMap";
import { StatsPanel } from "./components/StatsPanel";
import { DuplicatesPanel } from "./components/DuplicatesPanel";
import { DetailPanel } from "./components/DetailPanel";
import { ScanOverlay } from "./components/ScanOverlay";

export default function App() {
  useWebSocket();
  const { activeTab, scanning, selectedNode, setFavorites, setDrives, setHistory } = useStore();

  useEffect(() => {
    fetchFavorites().then((r) => setFavorites(r.data));
    fetchDrives().then((r) => setDrives(r.data.drives));
    fetchHistory().then((r) => setHistory(r.data));
  }, []);

  return (
    <div className="flex flex-col h-screen bg-[#0a0a14] text-[#e8e8f0] overflow-hidden">
      <Topbar />
      <div className="flex flex-1 overflow-hidden">
        <Sidebar />
        <main className="flex-1 flex flex-col overflow-hidden relative">
          {scanning && <ScanOverlay />}
          {activeTab === "map" && <BubbleMap />}
          {activeTab === "stats" && <StatsPanel />}
          {activeTab === "duplicates" && <DuplicatesPanel />}
        </main>
        {selectedNode && <DetailPanel />}
      </div>
    </div>
  );
}
