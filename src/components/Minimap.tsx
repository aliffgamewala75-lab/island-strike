import { useEffect, useRef } from 'react';
import { MAP_DICT } from '../game/catalog';
import { MinimapSnapshot } from '../game/types';

interface MinimapProps {
  data: MinimapSnapshot | null;
  size?: number;
}

export function Minimap({ data, size = 128 }: MinimapProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !data) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const md = MAP_DICT[data.mapId] ?? MAP_DICT.solara;
    const w = canvas.width;
    const h = canvas.height;
    const half = data.mapSize * 0.5;
    const toX = (wx: number) => ((wx + half) / data.mapSize) * w;
    const toY = (wz: number) => ((wz + half) / data.mapSize) * h;

    // Background water / arena floor
    ctx.fillStyle = data.pois.length > 0 ? md.waterColor : '#1c2530';
    ctx.fillRect(0, 0, w, h);

    if (data.pois.length > 0) {
      // Island silhouette
      ctx.fillStyle = md.groundBase;
      ctx.beginPath();
      ctx.arc(w * 0.5, h * 0.5, w * 0.43, 0, Math.PI * 2);
      ctx.fill();

      // Diagonal river for Ironbridge
      if (data.mapId === 'ironbridge') {
        ctx.strokeStyle = md.waterColor;
        ctx.lineWidth = 10;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(w, h);
        ctx.stroke();
      }

      // Roads hint
      ctx.strokeStyle = 'rgba(203,213,225,0.45)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(toX(-128), toY(-92));
      ctx.lineTo(toX(92), toY(-96));
      ctx.lineTo(toX(88), toY(42));
      ctx.lineTo(toX(-95), toY(72));
      ctx.stroke();

      // POI markers
      ctx.fillStyle = 'rgba(248,250,252,0.8)';
      ctx.font = '600 8px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      for (const poi of data.pois) {
        ctx.fillText(poi.name.slice(0, 7), toX(poi.x), toY(poi.z));
      }
    }

    // Current safe zone
    if (data.zoneRadius > 0 && data.pois.length > 0) {
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(
        toX(data.zoneX),
        toY(data.zoneZ),
        (data.zoneRadius / data.mapSize) * w,
        0,
        Math.PI * 2
      );
      ctx.stroke();

      // Next safe zone
      ctx.strokeStyle = 'rgba(255,255,255,0.8)';
      ctx.setLineDash([3, 3]);
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(
        toX(data.nextZoneX),
        toY(data.nextZoneZ),
        (data.nextZoneRadius / data.mapSize) * w,
        0,
        Math.PI * 2
      );
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Plane flight path
    if (data.planeActive) {
      ctx.strokeStyle = 'rgba(245,158,11,0.85)';
      ctx.setLineDash([4, 3]);
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(toX(data.planeStartX), toY(data.planeStartZ));
      ctx.lineTo(toX(data.planeEndX), toY(data.planeEndZ));
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = '#f59e0b';
      ctx.beginPath();
      ctx.arc(toX(data.planeX), toY(data.planeZ), 4, 0, Math.PI * 2);
      ctx.fill();
    }

    // High-tier loot
    ctx.fillStyle = '#facc15';
    for (const l of data.lootHigh) {
      ctx.fillRect(toX(l.x) - 1.5, toY(l.z) - 1.5, 3, 3);
    }

    // Vehicles
    ctx.fillStyle = '#e2e8f0';
    for (const v of data.vehicles) {
      ctx.fillRect(toX(v.x) - 2, toY(v.z) - 2, 4, 4);
    }

    // Futuristic Vending Machines (Blue shopping cart / coin icons)
    for (const vm of data.vendingMachines ?? []) {
      const vx = toX(vm.x);
      const vy = toY(vm.z);
      ctx.fillStyle = '#0284c7';
      ctx.strokeStyle = '#bae6fd';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.arc(vx, vy, 4.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Tiny white shopping cart glyph
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(vx - 2.1, vy - 1.3);
      ctx.lineTo(vx - 1.1, vy - 1.3);
      ctx.lineTo(vx - 0.6, vy + 1.0);
      ctx.lineTo(vx + 1.8, vy + 1.0);
      ctx.lineTo(vx + 2.2, vy - 0.7);
      ctx.lineTo(vx - 1.0, vy - 0.7);
      ctx.stroke();
    }

    // Allies
    ctx.fillStyle = '#38bdf8';
    for (const a of data.allies) {
      ctx.beginPath();
      ctx.arc(toX(a.x), toY(a.z), 3, 0, Math.PI * 2);
      ctx.fill();
    }

    // Detected / firing enemies
    for (const e of data.enemies) {
      ctx.fillStyle = e.revealed ? '#f97316' : '#ef4444';
      ctx.beginPath();
      ctx.arc(toX(e.x), toY(e.z), e.revealed ? 3.5 : 2.6, 0, Math.PI * 2);
      ctx.fill();
    }

    // Player cone & marker
    const px = toX(data.playerX);
    const py = toY(data.playerZ);
    const fwdX = Math.sin(data.playerYaw);
    const fwdY = Math.cos(data.playerYaw);
    ctx.fillStyle = 'rgba(245,158,11,0.28)';
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(px + (fwdX * 14 - fwdY * 7), py + (fwdY * 14 + fwdX * 7));
    ctx.lineTo(px + (fwdX * 14 + fwdY * 7), py + (fwdY * 14 - fwdX * 7));
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#f59e0b';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(px, py, 3.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }, [data]);

  return (
    <div
      className="rounded-lg overflow-hidden border border-slate-400/35 bg-[#0b1017] shadow-lg"
      style={{ width: size, height: size }}
    >
      <canvas ref={canvasRef} width={size} height={size} className="block w-full h-full" />
    </div>
  );
}
