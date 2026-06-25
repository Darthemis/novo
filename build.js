// build.js — MODUS Asset Engine (multi-layout + vitrine de estilos)
// Lê um JSON de cliente + um template de ESTILO (templates/<estilo>.html) e gera
// dist/index.html. Se config.showcase = true, também gera dist/estilos/<estilo>/ (previews).
//
// Uso:
//   node build.js                          (config-clientes.json)
//   node build.js outro.json               (config específico)
//   MODUS_OUT=/tmp/site node build.js       (muda a saída)

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { generateLogoSVG, generateFaviconSVG, deriveInitials } from './lib/logo.js';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const CONFIG_FILE = process.argv[2] || process.env.MODUS_CONFIG || 'config-clientes.json';
const OUT_DIR = process.env.MODUS_OUT ? path.resolve(process.env.MODUS_OUT) : path.join(ROOT, 'dist');
const TPL_DIR = path.join(ROOT, 'templates');

/* ───────── helpers ───────── */
const readJSON = (f) => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8'));
const get = (obj, p) => String(p).split('.').reduce((a, k) => (a == null ? undefined : a[k]), obj);

function hexToRgb(hex) {
  let h = String(hex).replace('#', '').trim();
  if (h.length === 3) h = h.split('').map((c) => c + c).join('');
  const n = parseInt(h, 16);
  return `${(n >> 16) & 255},${(n >> 8) & 255},${n & 255}`;
}
function googleFontsUrl(fonts = {}) {
  const enc = (s) => String(s || 'Inter').trim().replace(/\s+/g, '+');
  return `https://fonts.googleapis.com/css2?` + [
    `family=${enc(fonts.sans)}:wght@300;400;500;600`,
    `family=${enc(fonts.serif)}:ital,wght@0,400;0,500;0,600;1,400`,
    `family=${enc(fonts.mono)}:wght@400;500`,
  ].join('&') + `&display=swap`;
}
const listStyles = () =>
  fs.existsSync(TPL_DIR) ? fs.readdirSync(TPL_DIR).filter((f) => f.endsWith('.html')).map((f) => f.slice(0, -5)) : [];

/* ───────── load config + base computed ───────── */
const config = readJSON(CONFIG_FILE);
const rawInitials = ((config.logo && config.logo.initials) || '').trim();
const initials = rawInitials || deriveInitials(`${config.brand?.name || ''} ${config.brand?.suffix || ''}`);

const baseComputed = {
  fontsUrl: (config.fonts && config.fonts.googleFontsUrl) || googleFontsUrl(config.fonts),
  THEME_ACCENT_RGB: hexToRgb(config.theme?.accent || '#C4922A'),
  LOGO_MARK: generateLogoSVG({
    accent: config.theme?.accent, variant: config.logo?.variant,
    initials: config.logo?.showInitials ? initials : '', size: 20,
  }),
};

/* ───────── render(estilo) → HTML ───────── */
function render(estilo) {
  const tplPath = path.join(TPL_DIR, `${estilo}.html`);
  if (!fs.existsSync(tplPath)) {
    console.error(`\n  ✗ Estilo "${estilo}" não encontrado. Disponíveis: ${listStyles().join(', ')}\n`);
    process.exit(1);
  }
  let html = fs.readFileSync(tplPath, 'utf8');

  // INCLUDE (partials, recursivo)
  let guard = 0;
  while (html.includes('<!--INCLUDE:')) {
    if (++guard > 50) { console.error('  ⚠ INCLUDE: possível loop — abortando.'); break; }
    html = html.replace(/<!--INCLUDE:([\w./-]+)-->/g, (_m, rel) => {
      const fp = path.join(ROOT, rel);
      return fs.existsSync(fp) ? fs.readFileSync(fp, 'utf8') : `<!-- INCLUDE ausente: ${rel} -->`;
    });
  }

  const stylePath = path.join(ROOT, 'styles', `${estilo}.css`);
  const computed = { ...baseComputed, STYLE_CSS: fs.existsSync(stylePath) ? fs.readFileSync(stylePath, 'utf8') : '' };

  // 1) IF
  html = html.replace(/<!--IF:([\w.!]+)-->([\s\S]*?)<!--ENDIF-->/g, (_m, expr, block) => {
    const neg = expr.startsWith('!');
    const key = neg ? expr.slice(1) : expr;
    const val = get(config, key);
    const truthy = Array.isArray(val) ? val.length > 0 : !!val;
    return (neg ? !truthy : truthy) ? block : '';
  });
  // 2) EACH
  html = html.replace(/<!--EACH:([\w.]+)-->([\s\S]*?)<!--ENDEACH-->/g, (_m, listPath, block) => {
    const arr = get(config, listPath);
    if (!Array.isArray(arr)) return '';
    return arr.map((item) =>
      block.replace(/\{\{\s*([\w.]+)\s*\}\}/g, (mm, key) => {
        const v = get(item, key);
        return v == null ? mm : String(v);
      })
    ).join('');
  });
  // 3) Scalars
  html = html.replace(/\{\{\s*([\w.]+)\s*\}\}/g, (_mm, key) => {
    if (key in computed) return computed[key];
    const v = get(config, key);
    return v == null ? '' : String(v);
  });

  return html;
}

/* ───────── preview banner (só nas páginas de vitrine) ───────── */
const banner = (s) =>
  `<div style="position:fixed;z-index:90;bottom:16px;left:50%;transform:translateX(-50%);display:flex;gap:10px;align-items:center;background:#0C0C0C;color:#F4F1EC;font:500 11px/1 ui-monospace,monospace;letter-spacing:.12em;text-transform:uppercase;padding:10px 16px;border:1px solid #2A2A2A;border-radius:999px;box-shadow:0 8px 30px rgba(0,0,0,.45)">Preview · estilo ${s} <a href="/" style="color:#C4922A;text-decoration:none">&#8617; voltar</a></div>`;

const favicon = generateFaviconSVG({
  accent: config.theme?.accent, ink: config.theme?.ink,
  variant: config.logo?.variant, initials: config.logo?.showInitials ? initials : '',
});

/* ───────── build principal ───────── */
const mainEstilo = String(config.estilo || 'editorial').trim();
fs.mkdirSync(OUT_DIR, { recursive: true });
fs.writeFileSync(path.join(OUT_DIR, 'index.html'), render(mainEstilo), 'utf8');
fs.writeFileSync(path.join(OUT_DIR, 'favicon.svg'), favicon, 'utf8');

/* ───────── vitrine de estilos (previews) ───────── */
const previews = [];
if (config.showcase) {
  for (const s of listStyles()) {
    if (s === mainEstilo) continue;
    // Nos previews, âncoras de seções que só existem no editorial voltam para a principal.
    let h = render(s)
      .replace(/(<body[^>]*>)/, `$1${banner(s)}`)
      .replace(/href="#estilos"/g, 'href="/#estilos"')
      .replace(/href="#trabalho"/g, 'href="/#trabalho"');
    const dir = path.join(OUT_DIR, 'estilos', s);
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'index.html'), h, 'utf8');
    fs.writeFileSync(path.join(dir, 'favicon.svg'), favicon, 'utf8');
    previews.push(s);
  }
}

/* ───────── summary ───────── */
const sectionsOn = Object.entries(config.sections || {}).filter(([, v]) => v).map(([k]) => k).join(', ');
const mainHtml = fs.readFileSync(path.join(OUT_DIR, 'index.html'), 'utf8');
const leftover = (mainHtml.match(/\{\{[\w.]+\}\}/g) || []).length;

console.log(`
  ✦  MODUS Asset Engine
  ├─ Config   : ${CONFIG_FILE}
  ├─ Estilo   : ${mainEstilo}   (disponíveis: ${listStyles().join(', ')})
  ├─ Marca    : ${config.brand?.name || ''} ${config.brand?.suffix || ''}  ·  iniciais "${initials}"
  ├─ Accent   : ${config.theme?.accent}  (rgb ${baseComputed.THEME_ACCENT_RGB})
  ├─ Fontes   : ${config.fonts?.sans} / ${config.fonts?.serif} / ${config.fonts?.mono}
  ├─ Seções   : ${sectionsOn}
  ├─ Vitrine  : ${previews.length ? previews.map((s) => `/estilos/${s}/`).join('  ') : 'desativada'}
  ├─ Pendência: ${leftover === 0 ? 'nenhum placeholder órfão' : leftover + ' placeholder(s) sem valor'}
  └─ Saída    : ${path.relative(ROOT, OUT_DIR)}/index.html  (+ favicon.svg)
`);
