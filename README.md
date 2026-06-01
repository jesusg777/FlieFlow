# FileFlow

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](https://opensource.org/licenses/MIT)
![Bun](https://img.shields.io/badge/runtime-Bun-f9f1e1?logo=bun)
![React](https://img.shields.io/badge/frontend-React%2019-61DAFB?logo=react)
![Vite](https://img.shields.io/badge/build-Vite-646CFF?logo=vite)
![Tailwind](https://img.shields.io/badge/styles-Tailwind%20CSS-06B6D4?logo=tailwindcss)

**Visualizador de sistema de archivos como galaxia interactiva.** Escanea cualquier carpeta de tu PC y la convierte en un mapa de burbujas navegable — carpetas y archivos como planetas, coloreados por tipo, con tamaño proporcional al peso real.

> *"WinDirStat pero hermoso e interactivo."*

## ¿Por qué FileFlow?

Las herramientas existentes muestran listas o árboles. FileFlow también:

- **Visualiza como galaxia** — mapa de burbujas interactivo con física real. Carpetas grandes = planetas grandes. Cada tipo de archivo tiene su propio color.
- **Navegación por zoom** — click en una carpeta para entrar. Breadcrumb para volver. La galaxia se regenera en cada nivel.
- **Estadísticas reales** — distribución por categoría (código, docs, imagen, media...), top extensiones por tamaño, top 10 archivos más pesados.
- **Detector de duplicados** — detecta archivos con mismo nombre y tamaño en toda la carpeta. Muestra cuánto espacio se desperdicia.
- **Favoritos e historial** — guarda carpetas frecuentes. Historial de últimos escaneos persistido en SQLite.
- **WebSocket en tiempo real** — el progreso del escaneo se transmite en vivo. Ves el conteo de archivos mientras se escanea.
- **Liviano y local** — 0 telemetría, 0 cloud. Todo corre en tu máquina.

## Quick start

```bash
# 1. Clonar
git clone https://github.com/tu-usuario/fileflow.git
cd fileflow

# 2. Backend
cd backend
bun install
bun run dev

# 3. Frontend (otra terminal)
cd ../frontend
bun install
bun run dev
```

Abrir `http://localhost:5173`. Ingresar una ruta (ej: `C:\Users\tu_usuario`) y pulsar **Escanear**.

## Requisitos

- [Bun](https://bun.sh) >= 1.0
- Node.js >= 18 (para el servidor Hono con `@hono/node-server`)
- Windows, macOS o Linux

## Estructura del proyecto

```
fileflow/
  backend/
    src/
      index.ts          — servidor Hono + arranque
      db.ts             — SQLite (scans, favoritos, caché)
      scanner.ts        — escaneo recursivo del filesystem
      ws.ts             — WebSocket para progreso en tiempo real
      routes/
        scan.ts         — POST /api/scan, GET /api/scan/history, GET /api/scan/drives
        stats.ts        — GET /api/stats/history
        favorites.ts    — CRUD /api/favorites
  frontend/
    src/
      App.tsx           — layout principal
      store/
        useStore.ts     — estado global con Zustand
      lib/
        api.ts          — cliente REST + hook WebSocket
        colors.ts       — colores por extensión, categorías, formatters
      components/
        Topbar.tsx      — barra superior: input de ruta, tabs, breadcrumb
        Sidebar.tsx     — favoritos, historial, unidades de disco
        BubbleMap.tsx   — canvas 2D con física de burbujas
        StatsPanel.tsx  — gráficas Recharts (pie, bar, top files)
        DuplicatesPanel.tsx — grupos de duplicados con espacio desperdiciado
        DetailPanel.tsx — panel lateral con info del archivo seleccionado
        ScanOverlay.tsx — overlay animado durante el escaneo
```

## Stack

| Capa | Tecnología |
|---|---|
| Runtime backend | Bun |
| Servidor HTTP | Hono + @hono/node-server |
| WebSockets | ws |
| Base de datos | SQLite via bun:sqlite |
| Frontend | React 19 + Vite |
| Estilos | Tailwind CSS 3 |
| Estado global | Zustand |
| Gráficas | Recharts |
| Visualización | Canvas 2D (física propia) |

## API

| Método | Ruta | Descripción |
|---|---|---|
| `POST` | `/api/scan` | Inicia escaneo. Body: `{ path: string }` |
| `GET` | `/api/scan/history` | Últimos 20 escaneos |
| `GET` | `/api/scan/drives` | Unidades de disco disponibles |
| `GET` | `/api/stats/history` | Historial con estadísticas |
| `GET` | `/api/favorites` | Lista de favoritos |
| `POST` | `/api/favorites` | Agregar favorito. Body: `{ path, label? }` |
| `DELETE` | `/api/favorites/:id` | Eliminar favorito |
| `WS` | `ws://localhost:3001` | Progreso de escaneo en tiempo real |

### Mensajes WebSocket

```json
{ "type": "scan_start", "path": "C:\\Users\\..." }
{ "type": "progress", "scanned": 1420, "current": "C:\\...\\archivo.ts" }
{ "type": "scan_done", "path": "C:\\Users\\...", "stats": { ... } }
{ "type": "scan_error", "error": "Cannot access path" }
```

## Configuración

Variables de entorno del backend (`.env`):

| Variable | Default | Descripción |
|---|---|---|
| `PORT` | `3001` | Puerto del servidor |
| `DATA_DIR` | `./data` | Directorio para la base de datos SQLite |

## Carpetas ignoradas automáticamente

El scanner omite automáticamente: `node_modules`, `.git`, `__pycache__`, `dist`, `build`, `.next`, `target`, `vendor`, `$RECYCLE.BIN`, `System Volume Information`, `Windows`.

## Roadmap

- [ ] Preview de imágenes y texto al hacer click en un archivo
- [ ] Búsqueda dentro del mapa (highlight de burbujas)
- [ ] Exportar mapa como PNG/SVG
- [ ] Vista de árbol alternativa
- [ ] Detección de duplicados por hash MD5 (más precisa)
- [ ] Filtros por tipo/extensión en el mapa
- [ ] Animación de transición al entrar/salir de carpetas
- [ ] Soporte para múltiples carpetas simultáneas

## Licencia

MIT — úsalo, modifícalo, rómpelo.
