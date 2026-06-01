import { useStore } from "../store/useStore";

export function ScanOverlay() {
  const { scanProgress } = useStore();
  const filename = scanProgress?.current?.split(/[\\/]/).pop() ?? "...";

  return (
    <div className="absolute inset-0 z-20 bg-[#0a0a14]/80 backdrop-blur-sm flex flex-col items-center justify-center gap-5">
      {/* Spinning planet animation */}
      <div className="relative w-16 h-16">
        <div className="absolute inset-0 rounded-full border-2 border-[#7c6ff7]/20 animate-ping" />
        <div className="absolute inset-0 rounded-full border-2 border-[#7c6ff7]/40 animate-pulse" />
        <div className="w-16 h-16 rounded-full bg-[#7c6ff7]/10 border border-[#7c6ff7]/60 flex items-center justify-center text-2xl">
          🪐
        </div>
      </div>

      <div className="text-center">
        <p className="text-sm font-medium text-[#e8e8f0]">Escaneando...</p>
        {scanProgress && (
          <p className="text-xs text-[#4a4a6a] mt-1">
            {scanProgress.scanned.toLocaleString()} archivos
          </p>
        )}
        <p className="text-[10px] text-[#2a2a4a] mt-2 font-mono max-w-xs truncate">{filename}</p>
      </div>
    </div>
  );
}
