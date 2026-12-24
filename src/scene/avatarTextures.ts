import * as THREE from 'three';

const faceCache = new Map<string, THREE.CanvasTexture>();
let fairIsleCache: THREE.CanvasTexture | null = null;
let brocadeCache: THREE.CanvasTexture | null = null;
let burgundyTextCache: THREE.CanvasTexture | null = null;
let baggyPantCache: THREE.CanvasTexture | null = null;

/** High-resolution ultra-cute aesthetic anime Roblox face texture (dead-center aligned) */
export function getAnimeFaceTexture(
  skinTone: string,
  style: 'male' | 'female',
  blushStrength = 0.72
): THREE.CanvasTexture {
  const key = `v2_${skinTone}_${style}_${blushStrength}`;
  const hit = faceCache.get(key);
  if (hit) return hit;

  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;

  // Transparent background outside face features so skin tone matches seamlessly!
  ctx.clearRect(0, 0, size, size);

  // Airbrushed soft peach-pink blush cheeks
  const drawBlush = (cx: number, cy: number, rx: number, ry: number) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(1, ry / rx);
    const g = ctx.createRadialGradient(0, 0, 4, 0, 0, rx);
    g.addColorStop(0, `rgba(255, 138, 158, ${style === 'female' ? blushStrength * 0.78 : blushStrength * 0.52})`);
    g.addColorStop(0.6, `rgba(255, 160, 178, ${style === 'female' ? blushStrength * 0.3 : blushStrength * 0.18})`);
    g.addColorStop(1, 'rgba(255, 160, 178, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Cute soft anime blush highlight strokes
    ctx.strokeStyle = `rgba(240, 118, 140, ${style === 'female' ? 0.38 : 0.22})`;
    ctx.lineWidth = 3.2;
    ctx.lineCap = 'round';
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.moveTo(cx + i * 16 - 4, cy + 7);
      ctx.lineTo(cx + i * 16 + 5, cy - 6);
      ctx.stroke();
    }
  };
  drawBlush(156, 336, 70, 34);
  drawBlush(356, 336, 70, 34);

  // Ultra-cute glossy anime doe eye
  const drawEye = (cx: number, cy: number, side: -1 | 1) => {
    ctx.save();
    ctx.translate(cx, cy);

    const w = style === 'female' ? 96 : 86;
    const h = style === 'female' ? 78 : 62;

    // Delicate double-eyelid crease line above eye
    ctx.strokeStyle = 'rgba(130, 88, 92, 0.38)';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, -10, w * 0.54, Math.PI * 1.18, Math.PI * 1.82);
    ctx.stroke();

    // Clean soft sclera
    ctx.fillStyle = '#fcfcff';
    ctx.beginPath();
    ctx.roundRect(-w * 0.5, -h * 0.46, w, h * 0.9, [30, 30, 24, 24]);
    ctx.fill();

    // Deep glossy velvet iris with soft warm lower glow
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(-w * 0.48, -h * 0.44, w * 0.96, h * 0.86, [28, 28, 22, 22]);
    ctx.clip();

    const irisG = ctx.createLinearGradient(0, -h * 0.45, 0, h * 0.44);
    irisG.addColorStop(0, '#0e0c14');
    irisG.addColorStop(0.5, '#1d182b');
    irisG.addColorStop(0.85, style === 'female' ? '#5e4361' : '#3a354d');
    irisG.addColorStop(1, style === 'female' ? '#9e728b' : '#615d78');
    ctx.fillStyle = irisG;
    ctx.beginPath();
    ctx.ellipse(0, 4, w * 0.36, h * 0.52, 0, 0, Math.PI * 2);
    ctx.fill();

    // Soft crescent lower eye glow
    ctx.fillStyle = style === 'female' ? 'rgba(255, 226, 240, 0.42)' : 'rgba(210, 225, 255, 0.34)';
    ctx.beginPath();
    ctx.ellipse(0, h * 0.25, w * 0.24, h * 0.14, 0, 0, Math.PI * 2);
    ctx.fill();

    // Big sparkling white primary catchlight
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(-side * 13, -h * 0.13, style === 'female' ? 12 : 9, style === 'female' ? 10 : 8, -0.25, 0, Math.PI * 2);
    ctx.fill();
    // Tiny secondary sparkle star dot
    ctx.beginPath();
    ctx.arc(side * 16, h * 0.12, style === 'female' ? 6 : 4.5, 0, Math.PI * 2);
    ctx.fill();
    // Soft tiny dot near upper center
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath();
    ctx.arc(side * 5, -h * 0.22, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Thick dreamy curved upper lash line
    ctx.fillStyle = '#140f17';
    ctx.beginPath();
    ctx.moveTo(-w * 0.55, -h * 0.1);
    ctx.quadraticCurveTo(0, -h * 0.66, w * 0.55, -h * 0.1);
    ctx.quadraticCurveTo(0, -h * 0.34, -w * 0.55, -h * 0.1);
    ctx.closePath();
    ctx.fill();

    // Cute winged lashes
    if (style === 'female') {
      ctx.strokeStyle = '#140f17';
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(side * w * 0.45, -h * 0.18);
      ctx.lineTo(side * w * 0.63, -h * 0.34);
      ctx.moveTo(side * w * 0.48, -h * 0.02);
      ctx.lineTo(side * w * 0.62, -h * 0.08);
      ctx.stroke();
    } else {
      ctx.strokeStyle = '#140f17';
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(side * w * 0.45, -h * 0.15);
      ctx.lineTo(side * w * 0.57, -h * 0.24);
      ctx.stroke();
    }

    // Subtle soft lower lash contour
    ctx.strokeStyle = 'rgba(42, 26, 36, 0.5)';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(-w * 0.32, h * 0.4);
    ctx.quadraticCurveTo(0, h * 0.5, w * 0.32, h * 0.4);
    ctx.stroke();

    ctx.restore();
  };

  // Positioned right in the cute anime sweet-spot below bangs!
  drawEye(172, 286, -1);
  drawEye(340, 286, 1);

  // Soft expressive tilted eyebrows
  ctx.strokeStyle = 'rgba(62, 44, 42, 0.72)';
  ctx.lineWidth = style === 'female' ? 4.8 : 5.6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(140, 224);
  ctx.quadraticCurveTo(175, 210, 206, 222);
  ctx.moveTo(306, 222);
  ctx.quadraticCurveTo(337, 210, 372, 224);
  ctx.stroke();

  // Adorable tiny glossy kitty nose
  ctx.fillStyle = '#24181b';
  ctx.beginPath();
  ctx.ellipse(256, 330, style === 'female' ? 8.5 : 7, 5.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.65)';
  ctx.beginPath();
  ctx.arc(253, 328, 2.2, 0, Math.PI * 2);
  ctx.fill();

  // Sweet tiny cat-smile mouth
  ctx.strokeStyle = '#3d2428';
  ctx.lineWidth = 3.6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(240, 353);
  ctx.quadraticCurveTo(248, 363, 256, 351);
  ctx.quadraticCurveTo(264, 363, 272, 353);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  faceCache.set(key, tex);
  return tex;
}

/** Monochrome Fair Isle Nordic knit sweater pattern */
export function getFairIsleTexture(): THREE.CanvasTexture {
  if (fairIsleCache) return fairIsleCache;
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#f2f3f5';
  ctx.fillRect(0, 0, 512, 175);
  ctx.fillStyle = '#15171c';
  ctx.fillRect(0, 175, 512, 337);
  ctx.fillStyle = '#f2f3f5';
  for (let x = 0; x < 512; x += 32) {
    ctx.beginPath();
    ctx.moveTo(x + 16, 186);
    ctx.lineTo(x + 28, 206);
    ctx.lineTo(x + 16, 226);
    ctx.lineTo(x + 4, 206);
    ctx.closePath();
    ctx.fill();
  }
  ctx.strokeStyle = '#f2f3f5';
  ctx.lineWidth = 5;
  ctx.beginPath();
  for (let x = 0; x <= 512; x += 32) ctx.lineTo(x, x % 64 === 0 ? 242 : 262);
  ctx.stroke();
  ctx.fillStyle = '#eceef2';
  ctx.fillRect(0, 276, 512, 82);
  ctx.fillStyle = '#1d2026';
  for (let x = 18; x < 512; x += 96) {
    ctx.beginPath();
    ctx.roundRect(x, 304, 44, 24, 8);
    ctx.fill();
    ctx.fillRect(x + 4, 326, 8, 18);
    ctx.fillRect(x + 30, 326, 8, 18);
    ctx.beginPath();
    ctx.arc(x + 44, 302, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(x + 68, 300, 10, 10);
  }
  ctx.fillStyle = '#f2f3f5';
  for (let x = 0; x < 512; x += 24) {
    ctx.fillRect(x + 4, 372, 14, 7);
    ctx.fillRect(x + 10, 388, 8, 6);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  fairIsleCache = tex;
  return tex;
}

/** Crimson & gold holiday brocade bodice texture */
export function getCrimsonBrocadeTexture(): THREE.CanvasTexture {
  if (brocadeCache) return brocadeCache;
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  const g = ctx.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0, '#b91522');
  g.addColorStop(1, '#7a0a13');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 512);
  ctx.strokeStyle = 'rgba(236, 198, 106, 0.78)';
  ctx.lineWidth = 4;
  for (let i = 0; i < 6; i++) {
    const cx = 85 + (i % 3) * 170;
    const cy = 140 + Math.floor(i / 3) * 200;
    ctx.beginPath();
    ctx.arc(cx, cy, 42, 0, Math.PI * 1.4);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(cx + 16, cy - 12, 20, 8, 0.6, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(236, 198, 106, 0.45)';
    ctx.fill();
  }
  ctx.strokeStyle = '#f0cb72';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(0, 488);
  ctx.lineTo(512, 488);
  ctx.stroke();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  brocadeCache = tex;
  return tex;
}

/** Burgundy knit sweater with cream typography */
export function getBurgundyTextSweaterTexture(): THREE.CanvasTexture {
  if (burgundyTextCache) return burgundyTextCache;
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#6d0b14';
  ctx.fillRect(0, 0, 512, 512);
  ctx.fillStyle = 'rgba(0,0,0,0.14)';
  for (let x = 0; x < 512; x += 10) ctx.fillRect(x, 0, 3, 512);
  ctx.fillStyle = '#f2e8dc';
  ctx.font = 'bold 46px Georgia, serif';
  ctx.textAlign = 'center';
  const lines = ['FROM NOW', 'ON, YOU HAVE', 'ONLY HAPPY', 'THINGS!'];
  lines.forEach((line, i) => {
    const y = 175 + i * 62;
    ctx.fillText(line, 256, y);
    ctx.fillRect(102, y + 10, 308, 3.5);
  });
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  burgundyTextCache = tex;
  return tex;
}

const hairTexCache = new Map<string, THREE.CanvasTexture>();

/** Silky vertical hair-fiber texture with subtle anime sheen highlight & root/tip shading */
export function getHairStrandTexture(baseHex: string): THREE.CanvasTexture {
  const hit = hairTexCache.get(baseHex);
  if (hit) return hit;

  const w = 256;
  const h = 256;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, w, h);

  // Fine silky vertical hair strands
  for (let i = 0; i < 190; i++) {
    const x = Math.random() * w;
    const lw = 0.8 + Math.random() * 2.2;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.09)' : 'rgba(0,0,0,0.11)';
    ctx.fillRect(x, 0, lw, h);
  }

  // Subtle horizontal anime angel-ring specular highlight band
  const sheen = ctx.createLinearGradient(0, h * 0.25, 0, h * 0.52);
  sheen.addColorStop(0, 'rgba(255,255,255,0)');
  sheen.addColorStop(0.5, 'rgba(255,255,255,0.22)');
  sheen.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = sheen;
  ctx.fillRect(0, h * 0.25, w, h * 0.27);

  // Gentle depth darkening at very top root & very bottom edge
  const vGrad = ctx.createLinearGradient(0, 0, 0, h);
  vGrad.addColorStop(0, 'rgba(0,0,0,0.12)');
  vGrad.addColorStop(0.18, 'rgba(0,0,0,0)');
  vGrad.addColorStop(0.85, 'rgba(0,0,0,0)');
  vGrad.addColorStop(1, 'rgba(0,0,0,0.18)');
  ctx.fillStyle = vGrad;
  ctx.fillRect(0, 0, w, h);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  hairTexCache.set(baseHex, tex);
  return tex;
}

const nameplateCache = new Map<string, THREE.CanvasTexture>();

/** Crisp rounded translucent pill nameplate texture (pure WebGL sprite — zero React 19 Html root errors!) */
export function getNameplateTexture(label: string, isLocal = false): THREE.CanvasTexture {
  const key = `${isLocal ? 'L' : 'R'}:${label}`;
  const hit = nameplateCache.get(key);
  if (hit) return hit;

  const w = 512;
  const h = 112;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, w, h);

  ctx.font = '600 40px system-ui, -apple-system, Segoe UI, sans-serif';
  const metrics = ctx.measureText(label);
  const pillW = Math.min(w - 20, Math.max(180, metrics.width + 72));
  const pillH = 74;
  const px = (w - pillW) / 2;
  const py = (h - pillH) / 2;

  // Translucent dark glass pill
  ctx.fillStyle = isLocal ? 'rgba(10, 18, 36, 0.78)' : 'rgba(12, 20, 38, 0.82)';
  ctx.beginPath();
  ctx.roundRect(px, py, pillW, pillH, pillH / 2);
  ctx.fill();

  // Crisp subtle rim border
  ctx.strokeStyle = isLocal ? 'rgba(252, 211, 77, 0.55)' : 'rgba(255, 255, 255, 0.35)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(px, py, pillW, pillH, pillH / 2);
  ctx.stroke();

  // Crisp readable label
  ctx.fillStyle = isLocal ? '#fef3c7' : '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, w / 2, h / 2 + 2, pillW - 44);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  nameplateCache.set(key, tex);
  return tex;
}

let frostTexCache: THREE.CanvasTexture | null = null;
let emeraldTexCache: THREE.CanvasTexture | null = null;
let plaidTexCache: THREE.CanvasTexture | null = null;

/** Shimmering ice-blue & silver snowflake dress/coat texture (Frost Princess / Ice Prince) */
export function getFrostSnowflakeTexture(): THREE.CanvasTexture {
  if (frostTexCache) return frostTexCache;
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  const g = ctx.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0, '#9bd4f2');
  g.addColorStop(0.55, '#6cb0dc');
  g.addColorStop(1, '#dceefb');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 512);

  // Delicate silver snowflake stamps
  ctx.strokeStyle = 'rgba(255,255,255,0.88)';
  ctx.lineWidth = 4;
  for (let i = 0; i < 8; i++) {
    const cx = 64 + (i % 4) * 128;
    const cy = 120 + Math.floor(i / 4) * 210;
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(a) * 34, cy + Math.sin(a) * 34);
      ctx.stroke();
    }
  }
  ctx.fillStyle = '#e8f4fc';
  ctx.fillRect(0, 470, 512, 42);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  frostTexCache = tex;
  return tex;
}

/** Deep emerald velvet with golden holly & stars texture */
export function getEmeraldGoldTexture(): THREE.CanvasTexture {
  if (emeraldTexCache) return emeraldTexCache;
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  const g = ctx.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0, '#1e6e46');
  g.addColorStop(1, '#0f3f27');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 512);

  ctx.strokeStyle = 'rgba(235, 198, 98, 0.8)';
  ctx.lineWidth = 4;
  for (let i = 0; i < 6; i++) {
    const cx = 86 + (i % 3) * 170;
    const cy = 150 + Math.floor(i / 3) * 190;
    ctx.beginPath();
    ctx.moveTo(cx, cy - 28);
    ctx.lineTo(cx + 22, cy);
    ctx.lineTo(cx, cy + 28);
    ctx.lineTo(cx - 22, cy);
    ctx.closePath();
    ctx.stroke();
    ctx.fillStyle = '#f0cc70';
    ctx.beginPath();
    ctx.arc(cx, cy, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#e6c15f';
  ctx.fillRect(0, 480, 512, 32);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  emeraldTexCache = tex;
  return tex;
}

/** Warm cozy rose/cocoa holiday tartan plaid texture */
export function getHolidayPlaidTexture(): THREE.CanvasTexture {
  if (plaidTexCache) return plaidTexCache;
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#99344c';
  ctx.fillRect(0, 0, 512, 512);

  // Cream & cocoa plaid grid
  for (let x = 0; x < 512; x += 64) {
    ctx.fillStyle = 'rgba(62, 20, 32, 0.42)';
    ctx.fillRect(x, 0, 26, 512);
    ctx.fillRect(0, x, 512, 26);
    ctx.fillStyle = 'rgba(246, 232, 214, 0.55)';
    ctx.fillRect(x + 36, 0, 5, 512);
    ctx.fillRect(0, x + 36, 512, 5);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  plaidTexCache = tex;
  return tex;
}

/** Soft wrinkled baggy cloth texture for relaxed Roblox-style winter pants */
export function getBaggyPantsTexture(baseHex = '#cfd4da'): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 18; i++) {
    const x = i * 14 + Math.random() * 6;
    const g = ctx.createLinearGradient(x - 10, 0, x + 10, 0);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(0.5, 'rgba(0,0,0,0.13)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - 10, 0, 20, 256);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  if (!baggyPantCache) baggyPantCache = tex;
  return tex;
}
