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
  repeat = 1,
  anisotropy = 4,
  isColor = true
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat, repeat);
  tex.anisotropy = anisotropy;
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/** Generate a tangent-space normal map from a grayscale height canvas using Sobel filter */
function heightToNormal(srcCanvas: HTMLCanvasElement, strength = 2.4, repeat = 1, aniso = 4): THREE.CanvasTexture {
  const w = srcCanvas.width;
  const h = srcCanvas.height;
  const sctx = srcCanvas.getContext('2d')!;
  const src = sctx.getImageData(0, 0, w, h).data;
  const [nCanvas, nctx] = createCanvas(w);
  const dstImg = nctx.createImageData(w, h);
  const dst = dstImg.data;

  const sample = (x: number, y: number) => {
    const wx = ((x % w) + w) % w;
    const wy = ((y % h) + h) % h;
    return src[(wy * w + wx) * 4] / 255;
  };

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const tl = sample(x - 1, y - 1);
      const t = sample(x, y - 1);
      const tr = sample(x + 1, y - 1);
      const l = sample(x - 1, y);
      const r = sample(x + 1, y);
      const bl = sample(x - 1, y + 1);
      const b = sample(x, y + 1);
      const br = sample(x + 1, y + 1);

      const dx = (tr + 2 * r + br - (tl + 2 * l + bl)) * strength;
      const dy = (bl + 2 * b + br - (tl + 2 * t + tr)) * strength;
      const dz = 1;
      const len = Math.hypot(dx, dy, dz) || 1;

      const idx = (y * w + x) * 4;
      dst[idx] = Math.round(((-dx / len) * 0.5 + 0.5) * 255);
      dst[idx + 1] = Math.round(((-dy / len) * 0.5 + 0.5) * 255);
      dst[idx + 2] = Math.round(((dz / len) * 0.5 + 0.5) * 255);
      dst[idx + 3] = 255;
    }
  }
  nctx.putImageData(dstImg, 0, 0);
  return finalizeTexture(nCanvas, repeat, aniso, false);
}

export interface TextureBundle {
  terrainDetail: THREE.CanvasTexture;
  terrainNormal: THREE.CanvasTexture;
  concrete: THREE.CanvasTexture;
  concreteNormal: THREE.CanvasTexture;
  wood: THREE.CanvasTexture;
  woodNormal: THREE.CanvasTexture;
  metalCorrugated: THREE.CanvasTexture;
  gunMetal: THREE.CanvasTexture;
  gunMetalNormal: THREE.CanvasTexture;
  fabric: THREE.CanvasTexture;
  fabricNormal: THREE.CanvasTexture;
  skin: THREE.CanvasTexture;
  skinNormal: THREE.CanvasTexture;
  bark: THREE.CanvasTexture;
  barkNormal: THREE.CanvasTexture;
  leafCluster: THREE.CanvasTexture;
  roofTiles: THREE.CanvasTexture;
  crate: THREE.CanvasTexture;
  asphalt: THREE.CanvasTexture;
  asphaltNormal: THREE.CanvasTexture;
  waterNormal: THREE.CanvasTexture;
  glooHex: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  targetRing: THREE.CanvasTexture;
  clouds: THREE.CanvasTexture;
  dispose: () => void;
}

export function createProceduralTextures(maxAnisotropy: number): TextureBundle {
  const aniso = Math.min(8, Math.max(1, maxAnisotropy));

  // 1. Terrain soil/grass micro detail + normal
  const [tc, tctx] = createCanvas(256);
  const [th, thctx] = createCanvas(256);
  tctx.fillStyle = '#dcdcd8';
  tctx.fillRect(0, 0, 256, 256);
  thctx.fillStyle = '#808080';
  thctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 6500; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const sz = 1 + Math.random() * 3.5;
    const s = 180 + Math.floor(Math.random() * 72);
    tctx.fillStyle = `rgb(${s},${s + Math.floor(Math.random() * 6)},${s - Math.floor(Math.random() * 10)})`;
    tctx.fillRect(x, y, sz, sz);
    const hv = 85 + Math.floor(Math.random() * 130);
    thctx.fillStyle = `rgb(${hv},${hv},${hv})`;
    thctx.fillRect(x, y, sz, sz);
  }
  const terrainDetail = finalizeTexture(tc, 44, aniso, true);
  const terrainNormal = heightToNormal(th, 1.8, 44, aniso);

  // 2. Concrete / weathered stucco plaster + seam joints + normal
  const [cc, cctx] = createCanvas(256);
  const [ch, chctx] = createCanvas(256);
  cctx.fillStyle = '#ceccc5';
  cctx.fillRect(0, 0, 256, 256);
  chctx.fillStyle = '#808080';
  chctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 3600; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const s = 175 + Math.floor(Math.random() * 52);
    cctx.fillStyle = `rgba(${s},${s - 2},${s - 6},0.42)`;
    cctx.fillRect(x, y, 2 + Math.random() * 3, 2 + Math.random() * 3);
    const hv = 100 + Math.floor(Math.random() * 80);
    chctx.fillStyle = `rgba(${hv},${hv},${hv},0.5)`;
    chctx.fillRect(x, y, 3, 3);
  }
  // Subtle grime gradient near bottom
  const grime = cctx.createLinearGradient(0, 180, 0, 256);
  grime.addColorStop(0, 'rgba(60,55,48,0)');
  grime.addColorStop(1, 'rgba(60,55,48,0.22)');
  cctx.fillStyle = grime;
  cctx.fillRect(0, 180, 256, 76);

  cctx.strokeStyle = 'rgba(65,65,62,0.24)';
  cctx.lineWidth = 2;
  chctx.strokeStyle = '#303030';
  chctx.lineWidth = 3;
  for (let y = 0; y <= 256; y += 64) {
    cctx.beginPath(); cctx.moveTo(0, y); cctx.lineTo(256, y); cctx.stroke();
    chctx.beginPath(); chctx.moveTo(0, y); chctx.lineTo(256, y); chctx.stroke();
  }
  const concrete = finalizeTexture(cc, 2, aniso, true);
  const concreteNormal = heightToNormal(ch, 2.2, 2, aniso);

  // 3. Realistic wood grain planks + normal
  const [wc, wctx] = createCanvas(256);
  const [wh, whctx] = createCanvas(256);
  whctx.fillStyle = '#808080';
  whctx.fillRect(0, 0, 256, 256);
  for (let p = 0; p < 8; p++) {
    const y = p * 32;
    const tone = 108 + Math.floor(Math.random() * 42);
    wctx.fillStyle = `rgb(${tone},${Math.floor(tone * 0.68)},${Math.floor(tone * 0.42)})`;
    wctx.fillRect(0, y, 256, 31);
    for (let g = 0; g < 18; g++) {
      const gy = y + Math.random() * 30;
      wctx.strokeStyle = `rgba(48,26,10,${0.08 + Math.random() * 0.16})`;
      wctx.beginPath();
      wctx.moveTo(0, gy);
      wctx.bezierCurveTo(80, gy + (Math.random() - 0.5) * 4, 170, gy + (Math.random() - 0.5) * 4, 256, gy);
      wctx.stroke();
      whctx.strokeStyle = 'rgba(180,180,180,0.3)';
      whctx.beginPath(); whctx.moveTo(0, gy); whctx.lineTo(256, gy); whctx.stroke();
    }
    wctx.fillStyle = 'rgba(25,14,6,0.6)';
    wctx.fillRect(0, y + 30, 256, 2);
    whctx.fillStyle = '#202020';
    whctx.fillRect(0, y + 30, 256, 2);
  }
  const wood = finalizeTexture(wc, 2, aniso, true);
  const woodNormal = heightToNormal(wh, 2.0, 2, aniso);

  // 4. Corrugated steel
  const [mc, mctx] = createCanvas(256);
  for (let x = 0; x < 256; x += 16) {
    const grad = mctx.createLinearGradient(x, 0, x + 16, 0);
    grad.addColorStop(0, '#4f5a64');
    grad.addColorStop(0.5, '#8c98a4');
    grad.addColorStop(1, '#3f4852');
    mctx.fillStyle = grad;
    mctx.fillRect(x, 0, 16, 256);
  }
  for (let i = 0; i < 600; i++) {
    mctx.fillStyle = `rgba(45,32,20,${Math.random() * 0.1})`;
    mctx.fillRect(Math.random() * 256, Math.random() * 256, 4, 12);
  }
  const metalCorrugated = finalizeTexture(mc, 3, aniso, true);

  // 5. Brushed gunmetal steel + micro-scratches
  const [gm, gmctx] = createCanvas(256);
  const [gmh, gmhctx] = createCanvas(256);
  gmctx.fillStyle = '#d4d8dc';
  gmctx.fillRect(0, 0, 256, 256);
  gmhctx.fillStyle = '#808080';
  gmhctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y++) {
    const v = 195 + Math.floor(Math.random() * 35);
    gmctx.fillStyle = `rgba(${v},${v},${v},0.4)`;
    gmctx.fillRect(0, y, 256, 1);
    const hv = 110 + Math.floor(Math.random() * 45);
    gmhctx.fillStyle = `rgb(${hv},${hv},${hv})`;
    gmhctx.fillRect(0, y, 256, 1);
  }
  const gunMetal = finalizeTexture(gm, 2, aniso, true);
  const gunMetalNormal = heightToNormal(gmh, 1.4, 2, aniso);

  // 6. Ripstop tactical woven fabric + folds + stitching normal map
  const [fc, fctx] = createCanvas(256);
  const [fh, fhctx] = createCanvas(256);
  fctx.fillStyle = '#dcdcdc';
  fctx.fillRect(0, 0, 256, 256);
  fhctx.fillStyle = '#808080';
  fhctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 4) {
    for (let x = 0; x < 256; x += 4) {
      const checker = ((x + y) / 4) % 2 === 0;
      const shade = checker ? 210 : 196;
      fctx.fillStyle = `rgb(${shade},${shade},${shade})`;
      fctx.fillRect(x, y, 4, 4);
      const hv = checker ? 148 : 112;
      fhctx.fillStyle = `rgb(${hv},${hv},${hv})`;
      fhctx.fillRect(x, y, 4, 4);
    }
  }
  // Ripstop grid lines
  fctx.strokeStyle = 'rgba(0,0,0,0.08)';
  fctx.lineWidth = 1;
  fhctx.strokeStyle = '#d0d0d0';
  for (let i = 0; i < 256; i += 32) {
    fctx.beginPath(); fctx.moveTo(i, 0); fctx.lineTo(i, 256); fctx.stroke();
    fctx.beginPath(); fctx.moveTo(0, i); fctx.lineTo(256, i); fctx.stroke();
    fhctx.beginPath(); fhctx.moveTo(i, 0); fhctx.lineTo(i, 256); fhctx.stroke();
    fhctx.beginPath(); fhctx.moveTo(0, i); fhctx.lineTo(256, i); fhctx.stroke();
  }
  const fabric = finalizeTexture(fc, 3, aniso, true);
  const fabricNormal = heightToNormal(fh, 1.9, 3, aniso);

  // 7. Realistic human skin subtle micro-grain
  const [skc, skctx] = createCanvas(256);
  const [skh, skhctx] = createCanvas(256);
  skctx.fillStyle = '#f4eae2';
  skctx.fillRect(0, 0, 256, 256);
  skhctx.fillStyle = '#808080';
  skhctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 4800; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    skctx.fillStyle = Math.random() < 0.5 ? 'rgba(210,165,140,0.12)' : 'rgba(255,244,236,0.14)';
    skctx.fillRect(x, y, 2, 2);
    const hv = 115 + Math.floor(Math.random() * 28);
    skhctx.fillStyle = `rgb(${hv},${hv},${hv})`;
    skhctx.fillRect(x, y, 2, 2);
  }
  const skin = finalizeTexture(skc, 2, aniso, true);
  const skinNormal = heightToNormal(skh, 0.9, 2, aniso);

  // 8. Furrowed tree bark + deep normal map
  const [bkc, bkctx] = createCanvas(256);
  const [bkh, bkhctx] = createCanvas(256);
  bkctx.fillStyle = '#4e3927';
  bkctx.fillRect(0, 0, 256, 256);
  bkhctx.fillStyle = '#606060';
  bkhctx.fillRect(0, 0, 256, 256);
  for (let x = 0; x < 256; x += 6) {
    const w = 3 + Math.random() * 4;
    const tone = 62 + Math.floor(Math.random() * 34);
    bkctx.fillStyle = `rgb(${tone},${Math.floor(tone * 0.72)},${Math.floor(tone * 0.48)})`;
    bkctx.fillRect(x, 0, w, 256);
    const hv = 140 + Math.floor(Math.random() * 90);
    bkhctx.fillStyle = `rgb(${hv},${hv},${hv})`;
    bkhctx.fillRect(x, 0, w, 256);
    // Vertical bark fissures
    bkctx.fillStyle = 'rgba(20,12,6,0.55)';
    bkctx.fillRect(x + w, Math.random() * 40, 1.5, 190);
    bkhctx.fillStyle = '#181818';
    bkhctx.fillRect(x + w, Math.random() * 40, 1.5, 190);
  }
  const bark = finalizeTexture(bkc, 2, aniso, true);
  const barkNormal = heightToNormal(bkh, 3.2, 2, aniso);

  // 9. Realistic alpha-cutout multi-leaf foliage branch cluster!
  const [lc, lctx] = createCanvas(256);
  lctx.clearRect(0, 0, 256, 256);
  // Central twigs
  lctx.strokeStyle = '#3b2b1d';
  lctx.lineWidth = 4;
  lctx.beginPath();
  lctx.moveTo(128, 240);
  lctx.quadraticCurveTo(124, 140, 132, 42);
  lctx.moveTo(128, 180);
  lctx.lineTo(62, 118);
  lctx.moveTo(128, 156);
  lctx.lineTo(198, 102);
  lctx.stroke();
  // Dense organic individual leaves radiating around twigs
  for (let i = 0; i < 68; i++) {
    const ang = Math.random() * Math.PI * 2;
    const rad = Math.random() * 92;
    const lx = 128 + Math.cos(ang) * rad;
    const ly = 128 + Math.sin(ang) * rad * 0.92;
    const lAng = ang + (Math.random() - 0.5) * 1.1;
    const lLen = 18 + Math.random() * 18;
    const lWid = 8 + Math.random() * 7;
    lctx.save();
    lctx.translate(lx, ly);
    lctx.rotate(lAng);
    const shade = Math.random();
    const r = Math.round(62 + shade * 55);
    const g = Math.round(108 + shade * 68);
    const b = Math.round(42 + shade * 32);
    lctx.fillStyle = `rgb(${r},${g},${b})`;
    lctx.beginPath();
    lctx.moveTo(-lLen * 0.5, 0);
    lctx.quadraticCurveTo(0, -lWid, lLen * 0.5, 0);
    lctx.quadraticCurveTo(0, lWid, -lLen * 0.5, 0);
    lctx.fill();
    // Leaf midrib highlight
    lctx.strokeStyle = 'rgba(180,210,120,0.35)';
    lctx.lineWidth = 1;
    lctx.beginPath();
    lctx.moveTo(-lLen * 0.4, 0);
    lctx.lineTo(lLen * 0.4, 0);
    lctx.stroke();
    lctx.restore();
  }
  const leafCluster = new THREE.CanvasTexture(lc);
  leafCluster.colorSpace = THREE.SRGBColorSpace;
  leafCluster.anisotropy = aniso;
  leafCluster.needsUpdate = true;

  // 10. Roof tiles
  const [rc, rctx] = createCanvas(256);
  rctx.fillStyle = '#743b2a';
  rctx.fillRect(0, 0, 256, 256);
  for (let row = 0; row < 10; row++) {
    const y = row * 26;
    for (let col = 0; col < 8; col++) {
      const x = col * 32 + (row % 2 === 0 ? 0 : 16);
      const t = 115 + Math.floor(Math.random() * 34);
      rctx.fillStyle = `rgb(${t},${Math.floor(t * 0.48)},${Math.floor(t * 0.34)})`;
      rctx.fillRect(x, y, 30, 22);
      rctx.fillStyle = 'rgba(0,0,0,0.28)';
      rctx.fillRect(x, y + 22, 32, 4);
    }
  }
  const roofTiles = finalizeTexture(rc, 2, aniso, true);

  // 11. Military wooden supply crate
  const [crc, crctx] = createCanvas(256);
  crctx.fillStyle = '#725534';
  crctx.fillRect(0, 0, 256, 256);
  crctx.strokeStyle = '#3b2814';
  crctx.lineWidth = 16;
  crctx.strokeRect(8, 8, 240, 240);
  crctx.beginPath();
  crctx.moveTo(16, 16); crctx.lineTo(240, 240);
  crctx.moveTo(240, 16); crctx.lineTo(16, 240);
  crctx.stroke();
  crctx.strokeStyle = '#9c7848';
  crctx.lineWidth = 4;
  crctx.strokeRect(24, 24, 208, 208);
  const crate = finalizeTexture(crc, 1, aniso, true);

  // 12. Weathered asphalt road + normal
  const [ac, actx] = createCanvas(256);
  const [ah, ahctx] = createCanvas(256);
  actx.fillStyle = '#33383e';
  actx.fillRect(0, 0, 256, 256);
  ahctx.fillStyle = '#808080';
  ahctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 4200; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const v = 38 + Math.floor(Math.random() * 34);
    actx.fillStyle = `rgb(${v},${v + 1},${v + 3})`;
    actx.fillRect(x, y, 2, 2);
    const hv = 90 + Math.floor(Math.random() * 75);
    ahctx.fillStyle = `rgb(${hv},${hv},${hv})`;
    ahctx.fillRect(x, y, 2, 2);
  }
  actx.fillStyle = 'rgba(226,232,240,0.88)';
  actx.fillRect(10, 0, 6, 256);
  actx.fillRect(240, 0, 6, 256);
  actx.fillStyle = 'rgba(245,158,11,0.92)';
  for (let y = 0; y < 256; y += 64) {
    actx.fillRect(124, y + 8, 7, 36);
  }
  const asphalt = finalizeTexture(ac, 1, aniso, true);
  const asphaltNormal = heightToNormal(ah, 1.5, 1, aniso);

  // 13. Animated water wave ripple normal map
  const [wah, wahctx] = createCanvas(256);
  const wImg = wahctx.createImageData(256, 256);
  for (let y = 0; y < 256; y++) {
    for (let x = 0; x < 256; x++) {
      const v =
        Math.sin(x * 0.147 + y * 0.049) * 0.35 +
        Math.cos(y * 0.196 - x * 0.073) * 0.35 +
        Math.sin((x + y) * 0.098) * 0.3;
      const g = Math.round((v * 0.5 + 0.5) * 255);
      const i = (y * 256 + x) * 4;
      wImg.data[i] = g;
      wImg.data[i + 1] = g;
      wImg.data[i + 2] = g;
      wImg.data[i + 3] = 255;
    }
  }
  wahctx.putImageData(wImg, 0, 0);
  const waterNormal = heightToNormal(wah, 1.6, 28, aniso);

  // 14. Gloo Wall hexagonal energy pattern
  const [gc, gctx] = createCanvas(256);
  gctx.fillStyle = '#ffffff';
  gctx.fillRect(0, 0, 256, 256);
  gctx.strokeStyle = 'rgba(15, 23, 42, 0.38)';
  gctx.lineWidth = 3;
  const r = 24;
  const dx = r * 1.5;
  const dy = r * Math.sqrt(3);
  for (let row = -1; row < 8; row++) {
    for (let col = -1; col < 9; col++) {
      const cx = col * dx;
      const cy = row * dy + (col % 2 === 0 ? 0 : dy / 2);
      gctx.beginPath();
      for (let k = 0; k < 6; k++) {
        const a = (Math.PI / 3) * k;
        const px = cx + Math.cos(a) * r;
        const py = cy + Math.sin(a) * r;
        if (k === 0) gctx.moveTo(px, py);
        else gctx.lineTo(px, py);
      }
      gctx.closePath();
      gctx.fillStyle = (row + col) % 2 === 0 ? 'rgba(255,255,255,0.92)' : 'rgba(220,242,255,0.72)';
      gctx.fill();
      gctx.stroke();
    }
  }
  const glooHex = finalizeTexture(gc, 2, aniso, true);

  // 15. Contact shadow
  const [sc, sctx] = createCanvas(128);
  const sg = sctx.createRadialGradient(64, 64, 8, 64, 64, 60);
  sg.addColorStop(0, 'rgba(0,0,0,0.58)');
  sg.addColorStop(0.55, 'rgba(0,0,0,0.22)');
  sg.addColorStop(1, 'rgba(0,0,0,0)');
  sctx.fillStyle = sg;
  sctx.fillRect(0, 0, 128, 128);
  const contactShadow = finalizeTexture(sc, 1, 1, true);
  contactShadow.wrapS = THREE.ClampToEdgeWrapping;
  contactShadow.wrapT = THREE.ClampToEdgeWrapping;

  // 16. Training target
  const [rgc, rgctx] = createCanvas(256);
  rgctx.fillStyle = '#f8fafc';
  rgctx.fillRect(0, 0, 256, 256);
  [
    { rad: 120, color: '#1e293b' },
    { rad: 96, color: '#f8fafc' },
    { rad: 72, color: '#dc2626' },
    { rad: 46, color: '#f8fafc' },
    { rad: 24, color: '#f59e0b' },
  ].forEach((ring) => {
    rgctx.beginPath();
    rgctx.arc(128, 128, ring.rad, 0, Math.PI * 2);
    rgctx.fillStyle = ring.color;
    rgctx.fill();
  });
  const targetRing = finalizeTexture(rgc, 1, aniso, true);

  // 17. Soft drifting cloud puff texture
  const [clc, clctx] = createCanvas(256);
  clctx.clearRect(0, 0, 256, 256);
  for (let i = 0; i < 16; i++) {
    const cx = 64 + Math.random() * 128;
    const cy = 96 + Math.random() * 64;
    const cr = 34 + Math.random() * 44;
    const cg = clctx.createRadialGradient(cx, cy, 4, cx, cy, cr);
    cg.addColorStop(0, 'rgba(255,255,255,0.42)');
    cg.addColorStop(0.6, 'rgba(240,246,252,0.18)');
    cg.addColorStop(1, 'rgba(255,255,255,0)');
    clctx.fillStyle = cg;
    clctx.beginPath();
    clctx.arc(cx, cy, cr, 0, Math.PI * 2);
    clctx.fill();
  }
  const clouds = new THREE.CanvasTexture(clc);
  clouds.colorSpace = THREE.SRGBColorSpace;
  clouds.needsUpdate = true;

  return {
    terrainDetail,
    terrainNormal,
    concrete,
    concreteNormal,
    wood,
    woodNormal,
    metalCorrugated,
    gunMetal,
    gunMetalNormal,
    fabric,
    fabricNormal,
    skin,
    skinNormal,
    bark,
    barkNormal,
    leafCluster,
    roofTiles,
    crate,
    asphalt,
    asphaltNormal,
    waterNormal,
    glooHex,
    contactShadow,
    targetRing,
    clouds,
    dispose() {
      [
        terrainDetail, terrainNormal, concrete, concreteNormal, wood, woodNormal,
        metalCorrugated, gunMetal, gunMetalNormal, fabric, fabricNormal, skin, skinNormal,
        bark, barkNormal, leafCluster, roofTiles, crate, asphalt, asphaltNormal,
        waterNormal, glooHex, contactShadow, targetRing, clouds,
      ].forEach((t) => t.dispose());
    },
  };
}
