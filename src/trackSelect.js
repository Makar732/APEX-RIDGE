import {tracks,route,useRoute,elevation,bend} from './routes.js';

export const TRACK_META = [
  {
    id: 0,
    num: '01',
    ru: 'Закатный перевал',
    en: 'Sunset Pass',
    subRu: 'Горный серпантин · Закат',
    subEn: 'Alpine Switchbacks · Sunset',
    surfaceRu: 'Сухой асфальт',
    surfaceEn: 'Dry asphalt',
    timeRu: 'Закат',
    timeEn: 'Sunset',
    hazardRu: 'Туннель · Мост · Шпильки',
    hazardEn: 'Tunnel · Bridge · Hairpins',
    accent: '#ff8236',
    accentSoft: '#ffd089',
    glow: 'rgba(255,130,54,0.45)',
    bg: 'radial-gradient(circle at 75% 22%, rgba(255,132,56,0.24), transparent 56%)',
    descRu: 'Широкий высокогорный перевал с тёплым закатным солнцем, каменным туннелем и затяжными дугами над пропастью.',
    descEn: 'High-altitude mountain pass bathed in golden sunset light, featuring a rock tunnel and sweeping cliffside curves.',
  },
  {
    id: 1,
    num: '02',
    ru: 'Лесное ралли',
    en: 'Forest Rally',
    subRu: 'Смешанное покрытие · Полдень',
    subEn: 'Mixed Gravel · Midday',
    surfaceRu: 'Гравий и лужи',
    surfaceEn: 'Gravel & puddles',
    timeRu: 'Полдень',
    timeEn: 'Midday',
    hazardRu: 'Брод · Узкие просеки · Колеи',
    hazardEn: 'Water ford · Tight woods · Ruts',
    accent: '#34d98d',
    accentSoft: '#a7ffd4',
    glow: 'rgba(52,217,141,0.42)',
    bg: 'radial-gradient(circle at 75% 22%, rgba(52,217,141,0.22), transparent 56%)',
    descRu: 'Извилистая раллийная трасса сквозь хвойный лес: глубокие лужи, брод через ручей и узкие скоростные связки.',
    descEn: 'Winding rally stage cutting through dense conifers with deep puddles, a stream ford and tight technical chutes.',
  },
  {
    id: 2,
    num: '03',
    ru: 'Ночной город',
    en: 'Neon City',
    subRu: 'Уличная трасса · Ночь',
    subEn: 'Street Circuit · Night',
    surfaceRu: 'Ночной асфальт',
    surfaceEn: 'Night asphalt',
    timeRu: 'Ночь',
    timeEn: 'Night',
    hazardRu: 'Эстакада · Неоновый туннель · 90°',
    hazardEn: 'Overpass · Neon tunnel · 90°',
    accent: '#38d8ff',
    accentSoft: '#ff52c8',
    glow: 'rgba(56,216,255,0.45)',
    bg: 'radial-gradient(circle at 75% 22%, rgba(56,216,255,0.22), transparent 46%), radial-gradient(circle at 20% 80%, rgba(255,75,198,0.16), transparent 50%)',
    descRu: 'Скоростной мегаполис в отражениях неона: прямые проспекты, эстакада над развязкой, туннель и жёсткие шиканы.',
    descEn: 'High-speed neon metropolis with wide avenues, elevated highway overpass, lit tunnel and sharp 90-degree corners.',
  },
];

// Precompute accurate SVG spline paths, elevation graphs, turn counts and feature markers from routes.js
const CACHE = [];

function analyzeTrack(id) {
  if (CACHE[id]) return CACHE[id];
  const prev = route.id;
  useRoute(id);
  const tr = tracks[id];
  const L = tr.length;
  const step = Math.max(2, Math.floor(tr.xy.length / 220));
  const pts = [];
  for (let i = 0; i < tr.xy.length; i += step) {
    pts.push({ x: tr.xy[i].x, z: tr.xy[i].z, s: (i / tr.xy.length) * L });
  }
  let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
  for (const p of pts) {
    if (p.x < minX) minX = p.x;
    if (p.x > maxX) maxX = p.x;
    if (p.z < minZ) minZ = p.z;
    if (p.z > maxZ) maxZ = p.z;
  }
  const pad = 42;
  const W = 440, H = 290;
  const spanX = Math.max(1, maxX - minX);
  const spanZ = Math.max(1, maxZ - minZ);
  const scale = Math.min((W - pad * 2) / spanX, (H - pad * 2) / spanZ);
  const cx = (minX + maxX) * 0.5;
  const cz = (minZ + maxZ) * 0.5;
  const mapPt = (p) => [
    +(W * 0.5 + (p.x - cx) * scale).toFixed(1),
    +(H * 0.5 - (p.z - cz) * scale).toFixed(1),
  ];

  const mapped = pts.map((p) => {
    const [mx, my] = mapPt(p);
    return { mx, my, s: p.s };
  });

  const dFull = mapped.map((p, i) => `${i ? 'L' : 'M'}${p.mx},${p.my}`).join(' ') + ' Z';

  function subPath(sA, sB) {
    const arr = [];
    const n = 28;
    for (let k = 0; k <= n; k++) {
      const s = sA + ((sB - sA) * k) / n;
      const idx = Math.floor(((s % L) + L) % L * 2) % tr.xy.length;
      const [mx, my] = mapPt(tr.xy[idx]);
      arr.push(`${k ? 'L' : 'M'}${mx},${my}`);
    }
    return arr.join(' ');
  }

  // Elevation profile + climb stats
  const samples = 72;
  const elevs = [];
  let minE = Infinity, maxE = -Infinity, gain = 0;
  let lastE = elevation(0);
  for (let i = 0; i <= samples; i++) {
    const s = (L * i) / samples;
    const e = elevation(s);
    elevs.push(e);
    if (e < minE) minE = e;
    if (e > maxE) maxE = e;
    if (e > lastE) gain += e - lastE;
    lastE = e;
  }
  const eW = 360, eH = 54, ePad = 6;
  const eSpan = Math.max(2, maxE - minE);
  const ePts = elevs.map((e, i) => [
    +(i * eW / samples).toFixed(1),
    +(eH - ePad - ((e - minE) / eSpan) * (eH - ePad * 2)).toFixed(1),
  ]);
  const eLine = ePts.map(([x, y], i) => `${i ? 'L' : 'M'}${x},${y}`).join(' ');
  const eFill = `${eLine} L${eW},${eH} L0,${eH} Z`;

  // Count distinct corners & locate features
  let turns = 0, inTurn = false;
  for (let s = 0; s < L; s += 6) {
    const b = Math.abs(bend(s));
    if (b > 0.0135 && !inTurn) { turns++; inTurn = true; }
    else if (b < 0.008) inTurn = false;
  }

  const features = [];
  const [stX, stY] = mapPt(tr.xy[0]);
  features.push({ type: 'start', x: stX, y: stY, ru: 'Старт', en: 'Start' });
  const [tA, tB] = tr.tunnel;
  if (tB > tA) {
    const mid = Math.floor(((tA + tB) * 0.5) * 2) % tr.xy.length;
    const [x, y] = mapPt(tr.xy[mid]);
    features.push({ type: 'tunnel', x, y, ru: 'Туннель', en: 'Tunnel', path: subPath(tA, tB) });
  }
  const [bA, bB] = tr.bridge;
  if (bB > bA) {
    const mid = Math.floor(((bA + bB) * 0.5) * 2) % tr.xy.length;
    const [x, y] = mapPt(tr.xy[mid]);
    features.push({ type: 'bridge', x, y, ru: 'Мост', en: 'Bridge', path: subPath(bA, bB) });
  }
  if (id === 1) {
    const mid = Math.floor(410 * 2) % tr.xy.length;
    const [x, y] = mapPt(tr.xy[mid]);
    features.push({ type: 'ford', x, y, ru: 'Брод', en: 'Ford', path: subPath(395, 424) });
  }

  useRoute(prev);
  CACHE[id] = {
    id, length: L, dFull, mapped, eLine, eFill,
    gain: Math.round(gain), span: Math.round(maxE - minE), turns, features,
    W, H, eW, eH,
    sectors: [subPath(0, L / 3), subPath(L / 3, (2 * L) / 3), subPath((2 * L) / 3, L)],
  };
  return CACHE[id];
}

export function buildTrackSVG(id, en = false) {
  const m = TRACK_META[id];
  const g = analyzeTrack(id);
  const featSVG = g.features.map((f) => {
    const color = f.type === 'start' ? '#ffffff' : f.type === 'tunnel' ? '#ffd166' : f.type === 'ford' ? '#4de3ff' : '#ff7b54';
    const label = en ? f.en : f.ru;
    const strokePath = f.path
      ? `<path d="${f.path}" fill="none" stroke="${color}" stroke-width="11" stroke-linecap="round" opacity="0.32"/>`
      : '';
    const dot = f.type === 'start'
      ? `<circle cx="${f.x}" cy="${f.y}" r="8" fill="#0d141f" stroke="#fff" stroke-width="2.5"/><rect x="${f.x - 3.5}" y="${f.y - 3.5}" width="7" height="7" fill="${m.accent}" transform="rotate(45 ${f.x} ${f.y})"/>`
      : `<circle cx="${f.x}" cy="${f.y}" r="6.5" fill="${color}" stroke="#09111c" stroke-width="2"/>`;
    return `${strokePath}<g class="ts-pin">${dot}<text x="${f.x}" y="${f.y - 12}" text-anchor="middle">${label}</text></g>`;
  }).join('');

  return `
  <svg viewBox="0 0 ${g.W} ${g.H}" class="ts-map-svg" aria-label="${en ? m.en : m.ru}">
    <defs>
      <filter id="tsGlow${id}" x="-20%" y="-20%" width="140%" height="140%">
        <feGaussianBlur stdDeviation="5.5" result="blur"/>
        <feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge>
      </filter>
    </defs>
    <!-- Subtle topographic grid -->
    <g opacity="0.14" stroke="#ffffff" stroke-width="1">
      <line x1="20" y1="${g.H * 0.25}" x2="${g.W - 20}" y2="${g.H * 0.25}" stroke-dasharray="4 8"/>
      <line x1="20" y1="${g.H * 0.5}" x2="${g.W - 20}" y2="${g.H * 0.5}" stroke-dasharray="4 8"/>
      <line x1="20" y1="${g.H * 0.75}" x2="${g.W - 20}" y2="${g.H * 0.75}" stroke-dasharray="4 8"/>
      <line x1="${g.W * 0.25}" y1="16" x2="${g.W * 0.25}" y2="${g.H - 16}" stroke-dasharray="4 8"/>
      <line x1="${g.W * 0.5}" y1="16" x2="${g.W * 0.5}" y2="${g.H - 16}" stroke-dasharray="4 8"/>
      <line x1="${g.W * 0.75}" y1="16" x2="${g.W * 0.75}" y2="${g.H - 16}" stroke-dasharray="4 8"/>
    </g>
    <!-- Outer neon track casing -->
    <path d="${g.dFull}" fill="none" stroke="${m.accent}" stroke-width="20" stroke-linejoin="round" stroke-linecap="round" opacity="0.17" filter="url(#tsGlow${id})"/>
    <path d="${g.dFull}" fill="none" stroke="#0b111b" stroke-width="14" stroke-linejoin="round" stroke-linecap="round"/>
    <!-- Colored sector strokes -->
    <path d="${g.sectors[0]}" fill="none" stroke="${m.accent}" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"/>
    <path d="${g.sectors[1]}" fill="none" stroke="${m.accentSoft}" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"/>
    <path d="${g.sectors[2]}" fill="none" stroke="#ffffff" stroke-width="4.2" stroke-linejoin="round" stroke-linecap="round" opacity="0.92"/>
    <!-- Animated racing pulse dot -->
    <circle r="5.5" fill="#fff" filter="url(#tsGlow${id})">
      <animateMotion dur="6.5s" repeatCount="indefinite" path="${g.dFull}"/>
    </circle>
    ${featSVG}
  </svg>`;
}

export function buildElevationSVG(id) {
  const m = TRACK_META[id];
  const g = analyzeTrack(id);
  return `
  <svg viewBox="0 0 ${g.eW} ${g.eH}" class="ts-elev-svg" preserveAspectRatio="none">
    <defs>
      <linearGradient id="tsElev${id}" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="${m.accent}" stop-opacity="0.48"/>
        <stop offset="100%" stop-color="${m.accent}" stop-opacity="0.02"/>
      </linearGradient>
    </defs>
    <path d="${g.eFill}" fill="url(#tsElev${id})"/>
    <path d="${g.eLine}" fill="none" stroke="${m.accent}" stroke-width="2.4" stroke-linejoin="round"/>
  </svg>`;
}

export function getTrackStats(id) {
  return analyzeTrack(id);
}
