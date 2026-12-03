import * as THREE from 'three';

let cachedLogoImg: HTMLImageElement | null = null;
let logoLoadPromise: Promise<HTMLImageElement | null> | null = null;

export function preloadYmtLogo(): Promise<HTMLImageElement | null> {
  if (cachedLogoImg) return Promise.resolve(cachedLogoImg);
  if (logoLoadPromise) return logoLoadPromise;

  if (typeof Image === 'undefined') {
    return Promise.resolve(null);
  }

  logoLoadPromise = new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      cachedLogoImg = img;
      resolve(img);
    };
    img.onerror = () => {
      resolve(null);
    };
    img.src = '/assets/ymt-logo-emblem.png';
  });

  return logoLoadPromise;
}

preloadYmtLogo();

function createCanvas(width = 768, height = width): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function finalizeColorTexture(
  canvas: HTMLCanvasElement,
  repeatX = 1,
  repeatY = 1
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

function finalizeDataTexture(
  canvas: HTMLCanvasElement,
  repeatX = 1,
  repeatY = 1
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Deterministic pseudo-random helper so studio renders stay crisp and repeatable.
 */
function seededRandom(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

/**
 * Stamps ONLY the genuine YM emblem PNG (never plain brand text).
 */
export function stampRealYmtLogo(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  sizePx: number,
  tintColor?: string,
  opacity = 0.88
) {
  if (!cachedLogoImg) return;

  const aspect = cachedLogoImg.naturalWidth / Math.max(1, cachedLogoImg.naturalHeight);
  const w = sizePx;
  const h = sizePx / aspect;

  ctx.save();
  ctx.globalAlpha = opacity;

  if (tintColor) {
    const off = document.createElement('canvas');
    off.width = Math.max(16, Math.round(w * 2));
    off.height = Math.max(16, Math.round(h * 2));
    const octx = off.getContext('2d');
    if (octx) {
      octx.drawImage(cachedLogoImg, 0, 0, off.width, off.height);
      octx.globalCompositeOperation = 'source-in';
      octx.fillStyle = tintColor;
      octx.fillRect(0, 0, off.width, off.height);
      ctx.drawImage(off, cx - w / 2, cy - h / 2, w, h);
    }
  } else {
    ctx.drawImage(cachedLogoImg, cx - w / 2, cy - h / 2, w, h);
  }

  ctx.restore();
}

function isDarkHex(hex: string): boolean {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return false;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return lum < 0.48;
}

export type RubberSurfaceKind = 'standard' | 'rubber' | 'pu' | 'tpe' | 'pvc' | 'nbr' | 'suede';

export interface ProceduralTextureSet {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  roughnessMap?: THREE.CanvasTexture;
}

export function createRubberMatTextures(
  hex: string,
  withAlignment = false,
  withLogo = false,
  surfaceKind: RubberSurfaceKind = 'standard'
): ProceduralTextureSet {
  const size = 1024;
  const rng = seededRandom(surfaceKind.length * 913 + hex.charCodeAt(1) * 37);
  const [cCanvas, cCtx] = createCanvas(size);
  const [bCanvas, bCtx] = createCanvas(size);
  const [rCanvas, rCtx] = createCanvas(size);

  cCtx.fillStyle = hex;
  cCtx.fillRect(0, 0, size, size);

  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  rCtx.fillStyle =
    surfaceKind === 'pu'
      ? '#888888'
      : surfaceKind === 'pvc'
      ? '#A6A6A6'
      : surfaceKind === 'suede'
      ? '#F4F4F4'
      : '#DEDEDE';
  rCtx.fillRect(0, 0, size, size);

  if (surfaceKind === 'nbr') {
    // Rich tactile horizontal comfort ribs (signature NBR / Pilates / Extra-Thick foam look)
    const pitch = 8;
    for (let x = 0; x < size; x += pitch) {
      const grad = cCtx.createLinearGradient(x, 0, x + pitch, 0);
      grad.addColorStop(0, 'rgba(0,0,0,0.22)');
      grad.addColorStop(0.45, 'rgba(255,255,255,0.14)');
      grad.addColorStop(1, 'rgba(0,0,0,0.2)');
      cCtx.fillStyle = grad;
      cCtx.fillRect(x, 0, pitch, size);

      const bGrad = bCtx.createLinearGradient(x, 0, x + pitch, 0);
      bGrad.addColorStop(0, '#323232');
      bGrad.addColorStop(0.45, '#E4E4E4');
      bGrad.addColorStop(1, '#363636');
      bCtx.fillStyle = bGrad;
      bCtx.fillRect(x, 0, pitch, size);
    }
    // Fine open-cell foam micro-pores
    for (let i = 0; i < 18000; i++) {
      const x = rng() * size;
      const y = rng() * size;
      cCtx.fillStyle = rng() > 0.5 ? 'rgba(255,255,255,0.036)' : 'rgba(0,0,0,0.055)';
      cCtx.fillRect(x, y, 1.8, 1.8);
      const rv = Math.floor(204 + rng() * 44);
      rCtx.fillStyle = `rgb(${rv},${rv},${rv})`;
      rCtx.fillRect(x, y, 2, 2);
    }
  } else if (surfaceKind === 'tpe') {
    // Organic embossed wave/pebble TPE texture
    const rowStep = 9;
    const colStep = 11;
    for (let y = 0; y < size; y += rowStep) {
      for (let x = 0; x < size; x += colStep) {
        const offset = (Math.floor(y / rowStep) % 2) * (colStep * 0.5);
        cCtx.fillStyle = 'rgba(255,255,255,0.1)';
        cCtx.beginPath();
        cCtx.ellipse(x + offset, y + 3, 4.1, 2.3, 0.25, 0, Math.PI * 2);
        cCtx.fill();

        cCtx.fillStyle = 'rgba(0,0,0,0.11)';
        cCtx.beginPath();
        cCtx.ellipse(x + offset + 1, y + 5.8, 4.1, 2.1, 0.25, 0, Math.PI * 2);
        cCtx.fill();

        bCtx.fillStyle = '#D4D4D4';
        bCtx.beginPath();
        bCtx.ellipse(x + offset, y + 3, 4.3, 2.4, 0.25, 0, Math.PI * 2);
        bCtx.fill();
      }
    }
  } else if (surfaceKind === 'pvc') {
    // Crisp closed-cell diamond honeycomb studio PVC weave
    const step = 8;
    for (let y = 0; y < size; y += step) {
      for (let x = 0; x < size; x += step) {
        const shift = (Math.floor(y / step) % 2) * (step * 0.5);
        cCtx.fillStyle = 'rgba(255,255,255,0.095)';
        cCtx.fillRect(x + shift, y + 1, step - 2.2, step - 2.2);
        cCtx.fillStyle = 'rgba(0,0,0,0.08)';
        cCtx.fillRect(x + shift + 0.5, y + step - 1.8, step - 2.6, 1.5);
        bCtx.fillStyle = '#C8C8C8';
        bCtx.fillRect(x + shift, y + 1, step - 2.2, step - 2.2);
      }
    }
  } else if (surfaceKind === 'suede') {
    // Soft directional brushed microfiber suede velvet nap
    for (let i = 0; i < 34000; i++) {
      const x = rng() * size;
      const y = rng() * size;
      const w = 3 + rng() * 9;
      cCtx.fillStyle = rng() > 0.46 ? 'rgba(255,255,255,0.072)' : 'rgba(18,12,20,0.088)';
      cCtx.fillRect(x, y, w, 1.6);
      const bv = Math.floor(100 + rng() * 52);
      bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
      bCtx.fillRect(x, y, 3, 1.6);
    }
  } else if (surfaceKind === 'pu') {
    // Luxury smooth satin-matte PU grip finish
    for (let i = 0; i < 10000; i++) {
      const x = rng() * size;
      const y = rng() * size;
      cCtx.fillStyle = rng() > 0.5 ? 'rgba(255,255,255,0.018)' : 'rgba(0,0,0,0.022)';
      cCtx.fillRect(x, y, 1.5, 1.5);
      const bv = Math.floor(124 + rng() * 12);
      bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
      bCtx.fillRect(x, y, 1.5, 1.5);
    }
  } else {
    // Fine natural tree rubber stipple
    for (let i = 0; i < 26000; i++) {
      const x = rng() * size;
      const y = rng() * size;
      const r = 0.7 + rng() * 1.7;
      cCtx.fillStyle = rng() > 0.5 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.08)';
      cCtx.beginPath();
      cCtx.arc(x, y, r, 0, Math.PI * 2);
      cCtx.fill();

      const bumpVal = Math.floor(88 + rng() * 76);
      bCtx.fillStyle = `rgb(${bumpVal},${bumpVal},${bumpVal})`;
      bCtx.fillRect(x, y, 2.2, 2.2);
    }
  }

  if (withAlignment) {
    // Precision laser-etched studio alignment guides (along X axis = mat length)
    const lineCol = isDarkHex(hex) ? 'rgba(248, 243, 236, 0.42)' : 'rgba(48, 40, 34, 0.44)';
    cCtx.strokeStyle = lineCol;
    cCtx.lineWidth = 2.6;

    // Longitudinal spine
    cCtx.beginPath();
    cCtx.moveTo(size * 0.08, size * 0.5);
    cCtx.lineTo(size * 0.92, size * 0.5);
    cCtx.stroke();

    // Center lotus ring
    cCtx.beginPath();
    cCtx.arc(size * 0.5, size * 0.5, 72, 0, Math.PI * 2);
    cCtx.stroke();

    // Subtle secondary 45° hand/foot markers
    cCtx.lineWidth = 2;
    cCtx.beginPath();
    cCtx.moveTo(size * 0.25, size * 0.26);
    cCtx.lineTo(size * 0.25, size * 0.74);
    cCtx.moveTo(size * 0.75, size * 0.26);
    cCtx.lineTo(size * 0.75, size * 0.74);
    cCtx.moveTo(size * 0.34, size * 0.36);
    cCtx.lineTo(size * 0.38, size * 0.42);
    cCtx.moveTo(size * 0.34, size * 0.64);
    cCtx.lineTo(size * 0.38, size * 0.58);
    cCtx.stroke();

    bCtx.strokeStyle = '#4A4A4A';
    bCtx.lineWidth = 2.5;
    bCtx.beginPath();
    bCtx.moveTo(size * 0.08, size * 0.5);
    bCtx.lineTo(size * 0.92, size * 0.5);
    bCtx.arc(size * 0.5, size * 0.5, 72, 0, Math.PI * 2);
    bCtx.stroke();
  }

  // Only tiny subtle debossed YM emblem when appropriate — zero text strings
  if (withLogo) {
    const tint = isDarkHex(hex) ? '#EDE7DF' : '#4C1B2A';
    stampRealYmtLogo(cCtx, size * 0.14, size * 0.5, 68, tint, 0.88);
    stampRealYmtLogo(bCtx, size * 0.14, size * 0.5, 68, '#464646', 0.9);
  }

  return {
    map: finalizeColorTexture(cCanvas),
    bumpMap: finalizeDataTexture(bCanvas),
    roughnessMap: finalizeDataTexture(rCanvas),
  };
}

export function createTartanMatTextures(primaryHex: string): ProceduralTextureSet {
  const size = 1024;
  const rng = seededRandom(404 + primaryHex.charCodeAt(1) * 19);
  const [cCanvas, cCtx] = createCanvas(size);
  const [bCanvas, bCtx] = createCanvas(size);
  const [rCanvas, rCtx] = createCanvas(size);

  const normalized = (primaryHex || '#881837').toUpperCase();

  // Rich, vivid, crisp high-contrast tartan colorways (zero muddy grey mix)
  let base = '#7B112C'; // Deep rich burgundy ground
  let stripeDefs = [
    { pos: 0, width: 58, color: 'rgba(196, 26, 66, 0.9)' }, // Vibrant crimson red
    { pos: 64, width: 32, color: 'rgba(232, 114, 146, 0.88)' }, // Crisp rose-pink band
    { pos: 108, width: 52, color: 'rgba(42, 10, 22, 0.9)' }, // Deep dark burgundy/wine contrast
    { pos: 170, width: 8, color: 'rgba(252, 245, 236, 0.96)' }, // Sharp ivory pin-stripe
    { pos: 186, width: 4, color: 'rgba(222, 178, 96, 0.92)' }, // Warm gold hairline
    { pos: 204, width: 34, color: 'rgba(24, 60, 42, 0.72)' }, // Deep heritage pine contrast
  ];

  if (normalized === '#1B523B' || normalized === '#234234') {
    base = '#134430';
    stripeDefs = [
      { pos: 0, width: 58, color: 'rgba(29, 108, 72, 0.88)' },
      { pos: 64, width: 30, color: 'rgba(182, 32, 68, 0.85)' },
      { pos: 108, width: 50, color: 'rgba(14, 30, 46, 0.9)' },
      { pos: 170, width: 8, color: 'rgba(250, 245, 236, 0.95)' },
      { pos: 186, width: 4, color: 'rgba(224, 180, 98, 0.9)' },
      { pos: 204, width: 32, color: 'rgba(140, 26, 54, 0.76)' },
    ];
  } else if (normalized === '#B88456' || normalized === '#A98768') {
    base = '#B88456';
    stripeDefs = [
      { pos: 0, width: 58, color: 'rgba(64, 39, 26, 0.82)' },
      { pos: 64, width: 30, color: 'rgba(156, 36, 62, 0.84)' },
      { pos: 108, width: 48, color: 'rgba(46, 32, 24, 0.86)' },
      { pos: 170, width: 8, color: 'rgba(252, 248, 242, 0.96)' },
      { pos: 186, width: 4, color: 'rgba(32, 48, 68, 0.85)' },
      { pos: 204, width: 32, color: 'rgba(208, 166, 122, 0.72)' },
    ];
  } else if (normalized === '#203254' || normalized === '#253147') {
    base = '#1A2B4B';
    stripeDefs = [
      { pos: 0, width: 58, color: 'rgba(36, 68, 114, 0.86)' },
      { pos: 64, width: 30, color: 'rgba(164, 34, 68, 0.86)' },
      { pos: 108, width: 50, color: 'rgba(16, 48, 40, 0.88)' },
      { pos: 170, width: 8, color: 'rgba(248, 243, 235, 0.95)' },
      { pos: 186, width: 4, color: 'rgba(218, 176, 98, 0.9)' },
      { pos: 204, width: 32, color: 'rgba(16, 26, 48, 0.85)' },
    ];
  }

  cCtx.fillStyle = base;
  cCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#7C7C7C';
  bCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#DCDCDC';
  rCtx.fillRect(0, 0, size, size);

  const period = 256;
  // Crisp warp bands
  for (let offset = 0; offset < size; offset += period) {
    for (const s of stripeDefs) {
      cCtx.fillStyle = s.color;
      cCtx.fillRect(offset + s.pos, 0, s.width, size);
    }
  }

  // Crisp weft crossing bands with authentic twill thread separation so colors stay vibrant and checks separate cleanly
  for (let offset = 0; offset < size; offset += period) {
    for (const s of stripeDefs) {
      cCtx.fillStyle = s.color;
      cCtx.globalAlpha = 0.68;
      cCtx.fillRect(0, offset + s.pos, size, s.width);
      cCtx.globalAlpha = 1;
    }
  }

  // Sharp hairline check borders for photographic definition between tartan blocks
  for (let offset = 0; offset < size; offset += period) {
    cCtx.fillStyle = 'rgba(255, 246, 240, 0.22)';
    cCtx.fillRect(offset + 62, 0, 2, size);
    cCtx.fillRect(0, offset + 62, size, 2);
    cCtx.fillStyle = 'rgba(24, 6, 14, 0.34)';
    cCtx.fillRect(offset + 106, 0, 2, size);
    cCtx.fillRect(0, offset + 106, size, 2);
  }

  // Crisp woven herringbone twill threads on color, bump, and subtle roughness maps
  for (let y = 0; y < size; y += 3) {
    cCtx.fillStyle = y % 6 === 0 ? 'rgba(255,255,255,0.048)' : 'rgba(18,4,10,0.068)';
    cCtx.fillRect(0, y, size, 1.5);
    bCtx.fillStyle = y % 6 === 0 ? '#A6A6A6' : '#5C5C5C';
    bCtx.fillRect(0, y, size, 1.5);
  }
  for (let x = 0; x < size; x += 3) {
    cCtx.fillStyle = x % 6 === 0 ? 'rgba(255,255,255,0.036)' : 'rgba(18,4,10,0.048)';
    cCtx.fillRect(x, 0, 1.5, size);
    bCtx.fillStyle = x % 6 === 0 ? 'rgba(220,220,220,0.38)' : 'rgba(60,60,60,0.38)';
    bCtx.fillRect(x, 0, 1.5, size);
  }

  // Subtle woven fiber variation
  for (let i = 0; i < 6500; i++) {
    const x = rng() * size;
    const y = rng() * size;
    cCtx.fillStyle = rng() > 0.5 ? 'rgba(255,255,255,0.025)' : 'rgba(0,0,0,0.032)';
    cCtx.fillRect(x, y, 2, 2);
  }

  return {
    map: finalizeColorTexture(cCanvas),
    bumpMap: finalizeDataTexture(bCanvas),
    roughnessMap: finalizeDataTexture(rCanvas),
  };
}

function drawStoneMosaicE(
  cCtx: CanvasRenderingContext2D,
  bCtx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scale = 1
) {
  const pebbleOffsets: [number, number, number, number][] = [
    [-16, -24, 5.2, 4.1],
    [-16, -12, 4.9, 4.4],
    [-16, 0, 5.1, 4.0],
    [-16, 12, 4.8, 4.3],
    [-16, 24, 5.2, 4.1],
    [-5, -24, 4.8, 3.8],
    [6, -24, 5.0, 3.9],
    [17, -23, 4.6, 3.8],
    [-5, 0, 4.7, 3.8],
    [6, 0, 4.8, 3.7],
    [14, 0, 4.2, 3.6],
    [-5, 24, 4.9, 3.9],
    [6, 24, 5.0, 3.8],
    [17, 23, 4.7, 3.9],
  ];

  const stoneColors = ['#6D655E', '#575049', '#7E756B', '#4B453F', '#8C8277'];

  cCtx.save();
  cCtx.translate(cx, cy);
  cCtx.scale(scale, scale);

  bCtx.save();
  bCtx.translate(cx, cy);
  bCtx.scale(scale, scale);

  pebbleOffsets.forEach(([ox, oy, rx, ry], idx) => {
    const rot = ((idx * 37) % 10) * 0.12 - 0.5;
    cCtx.save();
    cCtx.translate(ox + 1.2, oy + 1.4);
    cCtx.rotate(rot);
    cCtx.fillStyle = 'rgba(28, 25, 23, 0.25)';
    cCtx.beginPath();
    cCtx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    cCtx.fill();
    cCtx.restore();

    cCtx.save();
    cCtx.translate(ox, oy);
    cCtx.rotate(rot);
    cCtx.fillStyle = stoneColors[idx % stoneColors.length];
    cCtx.beginPath();
    cCtx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    cCtx.fill();
    cCtx.fillStyle = 'rgba(255,255,255,0.22)';
    cCtx.beginPath();
    cCtx.ellipse(-rx * 0.28, -ry * 0.28, rx * 0.35, ry * 0.28, 0, 0, Math.PI * 2);
    cCtx.fill();
    cCtx.restore();

    bCtx.save();
    bCtx.translate(ox, oy);
    bCtx.rotate(rot);
    bCtx.fillStyle = '#DEDEDE';
    bCtx.beginPath();
    bCtx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    bCtx.fill();
    bCtx.restore();
  });

  cCtx.restore();
  bCtx.restore();
}

export function createStoneMatTextures(hex: string): ProceduralTextureSet {
  const size = 1024;
  const rng = seededRandom(77 + hex.charCodeAt(1));
  const [cCanvas, cCtx] = createCanvas(size);
  const [bCanvas, bCtx] = createCanvas(size);

  cCtx.fillStyle = hex;
  cCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  for (let i = 0; i < 28; i++) {
    cCtx.strokeStyle = i % 2 === 0 ? 'rgba(255,255,255,0.09)' : 'rgba(40,35,30,0.075)';
    cCtx.lineWidth = 1.2 + rng() * 3;
    cCtx.beginPath();
    let x = rng() * size;
    let y = rng() * size;
    cCtx.moveTo(x, y);
    for (let s = 0; s < 5; s++) {
      x += (rng() - 0.5) * 220;
      y += (rng() - 0.5) * 220;
      cCtx.lineTo(x, y);
    }
    cCtx.stroke();
  }

  for (let i = 0; i < 18000; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const r = 0.6 + rng() * 2.1;
    const roll = rng();
    if (roll < 0.35) {
      cCtx.fillStyle = 'rgba(245,242,235,0.22)';
    } else if (roll < 0.7) {
      cCtx.fillStyle = 'rgba(55,50,46,0.18)';
    } else {
      cCtx.fillStyle = 'rgba(130,122,112,0.16)';
    }
    cCtx.beginPath();
    cCtx.arc(x, y, r, 0, Math.PI * 2);
    cCtx.fill();

    const bv = Math.floor(92 + rng() * 82);
    bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
    bCtx.fillRect(x, y, 2.2, 2.2);
  }

  drawStoneMosaicE(cCtx, bCtx, size * 0.16, size * 0.82, 1.35);

  return {
    map: finalizeColorTexture(cCanvas),
    bumpMap: finalizeDataTexture(bCanvas),
  };
}

export function createCorkMatTextures(baseHex = '#C69666'): ProceduralTextureSet {
  const size = 1024;
  const rng = seededRandom(511 + baseHex.charCodeAt(1));
  const [cCanvas, cCtx] = createCanvas(size);
  const [bCanvas, bCtx] = createCanvas(size);

  cCtx.fillStyle = baseHex;
  cCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#868686';
  bCtx.fillRect(0, 0, size, size);

  const tones =
    baseHex.toUpperCase() === '#9D6E42'
      ? ['#7E522B', '#B07F50', '#694120', '#8F6036', '#BC8D5F', '#4E3119']
      : ['#A97848', '#D7AA79', '#8E5F34', '#B98856', '#E0BA8E', '#754C26'];

  for (let i = 0; i < 16000; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const w = 1.8 + rng() * 5.5;
    const h = 1.2 + rng() * 3.2;
    cCtx.fillStyle = tones[i % tones.length];
    cCtx.globalAlpha = 0.48 + rng() * 0.42;
    cCtx.fillRect(x, y, w, h);

    const bv = Math.floor(88 + rng() * 88);
    bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
    bCtx.fillRect(x, y, w, h);
  }
  cCtx.globalAlpha = 1;

  // Delicate botanical laser line accent matching catalog Cork Yoga Mat
  cCtx.strokeStyle = 'rgba(54, 34, 18, 0.36)';
  cCtx.lineWidth = 2.4;
  cCtx.beginPath();
  cCtx.moveTo(size * 0.25, size * 0.5);
  cCtx.lineTo(size * 0.75, size * 0.5);
  cCtx.stroke();

  return {
    map: finalizeColorTexture(cCanvas),
    bumpMap: finalizeDataTexture(bCanvas),
  };
}

export function createPrintedMatTextures(baseHex: string): ProceduralTextureSet {
  const size = 1024;
  const rng = seededRandom(89 + baseHex.charCodeAt(1));
  const [cCanvas, cCtx] = createCanvas(size);
  const [bCanvas, bCtx] = createCanvas(size);

  cCtx.fillStyle = baseHex;
  cCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  const leafColors = isDarkHex(baseHex)
    ? ['#628C80', '#DF9982', '#D8C7B6', '#466A61']
    : ['#2E5C55', '#E88D6D', '#4A7C70', '#D9A79C'];

  for (let i = 0; i < 48; i++) {
    cCtx.save();
    cCtx.translate(rng() * size, rng() * size);
    cCtx.rotate(rng() * Math.PI * 2);
    cCtx.fillStyle = leafColors[i % leafColors.length];
    cCtx.globalAlpha = 0.84;
    cCtx.beginPath();
    cCtx.ellipse(0, 0, 32 + rng() * 44, 13 + rng() * 20, 0, 0, Math.PI * 2);
    cCtx.fill();
    cCtx.restore();
  }
  cCtx.globalAlpha = 1;

  for (let i = 0; i < 7000; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const bv = Math.floor(114 + rng() * 28);
    bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
    bCtx.fillRect(x, y, 2, 2);
  }

  return {
    map: finalizeColorTexture(cCanvas),
    bumpMap: finalizeDataTexture(bCanvas),
  };
}

export function createFabricTexture(hex: string, withBrandTag = false): ProceduralTextureSet {
  const size = 512;
  const [cCanvas, cCtx] = createCanvas(size);
  const [bCanvas, bCtx] = createCanvas(size);

  cCtx.fillStyle = hex;
  cCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  for (let y = 0; y < size; y += 3) {
    cCtx.fillStyle = y % 6 === 0 ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.07)';
    cCtx.fillRect(0, y, size, 1.5);
    bCtx.fillStyle = y % 6 === 0 ? '#A6A6A6' : '#5E5E5E';
    bCtx.fillRect(0, y, size, 1.5);
  }
  for (let x = 0; x < size; x += 4) {
    cCtx.fillStyle = 'rgba(255,255,255,0.045)';
    cCtx.fillRect(x, 0, 1.5, size);
  }

  cCtx.strokeStyle = 'rgba(255,255,255,0.28)';
  cCtx.lineWidth = 2;
  cCtx.setLineDash([5, 3]);
  cCtx.beginPath();
  cCtx.moveTo(0, 16);
  cCtx.lineTo(size, 16);
  cCtx.moveTo(0, size - 16);
  cCtx.lineTo(size, size - 16);
  cCtx.stroke();
  cCtx.setLineDash([]);

  if (withBrandTag) {
    cCtx.fillStyle = '#1E1D21';
    cCtx.fillRect(size * 0.36, size * 0.34, size * 0.28, size * 0.32);
    cCtx.strokeStyle = 'rgba(255,255,255,0.24)';
    cCtx.lineWidth = 1.6;
    cCtx.strokeRect(size * 0.36 + 4, size * 0.34 + 4, size * 0.28 - 8, size * 0.32 - 8);
    stampRealYmtLogo(cCtx, size * 0.5, size * 0.5, 56, '#FAF8F5', 0.92);
  }

  return {
    map: finalizeColorTexture(cCanvas, 2, 1),
    bumpMap: finalizeDataTexture(bCanvas, 2, 1),
  };
}

export function createEvaGridTexture(hex: string): ProceduralTextureSet {
  const size = 512;
  const [cCanvas, cCtx] = createCanvas(size);
  const [bCanvas, bCtx] = createCanvas(size);

  cCtx.fillStyle = hex;
  cCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#585858';
  bCtx.fillRect(0, 0, size, size);

  const step = 24;
  for (let y = 0; y < size; y += step) {
    for (let x = 0; x < size; x += step) {
      cCtx.fillStyle = 'rgba(255,255,255,0.09)';
      cCtx.fillRect(x + 2, y + 2, step - 4, step - 4);
      cCtx.fillStyle = 'rgba(0,0,0,0.08)';
      cCtx.fillRect(x + 3, y + step - 4, step - 6, 2);

      bCtx.fillStyle = '#E6E6E6';
      bCtx.fillRect(x + 2, y + 2, step - 4, step - 4);
    }
  }

  return {
    map: finalizeColorTexture(cCanvas, 3, 2),
    bumpMap: finalizeDataTexture(bCanvas, 3, 2),
  };
}

export function createBallTexture(hex: string): ProceduralTextureSet {
  const size = 512;
  const [cCanvas, cCtx] = createCanvas(size);
  const [bCanvas, bCtx] = createCanvas(size);

  cCtx.fillStyle = hex;
  cCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  // Fine anti-burst satin PVC matte finish
  const rng = seededRandom(99 + hex.charCodeAt(1));
  for (let i = 0; i < 6000; i++) {
    const x = rng() * size;
    const y = rng() * size;
    cCtx.fillStyle = rng() > 0.5 ? 'rgba(255,255,255,0.022)' : 'rgba(0,0,0,0.022)';
    cCtx.fillRect(x, y, 2, 2);
  }

  // Authentic clean circular YM emblem print (zero text strings)
  stampRealYmtLogo(cCtx, size * 0.5, size * 0.5, 86, isDarkHex(hex) ? '#FAF8F5' : '#FFFFFF', 0.88);

  return {
    map: finalizeColorTexture(cCanvas),
    bumpMap: finalizeDataTexture(bCanvas),
  };
}

export function createDumbbellLabelTexture(hex: string, kgText: string): THREE.CanvasTexture {
  const size = 384;
  const [cCanvas, cCtx] = createCanvas(size);
  cCtx.fillStyle = hex;
  cCtx.fillRect(0, 0, size, size);

  const rng = seededRandom(123 + hex.charCodeAt(1));
  for (let i = 0; i < 3200; i++) {
    cCtx.fillStyle = rng() > 0.5 ? 'rgba(255,255,255,0.025)' : 'rgba(0,0,0,0.028)';
    cCtx.fillRect(rng() * size, rng() * size, 2, 2);
  }

  const ink = isDarkHex(hex) ? 'rgba(255,255,255,0.9)' : 'rgba(42,36,34,0.84)';
  stampRealYmtLogo(cCtx, size * 0.5, size * 0.36, 74, isDarkHex(hex) ? '#FAF8F5' : '#31254D', 0.9);
  cCtx.fillStyle = ink;
  cCtx.font = '700 42px "Plus Jakarta Sans", sans-serif';
  cCtx.textAlign = 'center';
  cCtx.fillText(kgText, size * 0.5, size * 0.68);

  return finalizeColorTexture(cCanvas);
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 512;
  const [canvas, ctx] = createCanvas(size);
  const grad = ctx.createRadialGradient(size / 2, size / 2, 16, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(26, 20, 18, 0.34)');
  grad.addColorStop(0.5, 'rgba(26, 20, 18, 0.14)');
  grad.addColorStop(0.82, 'rgba(26, 20, 18, 0.04)');
  grad.addColorStop(1, 'rgba(26, 20, 18, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}
