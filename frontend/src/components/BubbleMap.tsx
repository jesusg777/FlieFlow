import { useEffect, useRef, useState, useCallback } from "react";
import { useStore, FileNode } from "../store/useStore";
import { getExtColor, formatBytes } from "../lib/colors";
import { ArrowLeft, ZoomIn, ZoomOut, Maximize2, FolderOpen, Copy, Star, Thermometer, Globe } from "lucide-react";
import { addFavorite, fetchFavorites } from "../lib/api";

interface Bubble {
  node: FileNode;
  x: number;
  y: number;
  r: number;
  vx: number;
  vy: number;
  color: string;
  baseColor: string;
  glowPhase: number;
  glowSpeed: number;
  born: number;
  orbitAngle: number;
  orbitSpeed: number;
}

interface Star {
  x: number; y: number; r: number;
  alpha: number; twinkleSpeed: number; twinklePhase: number;
}

interface Particle {
  x: number; y: number;
  vx: number; vy: number;
  alpha: number; r: number;
  color: string; life: number; maxLife: number;
}

interface Camera { x: number; y: number; zoom: number; }

interface Tooltip { screenX: number; screenY: number; node: FileNode; }

interface ContextMenu { screenX: number; screenY: number; node: FileNode; }

type ColorMode = "type" | "heat";

const PHYSICS_ITERS = 280;
const MIN_R = 24;

const SYSTEM_DIRS = new Set(["$recycle.bin", "system volume information", "windows", "programdata", "recovery", "perflogs"]);

function getHeatColor(size: number, maxSize: number): string {
  const t = Math.pow(size / maxSize, 0.4);
  if (t < 0.25) return `hsl(${220 - t * 4 * 40},70%,55%)`;
  if (t < 0.5) return `hsl(${140 - (t - 0.25) * 4 * 100},75%,50%)`;
  if (t < 0.75) return `hsl(${40 - (t - 0.5) * 4 * 20},85%,52%)`;
  return `hsl(${20 - (t - 0.75) * 4 * 20},90%,50%)`;
}

function getBubbleColor(node: FileNode, mode: ColorMode, maxSize: number): string {
  if (mode === "heat") return getHeatColor(node.size, maxSize);
  const name = node.name.toLowerCase();
  if (SYSTEM_DIRS.has(name)) return "#ef4444";
  if (node.name.startsWith("$")) return "#6b7280";
  if (node.isDir) return "#7c6ff7";
  return getExtColor(node.ext);
}

export function BubbleMap() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const animRef = useRef<number>(0);
  const bubblesRef = useRef<Bubble[]>([]);
  const starsRef = useRef<Star[]>([]);
  const particlesRef = useRef<Particle[]>([]);
  const cameraRef = useRef<Camera>({ x: 0, y: 0, zoom: 1 });
  const dragRef = useRef<{ dragging: boolean; lastX: number; lastY: number; moved: boolean }>({
    dragging: false, lastX: 0, lastY: 0, moved: false,
  });
  const hoveredRef = useRef<Bubble | null>(null);
  const transitioning = useRef(false);
  const [tooltip, setTooltip] = useState<Tooltip | null>(null);
  const [contextMenu, setContextMenu] = useState<ContextMenu | null>(null);
  const [zoom, setZoom] = useState(1);
  const [colorMode, setColorMode] = useState<ColorMode>("type");
  const [copied, setCopied] = useState(false);
  const { currentNode, scanResult, pushPath, pathStack, jumpToPath, setSelectedNode, setFavorites } = useStore();

  const buildStars = useCallback((W: number, H: number) => {
    starsRef.current = Array.from({ length: 200 }, () => ({
      x: Math.random() * W, y: Math.random() * H,
      r: Math.random() * 1.3 + 0.2,
      alpha: Math.random() * 0.5 + 0.1,
      twinkleSpeed: Math.random() * 0.02 + 0.004,
      twinklePhase: Math.random() * Math.PI * 2,
    }));
  }, []);

  const buildBubbles = useCallback((node: FileNode, W: number, H: number, mode: ColorMode) => {
    const children = node.children?.filter((c) => c.size > 0 || c.isDir) ?? [];
    if (!children.length) { bubblesRef.current = []; return; }
    const total = children.reduce((s, c) => s + Math.max(c.size, 4096), 0);
    const maxSize = Math.max(...children.map(c => c.size));
    const maxR = Math.min(W, H) * 0.22;

    const bubbles: Bubble[] = children.map((child) => {
      const r = MIN_R + (maxR - MIN_R) * Math.cbrt(Math.max(child.size, 4096) / total);
      const angle = Math.random() * Math.PI * 2;
      const color = getBubbleColor(child, mode, maxSize);
      return {
        node: child, r,
        x: W / 2 + Math.cos(angle) * 40,
        y: H / 2 + Math.sin(angle) * 40,
        vx: (Math.random() - 0.5) * 2,
        vy: (Math.random() - 0.5) * 2,
        color, baseColor: color,
        glowPhase: Math.random() * Math.PI * 2,
        glowSpeed: 0.005 + Math.random() * 0.01,
        born: Date.now(),
        orbitAngle: Math.random() * Math.PI * 2,
        orbitSpeed: (Math.random() - 0.5) * 0.003,
      };
    });

    for (let iter = 0; iter < PHYSICS_ITERS; iter++) {
      const cx = W / 2, cy = H / 2;
      const s = iter < 100 ? 0.014 : 0.005;
      bubbles.forEach(b => { b.vx += (cx - b.x) * s; b.vy += (cy - b.y) * s; });
      for (let i = 0; i < bubbles.length; i++) {
        for (let j = i + 1; j < bubbles.length; j++) {
          const a = bubbles[i], bub = bubbles[j];
          const dx = bub.x - a.x, dy = bub.y - a.y;
          const dist = Math.sqrt(dx * dx + dy * dy) || 0.01;
          const minDist = a.r + bub.r + 14;
          if (dist < minDist) {
            const push = (minDist - dist) / dist * 0.6;
            a.vx -= dx * push; a.vy -= dy * push;
            bub.vx += dx * push; bub.vy += dy * push;
          }
        }
      }
      bubbles.forEach(b => {
        b.x += b.vx * 0.35; b.y += b.vy * 0.35;
        b.vx *= 0.65; b.vy *= 0.65;
        const pad = b.r + 10;
        b.x = Math.max(pad, Math.min(W - pad, b.x));
        b.y = Math.max(pad, Math.min(H - pad, b.y));
      });
    }
    bubblesRef.current = bubbles;
  }, []);

  useEffect(() => {
    if (!currentNode || !containerRef.current) return;
    const W = containerRef.current.clientWidth;
    const H = containerRef.current.clientHeight;
    cameraRef.current = { x: 0, y: 0, zoom: 1 };
    setZoom(1);
    setContextMenu(null);
    buildStars(W, H);
    buildBubbles(currentNode, W, H, colorMode);
  }, [currentNode, buildBubbles, buildStars, colorMode]);

  // Spawn particles around a bubble
  function spawnParticles(b: Bubble, count = 12) {
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2 + Math.random() * 0.5;
      const speed = 0.4 + Math.random() * 1.2;
      particlesRef.current.push({
        x: b.x + Math.cos(angle) * b.r,
        y: b.y + Math.sin(angle) * b.r,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        alpha: 0.8, r: 1.5 + Math.random() * 2,
        color: b.color, life: 0, maxLife: 60 + Math.random() * 40,
      });
    }
  }

  // Render loop
  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;
    const W = container.clientWidth;
    const H = container.clientHeight;
    canvas.width = W; canvas.height = H;
    const ctx = canvas.getContext("2d")!;

    function draw(ts: number) {
      ctx.clearRect(0, 0, W, H);

      // Background
      const bg = ctx.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, Math.max(W, H) * 0.8);
      bg.addColorStop(0, "#0e0e22"); bg.addColorStop(1, "#060610");
      ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);

      // Nebulae
      [[W * 0.25, H * 0.35, "rgba(80,40,200,0.055)"], [W * 0.75, H * 0.65, "rgba(20,80,180,0.045)"], [W * 0.6, H * 0.2, "rgba(120,20,180,0.03)"]].forEach(([nx, ny, c]) => {
        const n = ctx.createRadialGradient(nx as number, ny as number, 0, nx as number, ny as number, W * 0.42);
        n.addColorStop(0, c as string); n.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = n; ctx.fillRect(0, 0, W, H);
      });

      // Stars
      starsRef.current.forEach(s => {
        const tw = Math.sin(ts * s.twinkleSpeed + s.twinklePhase) * 0.35 + 0.65;
        ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(200,210,255,${s.alpha * tw})`; ctx.fill();
      });

      const cam = cameraRef.current;
      ctx.save();
      ctx.translate(W / 2 + cam.x, H / 2 + cam.y);
      ctx.scale(cam.zoom, cam.zoom);
      ctx.translate(-W / 2, -H / 2);

      // Update & draw particles
      particlesRef.current = particlesRef.current.filter(p => p.life < p.maxLife);
      particlesRef.current.forEach(p => {
        p.x += p.vx; p.y += p.vy;
        p.vx *= 0.96; p.vy *= 0.96;
        p.life++;
        const t = p.life / p.maxLife;
        const alpha = p.alpha * (1 - t) * (1 - t);
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r * (1 - t * 0.5), 0, Math.PI * 2);
        ctx.fillStyle = p.color + Math.round(alpha * 255).toString(16).padStart(2, "0");
        ctx.fill();
      });

      const bubbles = bubblesRef.current;
      const hovered = hoveredRef.current;

      bubbles.forEach(b => {
        b.orbitAngle += b.orbitSpeed;
        const age = (Date.now() - b.born) / 380;
        const appear = Math.min(1, age);
        const eased = 1 - Math.pow(1 - appear, 3);
        const glow = Math.sin(ts * b.glowSpeed + b.glowPhase) * 0.18 + 0.82;
        const isHovered = hovered === b;
        const col = b.color;
        const isSystem = SYSTEM_DIRS.has(b.node.name.toLowerCase());
        const isBig = b.r > 60;

        ctx.save();
        ctx.translate(b.x, b.y);
        ctx.scale(eased, eased);
        ctx.globalAlpha = eased;

        // Orbit ring for big dirs
        if (b.node.isDir && isBig) {
          const orbitR = b.r + 18;
          ctx.beginPath();
          ctx.arc(0, 0, orbitR, 0, Math.PI * 2);
          ctx.strokeStyle = col + "18";
          ctx.lineWidth = 1;
          ctx.setLineDash([3, 8]);
          ctx.stroke();
          ctx.setLineDash([]);
          // Orbiting dot
          const ox = Math.cos(b.orbitAngle) * orbitR;
          const oy = Math.sin(b.orbitAngle) * orbitR;
          ctx.beginPath(); ctx.arc(ox, oy, 2.5, 0, Math.PI * 2);
          ctx.fillStyle = col + "cc"; ctx.fill();
          // Glow on dot
          const dg = ctx.createRadialGradient(ox, oy, 0, ox, oy, 6);
          dg.addColorStop(0, col + "44"); dg.addColorStop(1, col + "00");
          ctx.beginPath(); ctx.arc(ox, oy, 6, 0, Math.PI * 2);
          ctx.fillStyle = dg; ctx.fill();
        }

        // Hover rings
        if (isHovered) {
          for (let ring = 0; ring < 3; ring++) {
            const rg = ctx.createRadialGradient(0, 0, b.r + 4 + ring * 7, 0, 0, b.r + 12 + ring * 7);
            rg.addColorStop(0, col + (ring === 0 ? "50" : "28")); rg.addColorStop(1, col + "00");
            ctx.beginPath(); ctx.arc(0, 0, b.r + 12 + ring * 7, 0, Math.PI * 2);
            ctx.fillStyle = rg; ctx.fill();
          }
        }

        // Ambient glow
        const ambR = b.r * (isHovered ? 2.1 : 1.75);
        const amb = ctx.createRadialGradient(0, 0, b.r * 0.4, 0, 0, ambR);
        amb.addColorStop(0, col + (isHovered ? "44" : "2a")); amb.addColorStop(1, col + "00");
        ctx.beginPath(); ctx.arc(0, 0, ambR, 0, Math.PI * 2);
        ctx.fillStyle = amb; ctx.fill();

        // Main fill
        const fill = ctx.createRadialGradient(-b.r * 0.28, -b.r * 0.28, 0, 0, 0, b.r);
        fill.addColorStop(0, col + "62"); fill.addColorStop(0.5, col + "28"); fill.addColorStop(1, col + "0e");
        ctx.beginPath(); ctx.arc(0, 0, b.r, 0, Math.PI * 2);
        ctx.fillStyle = fill; ctx.fill();

        // System dirs: red warning tint
        if (isSystem) {
          ctx.beginPath(); ctx.arc(0, 0, b.r, 0, Math.PI * 2);
          ctx.fillStyle = "rgba(239,68,68,0.08)"; ctx.fill();
        }

        // Border
        const ga = Math.round(glow * (isHovered ? 255 : 155)).toString(16).padStart(2, "0");
        ctx.beginPath(); ctx.arc(0, 0, b.r, 0, Math.PI * 2);
        ctx.strokeStyle = col + ga; ctx.lineWidth = isHovered ? 2.5 : 1.2; ctx.stroke();

        // Inner rim
        ctx.beginPath(); ctx.arc(0, 0, b.r - 1.5, 0, Math.PI * 2);
        ctx.strokeStyle = col + "1e"; ctx.lineWidth = 1; ctx.stroke();

        // Specular
        const spec = ctx.createRadialGradient(-b.r * 0.38, -b.r * 0.4, 0, -b.r * 0.1, -b.r * 0.15, b.r * 0.6);
        spec.addColorStop(0, "rgba(255,255,255,0.22)"); spec.addColorStop(0.5, "rgba(255,255,255,0.06)"); spec.addColorStop(1, "rgba(255,255,255,0)");
        ctx.beginPath(); ctx.arc(0, 0, b.r, 0, Math.PI * 2);
        ctx.fillStyle = spec; ctx.fill();

        // System badge
        if (isSystem && b.r > 30) {
          ctx.font = "9px Inter"; ctx.fillStyle = "#ef444499"; ctx.textAlign = "center";
          ctx.fillText("SISTEMA", 0, b.r * 0.72);
        }

        // Label
        const fs = Math.max(10, Math.min(14, b.r * 0.28));
        ctx.textAlign = "center"; ctx.textBaseline = "middle";
        if (b.r > 34) {
          const lbl = b.node.name.length > 16 ? b.node.name.slice(0, 14) + "…" : b.node.name;
          ctx.font = `500 ${fs}px Inter, system-ui`;
          ctx.fillStyle = isHovered ? "#ffffff" : col + "f0";
          if (b.node.isDir) {
            ctx.fillText(lbl, 0, -fs * 0.65);
            ctx.font = `400 ${Math.max(9, fs - 2)}px Inter, system-ui`;
            ctx.fillStyle = col + "88";
            ctx.fillText(formatBytes(b.node.size), 0, fs * 0.85);
          } else { ctx.fillText(lbl, 0, 0); }
        } else if (b.r > 20) {
          const lbl = b.node.name.length > 10 ? b.node.name.slice(0, 9) + "…" : b.node.name;
          ctx.font = `500 ${Math.max(9, fs - 1)}px Inter, system-ui`;
          ctx.fillStyle = isHovered ? "#ffffff" : col + "dd";
          ctx.fillText(lbl, 0, 0);
        }
        if (b.node.isDir && b.r > 30) {
          ctx.font = `${Math.max(8, fs - 4)}px Inter`; ctx.fillStyle = col + "66";
          ctx.fillText("▸", b.r * 0.58, b.r * 0.6);
        }
        ctx.restore();
      });

      ctx.restore();
      animRef.current = requestAnimationFrame(draw);
    }
    animRef.current = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(animRef.current);
  }, []);

  function screenToWorld(sx: number, sy: number) {
    const cam = cameraRef.current;
    const W = canvasRef.current!.width, H = canvasRef.current!.height;
    return { wx: (sx - W / 2 - cam.x) / cam.zoom + W / 2, wy: (sy - H / 2 - cam.y) / cam.zoom + H / 2 };
  }
  function getBubbleAt(wx: number, wy: number): Bubble | null {
    for (const b of bubblesRef.current) {
      const dx = b.x - wx, dy = b.y - wy;
      if (dx * dx + dy * dy <= b.r * b.r) return b;
    }
    return null;
  }

  function onMouseDown(e: React.MouseEvent) {
    if (e.button !== 0) return;
    setContextMenu(null);
    dragRef.current = { dragging: true, lastX: e.clientX, lastY: e.clientY, moved: false };
    canvasRef.current!.style.cursor = "grabbing";
  }

  function onMouseMove(e: React.MouseEvent) {
    const drag = dragRef.current;
    if (drag.dragging) {
      const dx = e.clientX - drag.lastX, dy = e.clientY - drag.lastY;
      if (Math.abs(dx) + Math.abs(dy) > 2) drag.moved = true;
      cameraRef.current.x += dx; cameraRef.current.y += dy;
      drag.lastX = e.clientX; drag.lastY = e.clientY;
      setTooltip(null); hoveredRef.current = null; return;
    }
    const rect = canvasRef.current!.getBoundingClientRect();
    const { wx, wy } = screenToWorld(e.clientX - rect.left, e.clientY - rect.top);
    const hit = getBubbleAt(wx, wy);
    hoveredRef.current = hit;
    if (hit) {
      setTooltip({ screenX: e.clientX, screenY: e.clientY, node: hit.node });
      canvasRef.current!.style.cursor = hit.node.isDir ? "pointer" : "default";
    } else { setTooltip(null); canvasRef.current!.style.cursor = "grab"; }
  }

  function onMouseUp(e: React.MouseEvent) {
    const drag = dragRef.current;
    if (!drag.moved) {
      const rect = canvasRef.current!.getBoundingClientRect();
      const { wx, wy } = screenToWorld(e.clientX - rect.left, e.clientY - rect.top);
      const hit = getBubbleAt(wx, wy);
      if (hit) {
        spawnParticles(hit, 10);
        if (hit.node.isDir) pushPath(hit.node);
        else setSelectedNode(hit.node);
      }
    }
    dragRef.current = { dragging: false, lastX: 0, lastY: 0, moved: false };
    canvasRef.current!.style.cursor = "grab";
  }

  function onContextMenu(e: React.MouseEvent) {
    e.preventDefault();
    const rect = canvasRef.current!.getBoundingClientRect();
    const { wx, wy } = screenToWorld(e.clientX - rect.left, e.clientY - rect.top);
    const hit = getBubbleAt(wx, wy);
    if (hit) {
      spawnParticles(hit, 6);
      setContextMenu({ screenX: e.clientX, screenY: e.clientY, node: hit.node });
      setSelectedNode(hit.node);   // <-- agrega esta línea
      setTooltip(null);
    } else setContextMenu(null);
  }

  function onWheel(e: React.WheelEvent) {
    e.preventDefault();
    const rect = canvasRef.current!.getBoundingClientRect();
    const mx = e.clientX - rect.left, my = e.clientY - rect.top;
    const factor = e.deltaY < 0 ? 1.13 : 1 / 1.13;
    const cam = cameraRef.current;
    const W = canvasRef.current!.width, H = canvasRef.current!.height;
    const newZoom = Math.max(0.15, Math.min(10, cam.zoom * factor));
    const ratio = newZoom / cam.zoom;
    cam.x = (cam.x - (mx - W / 2)) * ratio + (mx - W / 2);
    cam.y = (cam.y - (my - H / 2)) * ratio + (my - H / 2);
    cam.zoom = newZoom;
    setZoom(Math.round(newZoom * 100) / 100);
  }

  function resetCamera() {
    cameraRef.current = { x: 0, y: 0, zoom: 1 };
    setZoom(1);
    if (currentNode && containerRef.current) {
      const W = containerRef.current.clientWidth;
      const H = containerRef.current.clientHeight;
      buildBubbles(currentNode, W, H, colorMode);
    }
  }
  function zoomIn() { const c = cameraRef.current; c.zoom = Math.min(10, c.zoom * 1.35); setZoom(Math.round(c.zoom * 100) / 100); }
  function zoomOut() { const c = cameraRef.current; c.zoom = Math.max(0.15, c.zoom / 1.35); setZoom(Math.round(c.zoom * 100) / 100); }

  async function openInExplorer(path: string) {
    try { await fetch(`http://localhost:3001/api/open?path=${encodeURIComponent(path)}`); }
    catch { }
    setContextMenu(null);
  }

  function copyPath(path: string) {
    navigator.clipboard.writeText(path);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
    setContextMenu(null);
  }

  async function handleAddFavorite(path: string) {
    await addFavorite(path);
    fetchFavorites().then(r => setFavorites(r.data));
    setContextMenu(null);
  }

  function toggleColorMode() {
    const next: ColorMode = colorMode === "type" ? "heat" : "type";
    setColorMode(next);
    if (!currentNode || !containerRef.current) return;
    const W = containerRef.current.clientWidth, H = containerRef.current.clientHeight;
    const children = currentNode.children?.filter(c => c.size > 0 || c.isDir) ?? [];
    const maxSize = Math.max(...children.map(c => c.size));
    bubblesRef.current.forEach(b => {
      b.color = getBubbleColor(b.node, next, maxSize);
    });
  }

  return (
    <div ref={containerRef} className="flex-1 relative overflow-hidden" style={{ background: "#060610" }}
      onClick={() => setContextMenu(null)}>
      {!scanResult && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-5 pointer-events-none">
          <div className="text-7xl opacity-25 animate-pulse">🪐</div>
          <p className="text-[#2a2a4a] text-sm">Ingresa una ruta arriba y pulsa Escanear</p>
        </div>
      )}

      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full" style={{ cursor: "grab" }}
        onMouseDown={onMouseDown} onMouseMove={onMouseMove} onMouseUp={onMouseUp}
        onContextMenu={onContextMenu} onWheel={onWheel}
        onMouseLeave={() => { setTooltip(null); hoveredRef.current = null; dragRef.current.dragging = false; }} />

      {/* Color mode toggle */}
      {scanResult && (
        <button onClick={toggleColorMode}
          className={`absolute top-4 right-4 flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs font-medium transition-all backdrop-blur-sm ${colorMode === "heat"
            ? "bg-orange-500/20 border-orange-500/50 text-orange-300"
            : "bg-[#0d0d1e]/90 border-[#2a2a4a] text-[#8888aa] hover:text-[#e8e8f0] hover:border-[#7c6ff7]"
            }`}>
          {colorMode === "heat" ? <Thermometer size={13} /> : <Globe size={13} />}
          {colorMode === "heat" ? "Modo calor" : "Por tipo"}
        </button>
      )}

      {/* Zoom controls */}
      <div className="absolute bottom-5 right-5 flex flex-col gap-1.5 items-center">
        {[{ icon: ZoomIn, fn: zoomIn }, { icon: ZoomOut, fn: zoomOut }, { icon: Maximize2, fn: resetCamera }].map(({ icon: Icon, fn }, i) => (
          <button key={i} onClick={fn} className="w-8 h-8 rounded-lg bg-[#0d0d1e]/90 border border-[#2a2a4a] text-[#8888aa] hover:text-[#e8e8f0] hover:border-[#7c6ff7] flex items-center justify-center transition-all backdrop-blur-sm">
            <Icon size={14} />
          </button>
        ))}
        <span className="text-[10px] text-[#3a3a5a] tabular-nums">{Math.round(zoom * 100)}%</span>
      </div>

      {/* Back */}
      {pathStack.length > 1 && (
        <button onClick={() => jumpToPath(pathStack.length - 2)}
          className="absolute top-4 left-4 flex items-center gap-2 px-3 py-1.5 bg-[#0d0d1e]/90 border border-[#2a2a4a] rounded-xl text-xs text-[#8888aa] hover:text-[#e8e8f0] hover:border-[#7c6ff7] transition-all backdrop-blur-sm">
          <ArrowLeft size={13} /> Subir
        </button>
      )}

      {/* Tooltip */}
      {tooltip && !contextMenu && (
        <div className="fixed z-40 pointer-events-none" style={{ left: tooltip.screenX + 18, top: tooltip.screenY + 14 }}>
          <div className="bg-[#0a0a18]/96 border border-[#2a2a4a] rounded-2xl px-4 py-3 backdrop-blur-xl shadow-2xl min-w-[160px]">
            <div className="flex items-center gap-2.5 mb-1.5">
              <div className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                style={{ background: tooltip.node.isDir ? "#7c6ff7" : getExtColor(tooltip.node.ext) }} />
              <p className="text-sm font-medium text-white max-w-[220px] truncate">{tooltip.node.name}</p>
            </div>
            <p className="text-xs text-[#8888aa] pl-5">{formatBytes(tooltip.node.size)}</p>
            {tooltip.node.isDir && <p className="text-[11px] text-[#4a4a6a] pl-5 mt-0.5">{tooltip.node.fileCount?.toLocaleString()} archivos</p>}
            {!tooltip.node.isDir && tooltip.node.ext && <p className="text-[11px] text-[#4a4a6a] pl-5 mt-0.5 font-mono">.{tooltip.node.ext}</p>}
            {tooltip.node.isDir && <p className="text-[10px] text-[#7c6ff7] pl-5 mt-1.5">click ▸ · clic derecho para opciones</p>}
          </div>
        </div>
      )}

      {/* Context menu */}
      {contextMenu && (
        <div className="fixed z-50" style={{ left: contextMenu.screenX, top: contextMenu.screenY }}
          onClick={e => e.stopPropagation()}>
          <div className="bg-[#0d0d20]/98 border border-[#2a2a4a] rounded-xl overflow-hidden shadow-2xl backdrop-blur-xl w-52">
            <div className="px-3 py-2.5 border-b border-[#1a1a35]">
              <p className="text-xs font-medium text-[#e8e8f0] truncate">{contextMenu.node.name}</p>
              <p className="text-[10px] text-[#4a4a6a] mt-0.5">{formatBytes(contextMenu.node.size)}</p>
            </div>
            {[
              { icon: FolderOpen, label: "Abrir en Explorador", fn: () => openInExplorer(contextMenu.node.path) },
              { icon: Copy, label: copied ? "¡Copiado!" : "Copiar ruta", fn: () => copyPath(contextMenu.node.path) },
              { icon: Star, label: "Agregar a favoritos", fn: () => handleAddFavorite(contextMenu.node.path) },
            ].map(({ icon: Icon, label, fn }) => (
              <button key={label} onClick={fn}
                className="w-full flex items-center gap-3 px-3 py-2.5 text-xs text-[#c0c0e0] hover:bg-[#1a1a35] hover:text-white transition-colors">
                <Icon size={13} className="text-[#7c6ff7]" /> {label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Heat mode legend */}
      {colorMode === "heat" && (
        <div className="absolute bottom-5 left-4 flex items-center gap-2 px-3 py-2 bg-[#0d0d1e]/90 border border-[#2a2a4a] rounded-xl backdrop-blur-sm">
          <span className="text-[10px] text-[#4a4a6a]">pequeño</span>
          <div className="w-24 h-2 rounded-full" style={{ background: "linear-gradient(to right, hsl(220,70%,55%), hsl(140,75%,50%), hsl(40,85%,52%), hsl(0,90%,50%))" }} />
          <span className="text-[10px] text-[#4a4a6a]">grande</span>
        </div>
      )}

      {/* Hint */}
      {scanResult && (
        <div className="absolute bottom-5 left-1/2 -translate-x-1/2 text-[11px] text-[#252540] pointer-events-none select-none">
          arrastra · scroll para zoom · clic derecho para opciones
        </div>
      )}
    </div>
  );
}