import * as THREE from 'three';
import type { PaintFinish } from './weapons';

function hexToCss(hex: number): string {
  return `#${hex.toString(16).padStart(6, '0')}`;
}

export function createRangeGridTexture(
  maxAnisotropy: number,
  floorHex = 0x232b38,
  lineHex = 0x334155,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = hexToCss(floorHex);
    ctx.fillRect(0, 0, 512, 512);

    ctx.strokeStyle = hexToCss(lineHex);
    ctx.lineWidth = 4;
    ctx.strokeRect(0, 0, 512, 512);

    ctx.globalAlpha = 0.55;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(256, 0);
    ctx.lineTo(256, 512);
    ctx.moveTo(0, 256);
    ctx.lineTo(512, 256);
    ctx.stroke();

    ctx.globalAlpha = 0.85;
    ctx.fillStyle = hexToCss(lineHex);
    ctx.fillRect(0, 0, 12, 12);
    ctx.fillRect(500, 0, 12, 12);
    ctx.fillRect(0, 500, 12, 12);
    ctx.fillRect(500, 500, 12, 12);
    ctx.globalAlpha = 1;
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(34, 34);
  texture.anisotropy = maxAnisotropy;
  return texture;
}

export function createSurfaceBumpTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const img = ctx.createImageData(256, 256);
    const data = img.data;
    let seed = 1337;
    for (let i = 0; i < data.length; i += 4) {
      seed = (seed * 16807) % 2147483647;
      const v = 112 + (seed % 32);
      data[i] = v;
      data[i + 1] = v;
      data[i + 2] = v;
      data[i + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.NoColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(18, 18);
  texture.anisotropy = maxAnisotropy;
  return texture;
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(64, 64, 6, 64, 64, 62);
    grad.addColorStop(0, 'rgba(0, 0, 0, 0.72)');
    grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.3)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export function createWeaponCamoTexture(
  finish: PaintFinish,
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    const baseColor = hexToCss(finish.primaryHex);
    const accentColor = hexToCss(finish.secondaryHex);

    if (finish.id === 'urban_tiger') {
      ctx.fillStyle = '#334155';
      ctx.fillRect(0, 0, 256, 256);
      ctx.fillStyle = '#0f172a';
      for (let y = -30; y < 290; y += 34) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(130, y + 18);
        ctx.lineTo(256, y - 6);
        ctx.lineTo(256, y + 12);
        ctx.lineTo(130, y + 32);
        ctx.lineTo(0, y + 14);
        ctx.closePath();
        ctx.fill();
      }
      ctx.fillStyle = '#94a3b8';
      for (let y = -12; y < 280; y += 68) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(110, y + 14);
        ctx.lineTo(256, y - 4);
        ctx.lineTo(256, y + 3);
        ctx.lineTo(110, y + 21);
        ctx.lineTo(0, y + 7);
        ctx.closePath();
        ctx.fill();
      }
    } else {
      const midColor =
        finish.id === 'arctic'
          ? '#94a3b8'
          : finish.id === 'desert'
            ? '#8c7250'
            : '#384631';

      ctx.fillStyle = baseColor;
      ctx.fillRect(0, 0, 256, 256);

      let seed = finish.id.charCodeAt(0) * 977;
      const rand = () => {
        seed = (seed * 16807) % 2147483647;
        return (seed % 1000) / 1000;
      };

      for (let i = 0; i < 28; i++) {
        ctx.fillStyle = i % 2 === 0 ? midColor : accentColor;
        ctx.beginPath();
        const cx = rand() * 256;
        const cy = rand() * 256;
        const w = 36 + rand() * 64;
        const h = 20 + rand() * 44;
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + w, cy + (rand() - 0.5) * 24);
        ctx.lineTo(cx + w * 0.75, cy + h);
        ctx.lineTo(cx - w * 0.2, cy + h * 0.8);
        ctx.closePath();
        ctx.fill();
      }
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(2, 2);
  texture.anisotropy = maxAnisotropy;
  return texture;
}

export function drawPlayerNametagCanvas(
  canvas: HTMLCanvasElement,
  name: string,
  accentColor: string,
  hpRatio: number,
): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  ctx.fillStyle = 'rgba(10, 15, 24, 0.86)';
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(10, 8, w - 20, h - 16, 10);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = accentColor;
  ctx.beginPath();
  ctx.arc(32, 28, 6, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 20px "Plus Jakarta Sans", sans-serif';
  ctx.textBaseline = 'middle';
  ctx.fillText(name.slice(0, 14), 48, 28);

  const barX = 24;
  const barY = 44;
  const barW = w - 48;
  const barH = 8;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
  ctx.fillRect(barX, barY, barW, barH);

  const clamped = Math.max(0, Math.min(1, hpRatio));
  ctx.fillStyle = clamped > 0.5 ? '#00ff88' : clamped > 0.25 ? '#ffaa00' : '#ff3333';
  ctx.fillRect(barX, barY, Math.round(barW * clamped), barH);
}
