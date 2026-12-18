import * as THREE from 'three';

/**
 * Procedural CanvasTexture generators calibrated for ACESFilmicToneMapping (no clipped whites).
 * All albedo textures use SRGBColorSpace and max anisotropy.
 */

export function createGiftWrapTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  // Rich warm blush-ivory silk damask (stays detailed under ACES!)
  const grad = ctx.createLinearGradient(0, 0, size, size);
  grad.addColorStop(0, '#D8C2B8');
  grad.addColorStop(0.5, '#E4D2C9');
  grad.addColorStop(1, '#CCB2A8');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = 'rgba(155, 114, 72, 0.34)';
  ctx.lineWidth = 2.2;
  const step = 64;
  for (let i = -size; i < size * 2; i += step) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + size, size);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(i + size, 0);
    ctx.lineTo(i, size);
    ctx.stroke();
  }

  ctx.fillStyle = 'rgba(176, 130, 56, 0.78)';
  for (let y = 0; y <= size; y += step) {
    for (let x = 0; x <= size; x += step) {
      ctx.beginPath();
      ctx.arc(x, y, 4.2, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = 'rgba(164, 96, 108, 0.38)';
      ctx.beginPath();
      ctx.arc((x + step / 2) % size, (y + step / 2) % size, 3.0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(176, 130, 56, 0.78)';
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1.4, 1.4);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createMarbleFloorTexture(maxAnisotropy: number): {
  map: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
} {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  // Rich warm smoked walnut-travertine stone marble (darker than cake & tablecloth for strong depth!)
  const bg = ctx.createRadialGradient(size / 2, size / 2, 60, size / 2, size / 2, size * 0.72);
  bg.addColorStop(0, '#62524C');
  bg.addColorStop(0.55, '#4A3D39');
  bg.addColorStop(1, '#332A28');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = 'rgba(28, 20, 20, 0.42)';
  ctx.lineWidth = 2.5;
  const tile = 256;
  for (let i = 0; i <= size; i += tile) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, size);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(size, i);
    ctx.stroke();
  }

  let seed = 101;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let v = 0; v < 30; v++) {
    ctx.beginPath();
    let x = rand() * size;
    let y = rand() * size;
    ctx.moveTo(x, y);
    const segs = 12 + Math.floor(rand() * 14);
    const dir = rand() * Math.PI * 2;
    for (let s = 0; s < segs; s++) {
      x += Math.cos(dir + (rand() - 0.5) * 0.9) * (24 + rand() * 34);
      y += Math.sin(dir + (rand() - 0.5) * 0.9) * (24 + rand() * 34);
      ctx.lineTo(x, y);
    }
    const isGold = v % 4 === 0;
    ctx.strokeStyle = isGold ? 'rgba(202, 162, 92, 0.2)' : 'rgba(218, 204, 188, 0.14)';
    ctx.lineWidth = isGold ? 1.8 : 1.2 + rand() * 3.0;
    ctx.stroke();
  }

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(3, 3);
  map.anisotropy = maxAnisotropy;

  // Satin honed stone roughness map (prevents overly glossy mirror-white floor glare)
  const rCanvas = document.createElement('canvas');
  rCanvas.width = 512;
  rCanvas.height = 512;
  const rCtx = rCanvas.getContext('2d')!;
  rCtx.fillStyle = '#8e8e8e'; // ~0.56 satin honed stone
  rCtx.fillRect(0, 0, 512, 512);
  rCtx.strokeStyle = '#d8d8d8'; // matte grout seams
  rCtx.lineWidth = 4;
  for (let i = 0; i <= 512; i += 128) {
    rCtx.beginPath();
    rCtx.moveTo(i, 0);
    rCtx.lineTo(i, 512);
    rCtx.stroke();
    rCtx.beginPath();
    rCtx.moveTo(0, i);
    rCtx.lineTo(512, i);
    rCtx.stroke();
  }
  const roughnessMap = new THREE.CanvasTexture(rCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(3, 3);

  return { map, roughnessMap };
}

export function createPlasterWallTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  // Rich muted dusk plum-taupe plaster (keeps background gracefully darker than foreground cake!)
  ctx.fillStyle = '#332C30';
  ctx.fillRect(0, 0, size, size);

  let seed = 77;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < 420; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 18 + rand() * 54;
    const g = ctx.createRadialGradient(x, y, 2, x, y, r);
    const light = rand() > 0.5;
    g.addColorStop(0, light ? 'rgba(98, 86, 86, 0.1)' : 'rgba(24, 18, 22, 0.14)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 2);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createGardenWindowTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const w = 512;
  const h = 768;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, '#211B2D');
  sky.addColorStop(0.45, '#423348');
  sky.addColorStop(0.75, '#7A5962');
  sky.addColorStop(1, '#333F34');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  const bokeh: Array<[number, number, number, string]> = [
    [110, 480, 40, 'rgba(235, 198, 130, 0.24)'],
    [260, 410, 52, 'rgba(232, 182, 152, 0.18)'],
    [390, 520, 34, 'rgba(235, 200, 134, 0.22)'],
    [180, 590, 26, 'rgba(218, 174, 184, 0.2)'],
    [340, 320, 20, 'rgba(240, 218, 168, 0.24)'],
    [90, 260, 16, 'rgba(236, 216, 176, 0.22)'],
    [430, 390, 28, 'rgba(202, 168, 192, 0.18)'],
  ];
  bokeh.forEach(([bx, by, br, col]) => {
    const g = ctx.createRadialGradient(bx, by, 2, bx, by, br);
    g.addColorStop(0, col);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(bx, by, br, 0, Math.PI * 2);
    ctx.fill();
  });

  ctx.fillStyle = '#28332C';
  for (let i = 0; i < 8; i++) {
    ctx.beginPath();
    ctx.arc(i * 75, h - 70 - Math.sin(i * 1.4) * 45, 78 + (i % 3) * 18, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#1E2721';
  for (let i = 0; i < 7; i++) {
    ctx.beginPath();
    ctx.arc(i * 88 - 20, h - 18 - Math.cos(i * 1.7) * 28, 65, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = 'rgba(245, 224, 172, 0.65)';
  for (let i = 0; i < 20; i++) {
    const fx = (i * 97 + 41) % w;
    const fy = (i * 131 + 30) % (h - 140);
    ctx.beginPath();
    ctx.arc(fx, fy, 1.5 + (i % 3) * 0.7, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createTableclothTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  // Rich warm antique ivory linen (never blows out to harsh white!)
  ctx.fillStyle = '#D9CBB8';
  ctx.fillRect(0, 0, size, size);

  // Distinct sculpted vertical drapery fold shadows
  for (let x = 0; x < size; x += 2) {
    const wave = Math.sin((x / size) * Math.PI * 24) * 0.14;
    ctx.fillStyle = wave > 0 ? `rgba(255,248,236,${wave * 0.55})` : `rgba(88,66,56,${-wave})`;
    ctx.fillRect(x, 0, 2, size);
  }

  ctx.fillStyle = 'rgba(120, 96, 82, 0.08)';
  for (let y = 0; y < size; y += 4) {
    ctx.fillRect(0, y, size, 1);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 1);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createFrostingTexture(
  baseHex: string,
  accentHex: string,
  maxAnisotropy: number,
  quilted = false,
): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);

  // Tactile horizontal artisan buttercream comb shading
  for (let y = 0; y < size; y += 8) {
    ctx.fillStyle = y % 16 === 0 ? 'rgba(255,248,238,0.18)' : 'rgba(116,74,56,0.11)';
    ctx.fillRect(0, y, size, 4);
  }

  if (quilted) {
    // Rich visible diamond-quilted fondant embossing with antique gold studs
    ctx.strokeStyle = 'rgba(138, 96, 62, 0.44)';
    ctx.lineWidth = 3.0;
    const step = 64;
    for (let i = -size; i < size * 2; i += step) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + size, size);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(i + size, 0);
      ctx.lineTo(i, size);
      ctx.stroke();
    }
    ctx.fillStyle = '#C49A4B';
    for (let y = 0; y <= size; y += step) {
      for (let x = 0; x <= size; x += step) {
        ctx.beginPath();
        ctx.arc(x, y, 4.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else {
    // Distinct swagged royal-icing lace garlands
    ctx.strokeStyle = accentHex;
    ctx.globalAlpha = 0.68;
    ctx.lineWidth = 4.5;
    const swags = 8;
    const sw = size / swags;
    for (let i = 0; i < swags; i++) {
      ctx.beginPath();
      ctx.moveTo(i * sw, size * 0.28);
      ctx.quadraticCurveTo(i * sw + sw * 0.5, size * 0.62, (i + 1) * sw, size * 0.28);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(i * sw, size * 0.36);
      ctx.quadraticCurveTo(i * sw + sw * 0.5, size * 0.72, (i + 1) * sw, size * 0.36);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    // Tiny edible gold-leaf flecks
    ctx.fillStyle = '#B88D3E';
    for (let i = 0; i < 42; i++) {
      const px = (i * 89 + 17) % size;
      const py = (i * 53 + 29) % size;
      ctx.globalAlpha = 0.42;
      ctx.beginPath();
      ctx.arc(px, py, 2.4 + (i % 3), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createCakeInteriorTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const bands: Array<[number, number, string]> = [
    [0, 62, '#DEC296'],
    [62, 22, '#EFE2CE'],
    [84, 58, '#D6A684'],
    [142, 22, '#CE8696'],
    [164, 58, '#DCC096'],
    [222, 34, '#EFE2CE'],
  ];
  bands.forEach(([y, h, c]) => {
    ctx.fillStyle = c;
    ctx.fillRect(0, y, size, h);
  });

  ctx.fillStyle = 'rgba(110, 70, 42, 0.28)';
  for (let i = 0; i < 240; i++) {
    const px = (i * 73 + 11) % size;
    const py = (i * 41 + 7) % size;
    if ((py >= 62 && py < 84) || (py >= 142 && py < 164) || py >= 222) continue;
    ctx.beginPath();
    ctx.arc(px, py, 1.1 + (i % 3) * 0.5, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createCandleStripeTexture(colorHex: string): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#E8DCC8';
  ctx.fillRect(0, 0, size, size);

  ctx.fillStyle = colorHex;
  for (let i = -size; i < size * 2; i += 32) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + 10, 0);
    ctx.lineTo(i + 10 + size, size);
    ctx.lineTo(i + size, size);
    ctx.closePath();
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

export function createGlowSpriteTexture(innerColor = '#FFF5D8', outerColor = '#D9A852'): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const g = ctx.createRadialGradient(size / 2, size / 2, 1, size / 2, size / 2, size / 2);
  g.addColorStop(0, innerColor);
  g.addColorStop(0.28, outerColor);
  g.addColorStop(0.65, 'rgba(218, 172, 92, 0.12)');
  g.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createSmokeTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const g = ctx.createRadialGradient(size / 2, size / 2, 4, size / 2, size / 2, size / 2);
  g.addColorStop(0, 'rgba(235, 224, 214, 0.68)');
  g.addColorStop(0.5, 'rgba(205, 192, 182, 0.28)');
  g.addColorStop(1, 'rgba(205, 192, 182, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const g = ctx.createRadialGradient(size / 2, size / 2, 8, size / 2, size / 2, size / 2);
  g.addColorStop(0, 'rgba(20, 12, 16, 0.72)');
  g.addColorStop(0.45, 'rgba(20, 12, 16, 0.34)');
  g.addColorStop(1, 'rgba(20, 12, 16, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createCheerBubbleTexture(text: string): THREE.CanvasTexture {
  const w = 512;
  const h = 148;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = 'rgba(238, 226, 210, 0.96)';
  ctx.strokeStyle = 'rgba(186, 146, 74, 0.9)';
  ctx.lineWidth = 5;
  const r = 46;
  const x = 18;
  const y = 14;
  const bw = w - 36;
  const bh = h - 42;
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + bw - r, y);
  ctx.quadraticCurveTo(x + bw, y, x + bw, y + r);
  ctx.lineTo(x + bw, y + bh - r);
  ctx.quadraticCurveTo(x + bw, y + bh, x + bw - r, y + bh);
  ctx.lineTo(w / 2 + 16, y + bh);
  ctx.lineTo(w / 2, y + bh + 20);
  ctx.lineTo(w / 2 - 16, y + bh);
  ctx.lineTo(x + r, y + bh);
  ctx.quadraticCurveTo(x, y + bh, x, y + bh - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.font = '600 38px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillStyle = '#332026';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, w / 2, y + bh / 2 + 2);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function drawCakeInscription(
  canvas: HTMLCanvasElement,
  line1: string,
  name: string,
): void {
  const w = canvas.width;
  const h = canvas.height;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, w, h);

  const rx = 28;
  const ry = 30;
  const pw = w - rx * 2;
  const ph = h - ry * 2;
  const radius = 64;

  // Deep royal velvet garnet-plum plaque so bright ivory/gold "Aarti!" pops sharply against cream frosting!
  ctx.save();
  ctx.shadowColor = 'rgba(22, 8, 12, 0.55)';
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 6;
  const bg = ctx.createLinearGradient(0, ry, 0, ry + ph);
  bg.addColorStop(0, '#5B1F30');
  bg.addColorStop(0.5, '#471523');
  bg.addColorStop(1, '#360E1A');
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.roundRect(rx, ry, pw, ph, radius);
  ctx.fill();
  ctx.restore();

  ctx.strokeStyle = '#E8C670';
  ctx.lineWidth = 11;
  ctx.beginPath();
  ctx.roundRect(rx, ry, pw, ph, radius);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(243, 223, 177, 0.58)';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.roundRect(rx + 20, ry + 20, pw - 40, ph - 40, radius - 14);
  ctx.stroke();

  ctx.fillStyle = '#E8C670';
  for (const [dx, dy] of [
    [rx + 56, ry + 56],
    [rx + pw - 56, ry + 56],
    [rx + 56, ry + ph - 56],
    [rx + pw - 56, ry + ph - 56],
  ]) {
    ctx.beginPath();
    ctx.arc(dx, dy, 9, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.save();
  ctx.shadowColor = 'rgba(18, 4, 8, 0.72)';
  ctx.shadowBlur = 8;
  ctx.shadowOffsetY = 3;
  ctx.font = 'italic 600 70px "Fraunces", Georgia, serif';
  ctx.fillStyle = '#F5DEC0';
  ctx.fillText(`${line1},`, w / 2, h * 0.27);
  ctx.restore();

  const prettyName = `${name}!`;
  ctx.save();
  ctx.font = '400 226px "Great Vibes", "Pinyon Script", cursive';
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.shadowColor = 'rgba(14, 3, 6, 0.85)';
  ctx.shadowBlur = 12;
  ctx.shadowOffsetY = 4;
  ctx.strokeStyle = '#C8983E';
  ctx.lineWidth = 10;
  ctx.strokeText(prettyName, w / 2, h * 0.65);

  const textGrad = ctx.createLinearGradient(0, h * 0.42, 0, h * 0.85);
  textGrad.addColorStop(0, '#FFFDF7');
  textGrad.addColorStop(0.55, '#FAF0DA');
  textGrad.addColorStop(1, '#F1D48E');
  ctx.fillStyle = textGrad;
  ctx.fillText(prettyName, w / 2, h * 0.65);
  ctx.restore();

  ctx.strokeStyle = '#E8C670';
  ctx.lineWidth = 4.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(w / 2 - 220, h * 0.865);
  ctx.quadraticCurveTo(w / 2, h * 0.9, w / 2 + 220, h * 0.865);
  ctx.stroke();
}

export function drawBackdropSign(canvas: HTMLCanvasElement, name: string): void {
  const w = canvas.width;
  const h = canvas.height;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, w, h);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(20, 12, 16, 0.72)';
  ctx.shadowBlur = 14;
  ctx.shadowOffsetY = 4;

  ctx.font = '600 64px "Fraunces", Georgia, serif';
  ctx.fillStyle = '#DFBC74';
  ctx.fillText('HAPPY BIRTHDAY', w / 2, h * 0.28);

  ctx.strokeStyle = '#C49A4B';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(w / 2 - 210, h * 0.43);
  ctx.lineTo(w / 2 + 210, h * 0.43);
  ctx.stroke();

  ctx.font = '400 202px "Great Vibes", "Pinyon Script", cursive';
  ctx.fillStyle = '#F2E7D8';
  ctx.fillText(name, w / 2, h * 0.71);
}

export function drawCakeTopper(canvas: HTMLCanvasElement, name: string): void {
  const w = canvas.width;
  const h = canvas.height;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, w, h);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const g = ctx.createLinearGradient(0, 20, 0, h - 20);
  g.addColorStop(0, '#FFF7DB');
  g.addColorStop(0.5, '#ECC76E');
  g.addColorStop(1, '#C29034');
  ctx.font = '400 186px "Great Vibes", "Pinyon Script", cursive';
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.shadowColor = 'rgba(28, 14, 6, 0.65)';
  ctx.shadowBlur = 10;
  ctx.lineWidth = 14;
  ctx.strokeStyle = '#4A2A0E';
  ctx.strokeText(name, w / 2, h * 0.54);
  ctx.fillStyle = g;
  ctx.fillText(name, w / 2, h * 0.54);
}

/**
 * Embossed warm porcelain-ivory fondant plaque ("Happy Birthday," / "Aarti!") — redraws
 * automatically once Google Fonts finish loading so calligraphy is always crisp.
 */
export function createCakeInscriptionTexture(
  line1: string,
  name: string,
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 420;
  drawCakeInscription(canvas, line1, name);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;

  if (typeof document !== 'undefined' && document.fonts?.ready) {
    document.fonts.ready.then(() => {
      drawCakeInscription(canvas, line1, name);
      tex.needsUpdate = true;
    });
  }
  return tex;
}

export function createBackdropSignTexture(name: string, maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 420;
  drawBackdropSign(canvas, name);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;

  if (typeof document !== 'undefined' && document.fonts?.ready) {
    document.fonts.ready.then(() => {
      drawBackdropSign(canvas, name);
      tex.needsUpdate = true;
    });
  }
  return tex;
}

export function createCakeTopperTexture(name: string, maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  drawCakeTopper(canvas, name);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;

  if (typeof document !== 'undefined' && document.fonts?.ready) {
    document.fonts.ready.then(() => {
      drawCakeTopper(canvas, name);
      tex.needsUpdate = true;
    });
  }
  return tex;
}
