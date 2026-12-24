import * as THREE from 'three';

function createCanvas(size = 256): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  repeatX = 1,
  repeatY = 1,
  isColor = true
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 4;
  if (isColor) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.needsUpdate = true;
  return tex;
}

export interface ProceduralTextures {
  snowMap: THREE.CanvasTexture;
  snowBump: THREE.CanvasTexture;
  cobbleMap: THREE.CanvasTexture;
  cobbleBump: THREE.CanvasTexture;
  woodLogMap: THREE.CanvasTexture;
  woodLogBump: THREE.CanvasTexture;
  roofSlateMap: THREE.CanvasTexture;
  iceMap: THREE.CanvasTexture;
  iceRoughness: THREE.CanvasTexture;
  brickMap: THREE.CanvasTexture;
  windowGlowMap: THREE.CanvasTexture;
  candyStripeMap: THREE.CanvasTexture;
  glowSprite: THREE.CanvasTexture;
  snowflakeSprite: THREE.CanvasTexture;
  dispose: () => void;
}

let cached: ProceduralTextures | null = null;

export function getProceduralTextures(): ProceduralTextures {
  if (cached) return cached;

  // 1. Sparkling Snow Albedo + Bump
  const [snowC, sCtx] = createCanvas(512);
  const [snowB, sbCtx] = createCanvas(512);
  sCtx.fillStyle = '#e7eff7';
  sCtx.fillRect(0, 0, 512, 512);
  sbCtx.fillStyle = '#808080';
  sbCtx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 4000; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const r = 4 + Math.random() * 18;
    const v = 225 + Math.floor(Math.random() * 26);
    const blueBoost = Math.min(255, v + 8);
    sCtx.fillStyle = `rgba(${v},${v + 2},${blueBoost},0.16)`;
    sCtx.beginPath();
    sCtx.arc(x, y, r, 0, Math.PI * 2);
    sCtx.fill();

    const bv = 100 + Math.floor(Math.random() * 55);
    sbCtx.fillStyle = `rgba(${bv},${bv},${bv},0.18)`;
    sbCtx.beginPath();
    sbCtx.arc(x, y, r, 0, Math.PI * 2);
    sbCtx.fill();
  }
  // Tiny ice crystal glints
  for (let i = 0; i < 900; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    sCtx.fillStyle = 'rgba(255,255,255,0.75)';
    sCtx.fillRect(x, y, 1.5, 1.5);
  }
  const snowMap = finalizeTexture(snowC, 18, 18, true);
  const snowBump = finalizeTexture(snowB, 18, 18, false);

  // 2. Snow-dusted Cobblestone Plaza
  const [cobC, cCtx] = createCanvas(512);
  const [cobB, cbCtx] = createCanvas(512);
  cCtx.fillStyle = '#d3dfec'; // snowy mortar
  cCtx.fillRect(0, 0, 512, 512);
  cbCtx.fillStyle = '#383838';
  cbCtx.fillRect(0, 0, 512, 512);
  const rows = 8;
  const rowH = 512 / rows;
  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * 32;
    const cols = 6;
    const colW = 512 / cols;
    for (let c = -1; c <= cols; c++) {
      const x = c * colW + offset + 4;
      const y = r * rowH + 4;
      const w = colW - 8;
      const h = rowH - 8;
      const shade = 82 + Math.floor(Math.random() * 38);
      cCtx.fillStyle = `rgb(${shade + 4},${shade + 2},${shade + 6})`;
      cCtx.beginPath();
      cCtx.roundRect(x, y, w, h, 9);
      cCtx.fill();

      // Frost edge dusting
      if (Math.random() > 0.35) {
        cCtx.fillStyle = 'rgba(225,235,246,0.3)';
        cCtx.beginPath();
        cCtx.roundRect(x + 2, y + 2, w - 4, h * 0.35, 6);
        cCtx.fill();
      }

      const bs = 165 + Math.floor(Math.random() * 55);
      cbCtx.fillStyle = `rgb(${bs},${bs},${bs})`;
      cbCtx.beginPath();
      cbCtx.roundRect(x, y, w, h, 9);
      cbCtx.fill();
    }
  }
  const cobbleMap = finalizeTexture(cobC, 6, 6, true);
  const cobbleBump = finalizeTexture(cobB, 6, 6, false);

  // 3. Timber Cabin Wood Logs
  const [logC, lCtx] = createCanvas(256);
  const [logB, lbCtx] = createCanvas(256);
  lCtx.fillStyle = '#5c3c24';
  lCtx.fillRect(0, 0, 256, 256);
  lbCtx.fillStyle = '#707070';
  lbCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 8; i++) {
    const y = i * 32;
    const grad = lCtx.createLinearGradient(0, y, 0, y + 32);
    grad.addColorStop(0, '#3e2715');
    grad.addColorStop(0.25, '#784f30');
    grad.addColorStop(0.55, '#684226');
    grad.addColorStop(1, '#362011');
    lCtx.fillStyle = grad;
    lCtx.fillRect(0, y, 256, 32);

    // Subtle grain streaks
    for (let g = 0; g < 18; g++) {
      lCtx.strokeStyle = `rgba(30,15,6,${0.12 + Math.random() * 0.14})`;
      lCtx.beginPath();
      const gy = y + 3 + Math.random() * 26;
      lCtx.moveTo(0, gy);
      lCtx.lineTo(256, gy + (Math.random() - 0.5) * 3);
      lCtx.stroke();
    }

    const bg = lbCtx.createLinearGradient(0, y, 0, y + 32);
    bg.addColorStop(0, '#181818');
    bg.addColorStop(0.5, '#eaeaea');
    bg.addColorStop(1, '#181818');
    lbCtx.fillStyle = bg;
    lbCtx.fillRect(0, y, 256, 32);
  }
  const woodLogMap = finalizeTexture(logC, 2, 1.5, true);
  const woodLogBump = finalizeTexture(logB, 2, 1.5, false);

  // 4. Roof Slate Shingles
  const [roofC, rCtx] = createCanvas(256);
  rCtx.fillStyle = '#2d3540';
  rCtx.fillRect(0, 0, 256, 256);
  for (let r = 0; r < 10; r++) {
    const y = r * 26;
    const off = (r % 2) * 16;
    for (let c = -1; c < 9; c++) {
      const s = 38 + Math.floor(Math.random() * 24);
      rCtx.fillStyle = `rgb(${s},${s + 7},${s + 16})`;
      rCtx.fillRect(c * 32 + off + 1, y + 1, 30, 24);
      if (Math.random() > 0.55) {
        rCtx.fillStyle = 'rgba(220,234,248,0.22)';
        rCtx.fillRect(c * 32 + off + 1, y + 1, 30, 7);
      }
    }
  }
  const roofSlateMap = finalizeTexture(roofC, 3, 2, true);

  // 5. Frozen Lake Ice + Cracks
  const [iceC, iCtx] = createCanvas(512);
  const [iceR, irCtx] = createCanvas(512);
  const ig = iCtx.createRadialGradient(256, 256, 40, 256, 256, 340);
  ig.addColorStop(0, '#9bd2ec');
  ig.addColorStop(0.6, '#6eaed1');
  ig.addColorStop(1, '#c3dfee');
  iCtx.fillStyle = ig;
  iCtx.fillRect(0, 0, 512, 512);
  irCtx.fillStyle = '#181818';
  irCtx.fillRect(0, 0, 512, 512);
  // Subtle frost swirls & cracks
  for (let i = 0; i < 24; i++) {
    iCtx.strokeStyle = 'rgba(240,250,255,0.45)';
    iCtx.lineWidth = 0.8 + Math.random() * 1.3;
    let cx = Math.random() * 512;
    let cy = Math.random() * 512;
    iCtx.beginPath();
    iCtx.moveTo(cx, cy);
    for (let s = 0; s < 5; s++) {
      cx += (Math.random() - 0.5) * 70;
      cy += (Math.random() - 0.5) * 70;
      iCtx.lineTo(cx, cy);
    }
    iCtx.stroke();

    irCtx.strokeStyle = 'rgba(180,180,180,0.4)';
    irCtx.lineWidth = 2;
    irCtx.beginPath();
    irCtx.moveTo(cx, cy);
    irCtx.lineTo(cx + 25, cy - 18);
    irCtx.stroke();
  }
  const iceMap = finalizeTexture(iceC, 1, 1, true);
  const iceRoughness = finalizeTexture(iceR, 1, 1, false);

  // 6. Stone Chimney Brick
  const [brickC, bCtx] = createCanvas(256);
  bCtx.fillStyle = '#9aa0a8';
  bCtx.fillRect(0, 0, 256, 256);
  for (let r = 0; r < 10; r++) {
    const off = (r % 2) * 20;
    for (let c = -1; c < 7; c++) {
      const sh = 95 + Math.floor(Math.random() * 48);
      bCtx.fillStyle = `rgb(${sh + 12},${sh + 4},${sh - 2})`;
      bCtx.beginPath();
      bCtx.roundRect(c * 42 + off + 2, r * 26 + 2, 38, 22, 4);
      bCtx.fill();
    }
  }
  const brickMap = finalizeTexture(brickC, 1.5, 2, true);

  // 7. Warm Lit Window Texture
  const [winC, wCtx] = createCanvas(256);
  const wg = wCtx.createLinearGradient(0, 0, 0, 256);
  wg.addColorStop(0, '#ffe8aa');
  wg.addColorStop(0.55, '#ffb952');
  wg.addColorStop(1, '#d97a26');
  wCtx.fillStyle = wg;
  wCtx.fillRect(0, 0, 256, 256);
  // Subtle curtain edges
  wCtx.fillStyle = 'rgba(110,45,18,0.45)';
  wCtx.fillRect(0, 0, 38, 256);
  wCtx.fillRect(218, 0, 38, 256);
  // Warm window muntin bars
  wCtx.fillStyle = '#362115';
  wCtx.fillRect(120, 0, 16, 256);
  wCtx.fillRect(0, 120, 256, 16);
  // Frost bottom corners
  wCtx.fillStyle = 'rgba(235,245,255,0.22)';
  wCtx.beginPath();
  wCtx.arc(20, 240, 58, 0, Math.PI * 2);
  wCtx.arc(236, 240, 58, 0, Math.PI * 2);
  wCtx.fill();
  const windowGlowMap = finalizeTexture(winC, 1, 1, true);
  windowGlowMap.wrapS = THREE.ClampToEdgeWrapping;
  windowGlowMap.wrapT = THREE.ClampToEdgeWrapping;

  // 8. Candy Cane Stripe
  const [candyC, caCtx] = createCanvas(128);
  caCtx.fillStyle = '#f8f5f0';
  caCtx.fillRect(0, 0, 128, 128);
  caCtx.strokeStyle = '#c81e2b';
  caCtx.lineWidth = 22;
  for (let i = -128; i < 256; i += 44) {
    caCtx.beginPath();
    caCtx.moveTo(i, 0);
    caCtx.lineTo(i + 128, 128);
    caCtx.stroke();
  }
  const candyStripeMap = finalizeTexture(candyC, 1, 3, true);

  // 9. Soft Radial Glow Sprite (for bokeh fairy lights & star flares!)
  const [glC, gCtx] = createCanvas(128);
  const gg = gCtx.createRadialGradient(64, 64, 2, 64, 64, 62);
  gg.addColorStop(0, 'rgba(255,255,255,1)');
  gg.addColorStop(0.22, 'rgba(255,240,196,0.8)');
  gg.addColorStop(0.55, 'rgba(255,205,120,0.22)');
  gg.addColorStop(1, 'rgba(255,190,90,0)');
  gCtx.fillStyle = gg;
  gCtx.fillRect(0, 0, 128, 128);
  const glowSprite = new THREE.CanvasTexture(glC);
  glowSprite.needsUpdate = true;

  // 10. Soft Snowflake Particle Sprite
  const [sfC, sfCtx] = createCanvas(64);
  const sfg = sfCtx.createRadialGradient(32, 32, 1, 32, 32, 28);
  sfg.addColorStop(0, 'rgba(255,255,255,1)');
  sfg.addColorStop(0.45, 'rgba(235,246,255,0.8)');
  sfg.addColorStop(1, 'rgba(215,235,255,0)');
  sfCtx.fillStyle = sfg;
  sfCtx.fillRect(0, 0, 64, 64);
  const snowflakeSprite = new THREE.CanvasTexture(sfC);
  snowflakeSprite.needsUpdate = true;

  cached = {
    snowMap,
    snowBump,
    cobbleMap,
    cobbleBump,
    woodLogMap,
    woodLogBump,
    roofSlateMap,
    iceMap,
    iceRoughness,
    brickMap,
    windowGlowMap,
    candyStripeMap,
    glowSprite,
    snowflakeSprite,
    dispose: () => {
      [
        snowMap, snowBump, cobbleMap, cobbleBump, woodLogMap, woodLogBump,
        roofSlateMap, iceMap, iceRoughness, brickMap, windowGlowMap,
        candyStripeMap, glowSprite, snowflakeSprite,
      ].forEach((t) => t.dispose());
      cached = null;
    },
  };

  return cached;
}
