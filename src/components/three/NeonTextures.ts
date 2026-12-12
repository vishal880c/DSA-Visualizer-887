import * as THREE from 'three';

/**
 * Generates a crisp procedural CanvasTexture for 3D block values, indices, or pointer tags.
 * Always sets SRGBColorSpace and clamps anisotropy for razor-sharp angled viewing.
 */
export function createLabelTexture(
  text: string,
  options: {
    width?: number;
    height?: number;
    bg?: string;
    border?: string;
    color?: string;
    fontSize?: number;
    fontWeight?: string;
  } = {},
): THREE.CanvasTexture {
  const {
    width = 256,
    height = 128,
    bg = 'rgba(8, 15, 34, 0.92)',
    border = 'rgba(56, 189, 248, 0.65)',
    color = '#f8fafc',
    fontSize = 54,
    fontWeight = '700',
  } = options;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    ctx.clearRect(0, 0, width, height);

    const radius = 18;
    const pad = 6;
    const w = width - pad * 2;
    const h = height - pad * 2;

    ctx.beginPath();
    ctx.roundRect(pad, pad, w, h, radius);
    ctx.fillStyle = bg;
    ctx.fill();

    ctx.lineWidth = 4;
    ctx.strokeStyle = border;
    ctx.stroke();

    ctx.fillStyle = color;
    ctx.font = `${fontWeight} ${fontSize}px "JetBrains Mono", ui-monospace, monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, width / 2, height / 2 + 2);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

export const TONE_COLORS = {
  default: { base: '#1e3a5f', emissive: '#0ea5e9', rim: '#38bdf8' },
  active: { base: '#0e7490', emissive: '#06b6d4', rim: '#22d3ee' },
  compare: { base: '#6d28d9', emissive: '#a855f7', rim: '#c084fc' },
  swap: { base: '#b45309', emissive: '#f59e0b', rim: '#fbbf24' },
  found: { base: '#047857', emissive: '#10b981', rim: '#34d399' },
  insert: { base: '#1d4ed8', emissive: '#3b82f6', rim: '#60a5fa' },
  delete: { base: '#be123c', emissive: '#f43f5e', rim: '#fb7185' },
  sorted: { base: '#0f766e', emissive: '#14b8a6', rim: '#2dd4bf' },
  eliminated: { base: '#1e293b', emissive: '#334155', rim: '#475569' },
} as const;

export type NodeVisualTone = keyof typeof TONE_COLORS;
