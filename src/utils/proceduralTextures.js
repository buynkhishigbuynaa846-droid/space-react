import * as THREE from 'three';

function hash2D(x, y, seed) {
  const n = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453123;
  return n - Math.floor(n);
}

function valueNoise(x, y, seed) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);

  const a = hash2D(ix, iy, seed);
  const b = hash2D(ix + 1, iy, seed);
  const c = hash2D(ix, iy + 1, seed);
  const d = hash2D(ix + 1, iy + 1, seed);

  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

function fbm(x, y, seed, octaves = 5) {
  let value = 0;
  let amp = 0.5;
  let freq = 1;
  for (let i = 0; i < octaves; i++) {
    value += amp * valueNoise(x * freq, y * freq, seed + i * 19);
    freq *= 2.02;
    amp *= 0.5;
  }
  return value;
}

function hexToRgb(hex) {
  const clean = hex.replace('#', '');
  const num = parseInt(clean, 16);
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

function lerpColor(c1, c2, t) {
  const k = Math.max(0, Math.min(1, t));
  return {
    r: Math.round(c1.r + (c2.r - c1.r) * k),
    g: Math.round(c1.g + (c2.g - c1.g) * k),
    b: Math.round(c1.b + (c2.b - c1.b) * k),
  };
}

const SEED_MAP = {
  sun: 1,
  mercury: 2,
  venus: 3,
  earth: 4,
  mars: 5,
  jupiter: 6,
  saturn: 7,
  uranus: 8,
  neptune: 9,
};

export function createPlanetTexture(body) {
  const width = 512;
  const height = 256;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  const imgData = ctx.createImageData(width, height);
  const data = imgData.data;

  const baseRgb = hexToRgb(body.color);
  const accentRgb = hexToRgb(body.accent);
  const darkRgb = {
    r: Math.round(baseRgb.r * 0.35),
    g: Math.round(baseRgb.g * 0.35),
    b: Math.round(baseRgb.b * 0.35),
  };

  const seed = SEED_MAP[body.id] || 10;

  for (let y = 0; y < height; y++) {
    const v = y / height;
    const lat = Math.abs(v - 0.5) * 2;

    for (let x = 0; x < width; x++) {
      const u = x / width;
      const idx = (y * width + x) * 4;
      let rgb = baseRgb;

      if (body.id === 'sun') {
        const turb = fbm(u * 10, v * 6, seed, 5);
        const gran = fbm(u * 28, v * 16, seed + 31, 3);
        const mixVal = Math.min(1, turb * 0.72 + gran * 0.38);
        rgb = lerpColor(
          { r: 218, g: 82, b: 14 },
          { r: 255, g: 226, b: 130 },
          mixVal
        );
      } else if (body.id === 'earth') {
        const cont = fbm(u * 5.2, v * 2.8, seed, 5);
        const clouds = fbm(u * 9 + 2.4, v * 5.5, seed + 77, 4);
        if (lat > 0.86 + (cont - 0.5) * 0.08) {
          rgb = { r: 236, g: 242, b: 248 };
        } else if (cont > 0.52) {
          const elev = Math.min(1, (cont - 0.52) * 3.2);
          rgb = lerpColor({ r: 58, g: 122, b: 74 }, { r: 128, g: 108, b: 82 }, elev);
        } else {
          const depth = Math.min(1, cont / 0.52);
          rgb = lerpColor({ r: 16, g: 52, b: 118 }, { r: 44, g: 122, b: 204 }, depth);
        }
        if (clouds > 0.63) {
          const cAlpha = Math.min(0.85, (clouds - 0.63) * 3.4);
          rgb = lerpColor(rgb, { r: 248, g: 250, b: 255 }, cAlpha);
        }
      } else if (body.id === 'jupiter' || body.id === 'saturn') {
        const swirl = fbm(u * 6, v * 14, seed, 4) * 0.06;
        const bandWave =
          Math.sin((v + swirl) * Math.PI * (body.id === 'jupiter' ? 14 : 18)) * 0.5 + 0.5;
        const fine = fbm(u * 18, v * 24, seed + 40, 3);
        rgb = lerpColor(darkRgb, accentRgb, bandWave * 0.7 + fine * 0.3);
      } else {
        const n1 = fbm(u * 7, v * 4, seed, 5);
        const n2 = fbm(u * 16, v * 9, seed + 22, 3);
        const blend = Math.min(1, n1 * 0.72 + n2 * 0.28);
        rgb = lerpColor(lerpColor(darkRgb, baseRgb, 0.75), accentRgb, blend);
      }

      data[idx] = rgb.r;
      data[idx + 1] = rgb.g;
      data[idx + 2] = rgb.b;
      data[idx + 3] = 255;
    }
  }

  ctx.putImageData(imgData, 0, 0);
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

export function createPlanetBumpTexture(body) {
  const width = 512;
  const height = 256;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  const imgData = ctx.createImageData(width, height);
  const data = imgData.data;

  const seed = (SEED_MAP[body.id] || 10) + 101;

  for (let y = 0; y < height; y++) {
    const v = y / height;
    for (let x = 0; x < width; x++) {
      const u = x / width;
      const idx = (y * width + x) * 4;

      const coarse = fbm(u * 8, v * 4.5, seed, 4);
      const detail = fbm(u * 24, v * 14, seed + 53, 3);
      const heightVal = Math.max(0, Math.min(1, coarse * 0.65 + detail * 0.35));
      const shade = Math.round(heightVal * 255);

      data[idx] = shade;
      data[idx + 1] = shade;
      data[idx + 2] = shade;
      data[idx + 3] = 255;
    }
  }

  ctx.putImageData(imgData, 0, 0);
  const bumpTex = new THREE.CanvasTexture(canvas);
  bumpTex.wrapS = THREE.RepeatWrapping;
  bumpTex.wrapT = THREE.ClampToEdgeWrapping;
  bumpTex.needsUpdate = true;
  return bumpTex;
}

export function applyPlanetMapsWithFallback(loader, body, material) {
  const fallbackMap = createPlanetTexture(body);
  const fallbackBump =
    body.id === 'sun' ? null : createPlanetBumpTexture(body);

  material.map = fallbackMap;
  if (fallbackBump && 'bumpMap' in material) {
    material.bumpMap = fallbackBump;
  }
  material.needsUpdate = true;

  const mapUrl = `./textures/${body.id}.jpg`;
  const bumpUrl = `./textures/${body.id}-bump.jpg`;

  loader.load(
    mapUrl,
    (loadedMap) => {
      loadedMap.wrapS = THREE.RepeatWrapping;
      loadedMap.wrapT = THREE.ClampToEdgeWrapping;
      loadedMap.colorSpace = THREE.SRGBColorSpace;
      loadedMap.needsUpdate = true;

      material.map = loadedMap;
      material.needsUpdate = true;
      fallbackMap.dispose();
    },
    undefined,
    () => {
      // Гаднаас өнгөний зураг орж ирээгүй бол procedural map хэвээр үлдэнэ
    }
  );

  if (body.id !== 'sun' && 'bumpMap' in material) {
    loader.load(
      bumpUrl,
      (loadedBump) => {
        loadedBump.wrapS = THREE.RepeatWrapping;
        loadedBump.wrapT = THREE.ClampToEdgeWrapping;
        loadedBump.needsUpdate = true;

        material.bumpMap = loadedBump;
        material.needsUpdate = true;
        if (fallbackBump) fallbackBump.dispose();
      },
      undefined,
      () => {
        // Гаднаас bump зураг орж ирээгүй бол procedural bump хэвээр үлдэнэ
      }
    );
  }
}

export function createRingTexture(type = 'saturn') {
  const width = 512;
  const height = 32;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  const imgData = ctx.createImageData(width, height);
  const data = imgData.data;

  for (let x = 0; x < width; x++) {
    const t = x / (width - 1);
    let alpha = 0;
    let r = 225;
    let g = 205;
    let b = 170;

    if (type === 'saturn') {
      const fineGroove = 0.82 + 0.18 * Math.sin(t * 190);
      const microBand = 0.88 + 0.12 * Math.cos(t * 68);
      const edgeFade = Math.sin(t * Math.PI);
      const cassiniGap = t > 0.62 && t < 0.68 ? 0.14 : 1.0;
      const enckeGap = t > 0.86 && t < 0.885 ? 0.22 : 1.0;

      alpha = Math.max(
        0,
        Math.min(0.9, edgeFade * fineGroove * microBand * cassiniGap * enckeGap * 0.86)
      );
      r = Math.round(236 - t * 22);
      g = Math.round(214 - t * 24);
      b = Math.round(176 - t * 20);
    } else {
      const band1 = Math.exp(-Math.pow((t - 0.22) / 0.04, 2)) * 0.42;
      const band2 = Math.exp(-Math.pow((t - 0.48) / 0.05, 2)) * 0.52;
      const band3 = Math.exp(-Math.pow((t - 0.76) / 0.06, 2)) * 0.65;
      const shimmer = 0.85 + 0.15 * Math.sin(t * 120);
      alpha = Math.min(0.75, (band1 + band2 + band3) * shimmer);
      r = 152;
      g = 222;
      b = 236;
    }

    for (let y = 0; y < height; y++) {
      const idx = (y * width + x) * 4;
      data[idx] = r;
      data[idx + 1] = g;
      data[idx + 2] = b;
      data[idx + 3] = Math.round(alpha * 255);
    }
  }

  ctx.putImageData(imgData, 0, 0);
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.ClampToEdgeWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

export function createSoftGlowTexture() {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createRadialGradient(
    size / 2,
    size / 2,
    0,
    size / 2,
    size / 2,
    size / 2
  );
  grad.addColorStop(0.0, 'rgba(255, 232, 175, 0.92)');
  grad.addColorStop(0.32, 'rgba(255, 178, 72, 0.36)');
  grad.addColorStop(0.7, 'rgba(255, 130, 35, 0.08)');
  grad.addColorStop(1.0, 'rgba(0, 0, 0, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}