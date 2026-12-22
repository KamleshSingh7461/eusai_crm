// Rebuilds every EUSAI branding asset from code.
//   node branding/build.js            (uses the project's own sharp)
// The wordmark is stored as outlines in wordmark.json, so no font is needed.
const fs = require('fs'), path = require('path'), sharp = require('sharp');
const out = (...p) => { const f = path.join(__dirname, ...p); fs.mkdirSync(path.dirname(f), { recursive: true }); return f; };
const WORDS = require('./wordmark.json');
const INK = '#09090B', PAPER = '#FFFFFF';

// Traced by measurement from public/EUSAI-LOGO.png. Each figure: centre, hole offset, head offset, gradient.
const FIGURES = [
  { x: 208.3, y: 194, hole: [-1.9, -3.2], head: [1.7, 3.5], from: '#FCF016', to: '#F2BE5A' },
  { x: 283, y: 194, hole: [1.8, -3.2], head: [-2, 3.3], from: '#FFE13F', to: '#E94F35' },
  { x: 173, y: 260, hole: [-3.8, 0], head: [3.8, 0], from: '#8FC93F', to: '#14A751', side: true },
  { x: 247.8, y: 260, hole: [0, -3.5], head: [0, 3.8], from: '#972A8D', to: '#27398F' },
  { x: 325.6, y: 260, hole: [3.8, 0], head: [-3.8, 0], from: '#F04A23', to: '#E9222B' },
  { x: 208.4, y: 327, hole: [-2.9, 2.6], head: [3.2, -2.4], from: '#1172BA', to: '#13AFE6' },
  { x: 283, y: 327, hole: [2.8, 3], head: [-2, -3.4], from: '#2D388F', to: '#0578BC' },
];
const R = 24.8, HOLE = 19.8, HEAD = 12.7;
// Neat hexagon used for the figures; `gap` is the distance between neighbours (75 in the full logo).
const HEX = [[-0.5, -0.866], [0.5, -0.866], [-1, 0], [0, 0], [1, 0], [-0.5, 0.866], [0.5, 0.866]];
let uid = 0;
const circle = (x, y, r, dir = 1) => `M${x - r} ${y}a${r} ${r} 0 1 ${dir} ${2 * r} 0a${r} ${r} 0 1 ${dir} ${-2 * r} 0Z`;

function figures({ cx = 0, cy = 0, scale = 1, gap = 75, flat } = {}) {
  const id = `f${uid++}`;
  const defs = flat ? '' : `<defs>${FIGURES.map((f, i) => `<linearGradient id="${id}${i}" gradientUnits="userSpaceOnUse" ${f.side ? `x1="${-R}" y1="0" x2="${R * 0.55}" y2="0"` : `x1="0" y1="${-R}" x2="0" y2="${R}"`}><stop stop-color="${f.from}"/><stop offset="1" stop-color="${f.to}"/></linearGradient>`).join('')}</defs>`;
  return `<g transform="translate(${cx} ${cy}) scale(${scale})">${defs}${FIGURES.map((f, i) => {
    const fill = flat || `url(#${id}${i})`;
    return `<g transform="translate(${HEX[i][0] * gap} ${HEX[i][1] * gap})" fill="${fill}"><path fill-rule="evenodd" d="${circle(0, 0, R)}${circle(f.hole[0], f.hole[1], HOLE)}"/><circle cx="${f.head[0]}" cy="${f.head[1]}" r="${HEAD}"/></g>`;
  }).join('')}</g>`;
}

const STOPS = '<stop stop-color="#EC2829"/><stop offset=".38" stop-color="#8F2B8E"/><stop offset=".86" stop-color="#2B3990"/>';
// The full seal, radius 253 around 0,0. `paper` fills the open areas (needed on dark backgrounds).
function seal({ cx, cy, size, flat, paper }) {
  const id = `s${uid++}`, k = size / 506, fill = flat || `url(#${id})`;
  const pts = Array.from({ length: 16 }, (_, i) => { const a = (i * Math.PI) / 8; return [Math.sin(a), -Math.cos(a)]; });
  const at = (r, f) => pts.map(([x, y]) => f((x * r).toFixed(2), (y * r).toFixed(2))).join('');
  return `<g transform="translate(${cx} ${cy}) scale(${k})"><defs><linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="0" y1="-230" x2="0" y2="253">${STOPS}</linearGradient>
<mask id="${id}m" maskUnits="userSpaceOnUse" x="-260" y="-260" width="520" height="520"><g fill="#fff"><circle r="221"/>${at(221, (x, y) => `<circle cx="${x}" cy="${y}" r="32"/>`)}</g>
<g fill="#000"><circle r="211.6"/>${at(216, (x, y) => `<circle cx="${x}" cy="${y}" r="25.2"/>`)}</g><g fill="#fff"><circle r="210.4"/>${at(216, (x, y) => `<circle cx="${x}" cy="${y}" r="24"/>`)}</g>
<g fill="#000">${at(216, (x, y) => `<circle cx="${x}" cy="${y}" r="9"/>`)}<circle r="181"/></g></mask></defs>
${paper ? `<g fill="${paper}"><circle r="219"/>${at(218, (x, y) => `<circle cx="${x}" cy="${y}" r="30"/>`)}</g>` : ''}
<rect x="-260" y="-260" width="520" height="520" fill="${fill}" mask="url(#${id}m)"/>
<g fill="none" stroke="${fill}"><circle r="178.6" stroke-width="1.6"/><circle r="162" stroke-width="10"/><circle r="148" stroke-width="10"/></g>
${figures({ flat, gap: 76 })}</g>`;
}
const word = (name, { x, y, h, fill }) => { const w = WORDS[name], k = h / w.cap; return `<path transform="translate(${x} ${y}) scale(${k})" fill="${fill}" d="${w.d}"/>`; };
const wordW = (name, h) => (WORDS[name].width * h) / WORDS[name].cap;
const svg = (w, h, body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">${body}</svg>`;
const field = (w, h) => { const id = `b${uid++}`; return `<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">${STOPS}</linearGradient></defs><rect width="${w}" height="${h}" fill="url(#${id})"/>`; };

// App icon: the heart of the seal. Seven larger figures on white, inside the seal's gradient.
const badge = (c, r) => `<circle cx="${c}" cy="${c}" r="${r}" fill="${PAPER}"/>${figures({ cx: c, cy: c, scale: r / 97, gap: 57 })}`;
const icon = () => svg(1024, 1024, field(1024, 1024) + `<circle cx="512" cy="512" r="432" fill="none" stroke="#fff" stroke-width="10"/>` + badge(512, 404));
const lockup = dark => { const h = 150, w = wordW('EUSAI', h); return svg(Math.ceil(580 + w + 40), 520, seal({ cx: 260, cy: 260, size: 480, paper: dark ? PAPER : undefined }) + word('EUSAI', { x: 565, y: 335, h, fill: dark ? PAPER : INK })); };
const stacked = dark => { const h = 110, w = wordW('EUSAI', h); return svg(640, 760, seal({ cx: 320, cy: 280, size: 520, paper: dark ? PAPER : undefined }) + word('EUSAI', { x: 320 - w / 2, y: 710, h, fill: dark ? PAPER : INK })); };
const banner = (w, h, k) => {
  const s = h * 0.66, x = w * 0.07, tx = x + s + w * 0.055, cy = h / 2;
  return svg(w, h, `<rect width="${w}" height="${h}" fill="${INK}"/>` + seal({ cx: x + s / 2, cy, size: s, paper: PAPER }) +
    word('EUSAI', { x: tx, y: cy + 14 * k, h: 82 * k, fill: PAPER }) + word('Projects, people and messages', { x: tx, y: cy + 80 * k, h: 22 * k, fill: '#A1A1AA' }));
};

const png = (src, file, w, { opaque } = {}) => { let p = sharp(Buffer.from(src), { density: 144 }).resize({ width: w }); if (opaque) p = p.removeAlpha(); return p.png({ compressionLevel: 9 }).toFile(file); };

(async () => {
  const vec = {
    'seal': svg(520, 520, seal({ cx: 260, cy: 260, size: 506 })), 'seal-on-dark': svg(520, 520, seal({ cx: 260, cy: 260, size: 506, paper: PAPER })),
    'seal-black': svg(520, 520, seal({ cx: 260, cy: 260, size: 506, flat: '#000000' })), 'seal-white': svg(520, 520, seal({ cx: 260, cy: 260, size: 506, flat: PAPER })),
    'lockup': lockup(false), 'lockup-on-dark': lockup(true), 'stacked': stacked(false), 'stacked-on-dark': stacked(true), 'app-icon': icon(),
  };
  const jobs = Object.entries(vec).flatMap(([n, s]) => { fs.writeFileSync(out('logo', `${n}.svg`), s); return n === 'app-icon' ? [] : [png(s, out('logo', `${n}.png`), 1600)]; });
  // Expo: same file names as eusai_app/assets, so they drop straight in. Android keeps artwork inside the 61% safe circle.
  const mono = svg(1024, 1024, figures({ cx: 512, cy: 512, scale: 3.5, gap: 60, flat: PAPER }));
  const round = svg(1024, 1024, `<defs><clipPath id="r"><rect width="1024" height="1024" rx="228"/></clipPath></defs><g clip-path="url(#r)">${icon()}</g>`);
  // Seven figures blur together below about 40px, so browser-tab icons use only the centre one.
  const tiny = svg(1024, 1024, `<rect width="1024" height="1024" rx="228" fill="${PAPER}"/><g transform="translate(512 512) scale(18.5)"><defs><linearGradient id="t" gradientUnits="userSpaceOnUse" x1="0" y1="-25" x2="0" y2="25">${STOPS}</linearGradient></defs><g fill="url(#t)"><path fill-rule="evenodd" d="${circle(0, 0, 25)}${circle(0, -3, 18.6)}"/><circle cy="4.5" r="11.5"/></g></g>`);
  fs.writeFileSync(out('web', 'favicon.svg'), tiny);
  jobs.push(
    png(icon(), out('expo', 'icon.png'), 1024, { opaque: true }),
    png(svg(1024, 1024, badge(512, 306)), out('expo', 'android-icon-foreground.png'), 1024),
    png(svg(1024, 1024, field(1024, 1024)), out('expo', 'android-icon-background.png'), 1024, { opaque: true }),
    png(mono, out('expo', 'android-icon-monochrome.png'), 1024),
    png(svg(1024, 1024, seal({ cx: 512, cy: 512, size: 980, paper: PAPER })), out('expo', 'splash-icon.png'), 1024),
    png(tiny, out('expo', 'favicon.png'), 48),
    png(svg(96, 96, figures({ cx: 48, cy: 48, scale: 0.5, gap: 60, flat: PAPER })), out('expo', 'notification-icon.png'), 96),
    png(icon(), out('store', 'app-store-icon-1024.png'), 1024, { opaque: true }),
    png(icon(), out('store', 'google-play-icon-512.png'), 512),
    png(banner(1024, 500, 1), out('store', 'google-play-feature-1024x500.png'), 1024, { opaque: true }),
    png(banner(1200, 630, 1.15), out('web', 'social-share-1200x630.png'), 1200, { opaque: true }),
    png(icon(), out('web', 'apple-touch-icon-180.png'), 180, { opaque: true }),
    png(round, out('web', 'icon-192.png'), 192), png(round, out('web', 'icon-512.png'), 512),
    png(tiny, out('web', 'favicon-32.png'), 32),
  );
  await Promise.all(jobs);
  console.log('built', jobs.length, 'PNGs and', Object.keys(vec).length, 'SVGs');
})();
