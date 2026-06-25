// lib/logo.js — Gerador de marca SVG (MODUS Asset Engine)
// Gera um logotipo a partir de iniciais + paleta. Sem dependências.

/** Deriva iniciais de um nome. "Clínica Lumina" -> "CL"; "MODUS" -> "MO". */
export function deriveInitials(name) {
  const clean = String(name || '').replace(/[|]/g, ' ').replace(/[^\p{L}\s]/gu, ' ').trim();
  const words = clean.split(/\s+/).filter(Boolean);
  if (!words.length) return 'M';
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return (words[0][0] + words[words.length - 1][0]).toUpperCase();
}

/**
 * Marca para uso inline (nav/rodapé).
 * variant: 'diamond' (assinatura geométrica) | 'monogram' (iniciais em cápsula)
 */
export function generateLogoSVG(opts = {}) {
  const {
    accent = '#C4922A',
    variant = 'diamond',
    initials = '',
    size = 20,
    className = 'shrink-0',
    fontFamily = "'Inter','Helvetica Neue',Arial,sans-serif",
  } = opts;
  const cls = className ? ` class="${className}"` : '';

  if (variant === 'monogram') {
    const txt = (initials || 'M').slice(0, 2);
    const s = size + 6;
    return `<svg width="${s}" height="${s}" viewBox="0 0 32 32" fill="none"${cls}>`
      + `<rect x="0.75" y="0.75" width="30.5" height="30.5" rx="7" stroke="${accent}" stroke-width="1.3"/>`
      + `<text x="16" y="21" text-anchor="middle" font-family="${fontFamily}" font-size="13" font-weight="500" letter-spacing="0.5" fill="${accent}">${txt}</text>`
      + `</svg>`;
  }

  // default: diamante (assinatura MODUS)
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none"${cls}>`
    + `<path d="M12 2.5 21.5 12 12 21.5 2.5 12Z" stroke="${accent}" stroke-width="1.3"/>`
    + `<rect x="11.1" y="11.1" width="1.8" height="1.8" fill="${accent}"/>`
    + `</svg>`;
}

/** Favicon standalone (com fundo) — 32x32. */
export function generateFaviconSVG(opts = {}) {
  const { accent = '#C4922A', ink = '#0C0C0C', variant = 'diamond', initials = '' } = opts;
  const bg = `<rect width="32" height="32" rx="6" fill="${ink}"/>`;
  if (variant === 'monogram') {
    const txt = (initials || 'M').slice(0, 2);
    return `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32">${bg}`
      + `<text x="16" y="21" text-anchor="middle" font-family="Arial,sans-serif" font-size="13" font-weight="600" letter-spacing="0.5" fill="${accent}">${txt}</text></svg>`;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32">${bg}`
    + `<path d="M16 6 26 16 16 26 6 16Z" fill="none" stroke="${accent}" stroke-width="1.6"/>`
    + `<rect x="14.8" y="14.8" width="2.4" height="2.4" fill="${accent}"/></svg>`;
}
