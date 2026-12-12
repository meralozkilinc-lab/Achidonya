import * as THREE from 'three';

function createSeededRandom(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

export function createDirtTrackTexture(
  baseColor: string,
  accentColor: string,
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const rand = createSeededRandom(42);

  ctx.fillStyle = baseColor;
  ctx.fillRect(0, 0, size, size);

  // Tire rut grooves along V axis (vertical in UV)
  for (let i = 0; i < 6; i++) {
    const x = size * (0.18 + i * 0.13) + (rand() - 0.5) * 14;
    const w = 18 + rand() * 16;
    const grad = ctx.createLinearGradient(x - w, 0, x + w, 0);
    grad.addColorStop(0, 'rgba(0,0,0,0)');
    grad.addColorStop(0.5, 'rgba(0,0,0,0.24)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(x - w, 0, w * 2, size);
  }

  // Subtle edge berms shading
  const edgeGradL = ctx.createLinearGradient(0, 0, 56, 0);
  edgeGradL.addColorStop(0, accentColor);
  edgeGradL.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = edgeGradL;
  ctx.fillRect(0, 0, 56, size);

  const edgeGradR = ctx.createLinearGradient(size - 56, 0, size, 0);
  edgeGradR.addColorStop(0, 'rgba(0,0,0,0)');
  edgeGradR.addColorStop(1, accentColor);
  ctx.fillStyle = edgeGradR;
  ctx.fillRect(size - 56, 0, 56, size);

  // Knobby tire marks & pebbles
  for (let i = 0; i < 1800; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 1 + rand() * 2.8;
    ctx.fillStyle = rand() > 0.45 ? 'rgba(0,0,0,0.16)' : 'rgba(255,255,255,0.09)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Crisp track racing line streaks
  ctx.strokeStyle = 'rgba(0,0,0,0.15)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 24; i++) {
    const x = size * (0.2 + rand() * 0.6);
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + (rand() - 0.5) * 10, size);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

export function createTerrainTexture(
  baseColor: string,
  ridgeColor: string,
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const rand = createSeededRandom(108);

  ctx.fillStyle = baseColor;
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 420; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 8 + rand() * 34;
    ctx.fillStyle = rand() > 0.5 ? ridgeColor : 'rgba(255,255,255,0.05)';
    ctx.globalAlpha = 0.16;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  for (let i = 0; i < 1600; i++) {
    const x = rand() * size;
    const y = rand() * size;
    ctx.fillStyle = rand() > 0.5 ? 'rgba(0,0,0,0.12)' : 'rgba(255,255,255,0.07)';
    ctx.fillRect(x, y, 2, 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(22, 22);
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

export function createWoodPlankTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const rand = createSeededRandom(77);

  ctx.fillStyle = '#7c5333';
  ctx.fillRect(0, 0, size, size);

  const plankH = 24;
  for (let y = 0; y < size; y += plankH) {
    const shade = Math.floor((rand() - 0.5) * 26);
    ctx.fillStyle = `rgb(${124 + shade}, ${83 + Math.floor(shade * 0.7)}, ${51 + Math.floor(shade * 0.5)})`;
    ctx.fillRect(0, y + 1, size, plankH - 2);
    ctx.fillStyle = 'rgba(20, 10, 5, 0.45)';
    ctx.fillRect(0, y, size, 2);

    // Wood grain lines
    ctx.strokeStyle = 'rgba(40, 22, 10, 0.2)';
    ctx.lineWidth = 1;
    for (let g = 0; g < 3; g++) {
      ctx.beginPath();
      const gy = y + 5 + rand() * (plankH - 10);
      ctx.moveTo(0, gy);
      ctx.lineTo(size, gy + (rand() - 0.5) * 4);
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

export function createStartBannerTexture(
  title: string,
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const w = 1024;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#141417';
  ctx.fillRect(0, 0, w, h);

  // Checkered left & right bands
  const sq = 32;
  for (let row = 0; row < h / sq; row++) {
    for (let col = 0; col < 4; col++) {
      const white = (row + col) % 2 === 0;
      ctx.fillStyle = white ? '#f5f5f4' : '#18181b';
      ctx.fillRect(col * sq, row * sq, sq, sq);
      ctx.fillRect(w - (col + 1) * sq, row * sq, sq, sq);
    }
  }

  // Amber racing stripe
  ctx.fillStyle = '#f59e0b';
  ctx.fillRect(128, 0, w - 256, 16);
  ctx.fillRect(128, h - 16, w - 256, 16);

  ctx.fillStyle = '#fafaf9';
  ctx.font = 'bold 74px "Chakra Petch", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(title.toUpperCase(), w / 2, h / 2 + 4);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(size / 2, size / 2, 4, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.72)');
  grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.32)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}
