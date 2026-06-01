import axios from "axios";
import { useEffect, useRef } from "react";
import { useStore } from "../store/useStore";

const API = "http://localhost:3001/api";

export async function startScan(path: string) {
  return axios.post(`${API}/scan`, { path });
}

export async function fetchFavorites() {
  return axios.get(`${API}/favorites`);
}

export async function addFavorite(path: string, label?: string) {
  return axios.post(`${API}/favorites`, { path, label });
}

export async function deleteFavorite(id: number) {
  return axios.delete(`${API}/favorites/${id}`);
}

export async function fetchHistory() {
  return axios.get(`${API}/stats/history`);
}

export async function fetchDrives() {
  return axios.get(`${API}/scan/drives`);
}

export function useWebSocket() {
  const wsRef = useRef<WebSocket | null>(null);
  const { setWsConnected, setScanProgress, setScanning, setScanError, setScanResult } = useStore();

  useEffect(() => {
    function connect() {
      const ws = new WebSocket("ws://localhost:3001");
      wsRef.current = ws;

      ws.onopen = () => setWsConnected(true);
      ws.onclose = () => {
        setWsConnected(false);
        setTimeout(connect, 2000);
      };
      ws.onerror = () => ws.close();

      ws.onmessage = (evt) => {
        try {
          const msg = JSON.parse(evt.data);
          if (msg.type === "progress") {
            setScanProgress({ scanned: msg.scanned, current: msg.current });
          } else if (msg.type === "scan_start") {
            setScanning(true);
            setScanProgress(null);
            setScanError(null);
          } else if (msg.type === "scan_done") {
            setScanning(false);
            setScanProgress(null);
          } else if (msg.type === "scan_error") {
            setScanning(false);
            setScanError(msg.error);
          }
        } catch {}
      };
    }
    connect();
    return () => wsRef.current?.close();
  }, []);
}
