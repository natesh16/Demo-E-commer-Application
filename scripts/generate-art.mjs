/**
 * Generates every product image as a local, deterministic SVG.
 *
 * Run with: npm run art
 *
 * Output:
 *   public/products/<productId>-1.svg … -3.svg   (60 products × 3 views)
 *   public/products/fallback-<categoryId>-1.svg … -3.svg
 *
 * No network access, no binary assets, no randomness that changes between runs.
 */
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const catalog = JSON.parse(await readFile(join(root, "src/data/catalog.json"), "utf8"));
const outDir = join(root, "public/products");

/* ------------------------------------------------------------------ */
/* helpers                                                             */
/* ------------------------------------------------------------------ */

function hash(text) {
  let value = 2166136261;
  for (let i = 0; i < text.length; i += 1) {
    value ^= text.charCodeAt(i);
    value = Math.imul(value, 16777619);
  }
  return value >>> 0;
}

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hexToRgb(hex) {
  const clean = hex.replace("#", "");
  return {
    r: parseInt(clean.slice(0, 2), 16),
    g: parseInt(clean.slice(2, 4), 16),
    b: parseInt(clean.slice(4, 6), 16),
  };
}

function mix(a, b, weight) {
  const x = hexToRgb(a);
  const y = hexToRgb(b);
  const channel = (from, to) =>
    Math.round(from + (to - from) * weight)
      .toString(16)
      .padStart(2, "0");
  return `#${channel(x.r, y.r)}${channel(x.g, y.g)}${channel(x.b, y.b)}`;
}

function esc(text) {
  return String(text).replace(/[&<>"']/g, (char) => {
    const map = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" };
    return map[char];
  });
}

function truncate(text, max) {
  return text.length <= max ? text : `${text.slice(0, max - 1).trimEnd()}…`;
}

/* ------------------------------------------------------------------ */
/* category glyphs (240 × 240, stroke based)                           */
/* ------------------------------------------------------------------ */

const GLYPHS = {
  audio: `
    <path d="M34 150v-26a86 86 0 0 1 172 0v26" />
    <rect x="22" y="138" width="46" height="72" rx="20" />
    <rect x="172" y="138" width="46" height="72" rx="20" />
    <path d="M150 78a44 44 0 0 1 34 43" opacity=".55" />
  `,
  wearables: `
    <rect x="72" y="58" width="96" height="124" rx="30" />
    <path d="M96 58V30h48v28M96 182v28h48v-28" />
    <path d="M120 96v28l20 14" />
    <circle cx="120" cy="120" r="10" opacity=".5" />
  `,
  computers: `
    <rect x="30" y="52" width="180" height="116" rx="12" />
    <path d="M10 192h220" />
    <path d="M94 168h52" opacity=".6" />
    <path d="M56 88h64M56 112h42" opacity=".45" />
  `,
  mobile: `
    <rect x="64" y="22" width="112" height="196" rx="26" />
    <path d="M104 44h32" opacity=".6" />
    <circle cx="120" cy="190" r="7" opacity=".5" />
    <path d="M88 84h64M88 106h44" opacity=".4" />
  `,
  home: `
    <path d="M30 112 120 36l90 76" />
    <path d="M50 104v100h140V104" />
    <path d="M96 204v-58h48v58" />
    <path d="M150 74v-26h22v44" opacity=".55" />
  `,
  fashion: `
    <path d="M88 40 46 62l16 44 26-10v112h64V96l26 10 16-44-42-22" />
    <path d="M88 40a32 32 0 0 0 64 0" opacity=".6" />
  `,
  beauty: `
    <rect x="84" y="92" width="72" height="118" rx="20" />
    <path d="M102 92V60h36v32" />
    <path d="M112 34h16" />
    <path d="M96 128h48M96 152h34" opacity=".45" />
  `,
  gaming: `
    <path d="M70 84h100a42 42 0 0 1 40 50l-8 40a24 24 0 0 1-42 14l-16-22h-48l-16 22a24 24 0 0 1-42-14l-8-40a42 42 0 0 1 40-50Z" />
    <path d="M84 108v32M68 124h32" />
    <circle cx="160" cy="114" r="7" />
    <circle cx="178" cy="132" r="7" />
  `,
};

const FALLBACK_GLYPHS = {
  audio: GLYPHS.audio,
  wearables: GLYPHS.wearables,
  computers: GLYPHS.computers,
  mobile: GLYPHS.mobile,
  home: GLYPHS.home,
  fashion: GLYPHS.fashion,
  beauty: GLYPHS.beauty,
  gaming: GLYPHS.gaming,
};

/* ------------------------------------------------------------------ */
/* artwork                                                             */
/* ------------------------------------------------------------------ */

function art({ id, name, brand, category, index, view }) {
  const random = rng(hash(`${id}:${view}`));
  const [base, accent] = category.palette;
  const dark = mix(base, "#07070d", 0.42);
  const mid = mix(accent, "#0b0b14", 0.18);
  const glow = mix(accent, "#ffffff", 0.28);
  const angle = 100 + view * 55 + Math.round(random() * 30);
  const glyph = FALLBACK_GLYPHS[category.id] ?? FALLBACK_GLYPHS.audio;
  const rotate = view === 1 ? 0 : view === 2 ? -14 : 12;
  const glyphScale = view === 1 ? 1.75 : view === 2 ? 2.15 : 1.5;
  const shiftX = view === 1 ? 0 : view === 2 ? 26 : -18;
  const shiftY = view === 1 ? 0 : view === 2 ? 34 : -10;
  const label = truncate(name, view === 2 ? 20 : 26);

  const blobs = Array.from({ length: 3 }, (_, i) => {
    const cx = 120 + random() * 560;
    const cy = 160 + random() * 620;
    const r = 90 + random() * 190;
    return `<circle cx="${cx.toFixed(0)}" cy="${cy.toFixed(0)}" r="${r.toFixed(
      0
    )}" fill="${i === 0 ? glow : accent}" opacity="${(0.1 + random() * 0.1).toFixed(2)}" />`;
  }).join("");

  const rings = Array.from({ length: 3 }, (_, i) => {
    const r = 210 + i * 62 + view * 8;
    return `<circle cx="400" cy="470" r="${r}" fill="none" stroke="#ffffff" stroke-opacity="${(
      0.1 -
      i * 0.02
    ).toFixed(2)}" stroke-width="1.5" />`;
  }).join("");

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 1000" width="800" height="1000" role="img" aria-label="${esc(
    name
  )}">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1" gradientTransform="rotate(${angle} 0.5 0.5)">
      <stop offset="0" stop-color="${dark}" />
      <stop offset="0.55" stop-color="${mix(base, mid, 0.55)}" />
      <stop offset="1" stop-color="${mid}" />
    </linearGradient>
    <radialGradient id="halo" cx="50%" cy="38%" r="62%">
      <stop offset="0" stop-color="${glow}" stop-opacity="0.34" />
      <stop offset="1" stop-color="${glow}" stop-opacity="0" />
    </radialGradient>
    <filter id="soft" x="-30%" y="-30%" width="160%" height="160%">
      <feGaussianBlur stdDeviation="26" />
    </filter>
  </defs>

  <rect width="800" height="1000" fill="url(#bg)" />
  ${blobs}
  <rect width="800" height="1000" fill="url(#halo)" />

  <g opacity="0.22" stroke="#ffffff" stroke-width="1">
    ${Array.from({ length: 7 }, (_, i) => `<path d="M0 ${170 + i * 110}H800" />`).join("")}
  </g>

  ${rings}

  <g transform="translate(${400 + shiftX} ${470 + shiftY}) rotate(${rotate}) scale(${glyphScale}) translate(-120 -120)"
     fill="none" stroke="#ffffff" stroke-opacity="0.92" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round">
    ${glyph}
  </g>

  <g fill="none" stroke="${glow}" stroke-opacity="0.5" stroke-width="1.5">
    <circle cx="${400 + shiftX}" cy="${470 + shiftY}" r="${140 + view * 18}" />
    <path d="M${400 + shiftX - 190} ${470 + shiftY}h-46M${400 + shiftX + 190} ${
      470 + shiftY
    }h46" />
  </g>

  <g font-family="ui-sans-serif, system-ui, -apple-system, 'Segoe UI', sans-serif" fill="#ffffff">
    <text x="64" y="86" font-size="15" letter-spacing="6" opacity="0.62">SHOPVERSE</text>
    <text x="736" y="86" font-size="15" letter-spacing="3" text-anchor="end" opacity="0.5">${String(
      index + 1
    ).padStart(2, "0")} / ${String(catalog.products.length).padStart(2, "0")}</text>

    <text x="64" y="862" font-size="15" letter-spacing="4" opacity="0.6">${esc(
      brand.toUpperCase()
    )} · ${esc(category.name.toUpperCase())}</text>
    <text x="64" y="912" font-size="38" font-weight="600" letter-spacing="-0.5">${esc(label)}</text>
    <text x="64" y="948" font-size="15" letter-spacing="2" opacity="0.5">VIEW 0${view} · ${esc(
      id.toUpperCase()
    )}</text>

    <rect x="64" y="970" width="120" height="4" rx="2" fill="${glow}" opacity="0.85" />
  </g>
</svg>
`;
}

/* ------------------------------------------------------------------ */
/* write files                                                         */
/* ------------------------------------------------------------------ */

await mkdir(outDir, { recursive: true });

let written = 0;

for (const [index, product] of catalog.products.entries()) {
  const category = catalog.categories.find((item) => item.id === product.category);
  const brand = catalog.brands.find((item) => item.id === product.brand) ?? { name: product.brand };
  if (!category) throw new Error(`Unknown category ${product.category} for ${product.id}`);

  for (const view of [1, 2, 3]) {
    const svg = art({
      id: product.id,
      name: product.name,
      brand: brand.name,
      category,
      index,
      view,
    });
    await writeFile(join(outDir, `${product.id}-${view}.svg`), svg, "utf8");
    written += 1;
  }
}

for (const category of catalog.categories) {
  for (const view of [1, 2, 3]) {
    const svg = art({
      id: `${category.id}-fallback`,
      name: category.name,
      brand: "Shopverse",
      category,
      index: catalog.categories.indexOf(category),
      view,
    });
    await writeFile(join(outDir, `fallback-${category.id}-${view}.svg`), svg, "utf8");
    written += 1;
  }
}

console.log(`Generated ${written} SVG files in public/products`);
