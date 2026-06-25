// generate.js — Scaffolder do MODUS Asset Engine
// Cria a pasta de um novo projeto-cliente e gera o config-clientes.json pré-preenchido.
//
// Uso:
//   node generate.js --cliente "Clinica_XPTO"
//   node generate.js --cliente "Clínica Lumina" --out ../clientes --build
//
// Flags:
//   --cliente <nome>   (obrigatório) nome do cliente. Vira pasta + brand.name.
//   --estilo <nome>    editorial | split | clinico | minimal | vitrine | dossie | stack (padrão: editorial).
//   --out <dir>        pasta-base de saída (padrão: ../clientes, ao lado dos módulos).
//   --build            já roda `node build.js` no projeto novo após criar.
//   --force            sobrescreve a pasta se ela já existir.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { deriveInitials } from './lib/logo.js';

const ROOT = path.dirname(fileURLToPath(import.meta.url));

/* ───────── args ───────── */
function parseArgs(argv) {
  const out = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith('--')) {
      const eq = a.indexOf('=');
      if (eq > -1) { out[a.slice(2, eq)] = a.slice(eq + 1); continue; }
      const key = a.slice(2);
      const next = argv[i + 1];
      if (next !== undefined && !next.startsWith('--')) { out[key] = next; i++; }
      else out[key] = true;
    } else out._.push(a);
  }
  return out;
}

const args = parseArgs(process.argv.slice(2));
const clienteRaw = typeof args.cliente === 'string' ? args.cliente.trim() : '';

if (!clienteRaw) {
  console.error(`
  Uso: node generate.js --cliente "Nome do Cliente" [--estilo editorial|split|clinico|minimal|vitrine|dossie|stack] [--out ../clientes] [--build] [--force]
`);
  process.exit(1);
}

/* ───────── helpers ───────── */
const humanize = (s) => s.replace(/[_\-]+/g, ' ').replace(/\s+/g, ' ').trim();
// NFD + filtro [^a-z0-9] já remove acentos (marcas combinantes) e símbolos.
const slugify = (s) => String(s).normalize('NFD').toLowerCase().replace(/[^a-z0-9]+/g, '');
const folderSafe = (s) => s.replace(/[^\w\-]+/g, '_').replace(/^_+|_+$/g, '');

const brandName = humanize(clienteRaw);
const initials = deriveInitials(brandName);
const slug = slugify(brandName) || 'cliente';
const domain = `${slug}.com.br`;
const folderName = folderSafe(clienteRaw) || 'cliente';

const STYLES = fs.existsSync(path.join(ROOT, 'templates'))
  ? fs.readdirSync(path.join(ROOT, 'templates')).filter((f) => f.endsWith('.html')).map((f) => f.slice(0, -5))
  : ['editorial'];
let estilo = (typeof args.estilo === 'string' ? args.estilo.trim() : '') || 'editorial';
if (!STYLES.includes(estilo)) {
  console.error(`  ⚠ Estilo "${estilo}" inválido. Use: ${STYLES.join(', ')}. Caindo para "editorial".`);
  estilo = 'editorial';
}

const baseOut = args.out ? path.resolve(process.cwd(), String(args.out)) : path.resolve(ROOT, '..', 'clientes');
const target = path.join(baseOut, folderName);

/* ───────── guarda contra sobrescrita ───────── */
if (fs.existsSync(target) && !args.force) {
  console.error(`\n  ✗ A pasta já existe: ${target}\n    Use --force para sobrescrever.\n`);
  process.exit(1);
}

/* ───────── copia o motor (whitelist) ───────── */
const WHITELIST = ['template.html', 'build.js', 'vercel.json', '.gitignore', '.env.example', 'lib', 'api', 'README.md'];
fs.mkdirSync(target, { recursive: true });
for (const item of WHITELIST) {
  const src = path.join(ROOT, item);
  if (fs.existsSync(src)) fs.cpSync(src, path.join(target, item), { recursive: true });
}

/* ───────── package.json customizado ───────── */
const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
pkg.name = `site-${slug}`;
pkg.description = `${brandName} — site (MODUS Asset Engine).`;
if (pkg.scripts) delete pkg.scripts['build:exemplo'];
fs.writeFileSync(path.join(target, 'package.json'), JSON.stringify(pkg, null, 2) + '\n', 'utf8');

/* ───────── config-clientes.json pré-preenchido ───────── */
const config = {
  estilo,
  showcase: false,
  brand: {
    name: brandName,
    suffix: '',
    tagline: `${brandName} — atendimento premium, por hora marcada.`,
    email: `contato@${domain}`,
    domain,
    metaTitle: `${brandName}`,
    metaDescription: `${brandName} — atendimento premium, por agendamento.`,
    ogTitle: brandName,
    ogDescription: `${brandName} — atendimento premium, por agendamento.`,
  },
  logo: { variant: 'monogram', showInitials: true, initials },
  theme: {
    ink: '#0C0C0C', inkSoft: '#111111', surface: '#171717', surface2: '#1F1F1F',
    line: '#2A2A2A', bone: '#F4F1EC', boneDim: '#9D978D', accent: '#C4922A', accentDeep: '#7A5C2E',
  },
  fonts: { sans: 'Inter', serif: 'Playfair Display', mono: 'JetBrains Mono' },
  sections: { exclusividade: true, metodo: true, portfolio: false, processo: false, depoimentos: false, cta: true, estilos: false },
  hero: {
    eyebrow: 'Atendimento <span class="text-amber">·</span> Cuidado <span class="text-amber">·</span> Resultado',
    title: `Bem-vindo à<br class="hidden sm:block" /> ${brandName}<span class="text-amber">.</span>`,
    subtitle: 'EDITE: um subtítulo que comunica o valor e para quem é. Marca que comunica valor, agenda sem furo.',
    image: '',
    ctaPrimary: { label: 'Agendar', href: '#aplicar' },
    ctaSecondary: { label: 'Conhecer', href: '#metodo' },
  },
  exclusividade: [
    { label: 'Atendimento', text: 'Exclusivamente por agendamento.' },
    { label: 'Experiência', text: 'Ambiente pensado nos mínimos detalhes.' },
    { label: 'Foco', text: 'Qualidade acima de volume.' },
  ],
  metodo: {
    eyebrow: 'Como funciona',
    title: 'Sua experiência, em três tempos.',
    intro: 'EDITE: uma frase que resume a jornada do cliente.',
    pilares: [
      { num: '01', title: 'Avaliação', text: 'EDITE: descreva a primeira etapa do atendimento.' },
      { num: '02', title: 'Protocolo', text: 'EDITE: descreva a etapa principal — o serviço entregue.' },
      { num: '03', title: 'Acompanhamento', text: 'EDITE: descreva o pós-atendimento e a manutenção.' },
    ],
  },
  processo: { eyebrow: '', title: '', intro: '', steps: [] },
  depoimentos: { eyebrow: 'Depoimentos', title: 'O que dizem.', items: [] },
  cta: {
    eyebrow: 'Agendamento',
    title: 'Agende seu<br/>horário<span class="text-amber">.</span>',
    intro: 'Deixe seus dados e retornamos para confirmar o melhor horário.',
    note: 'Retorno em até 24 horas.',
  },
};
fs.writeFileSync(path.join(target, 'config-clientes.json'), JSON.stringify(config, null, 2) + '\n', 'utf8');

/* ───────── build opcional ───────── */
let built = false;
if (args.build) {
  try {
    execFileSync(process.execPath, ['build.js'], { cwd: target, stdio: 'inherit' });
    built = true;
  } catch {
    console.error('  ⚠ build falhou — rode `node build.js` dentro da pasta para ver o erro.');
  }
}

/* ───────── summary ───────── */
console.log(`
  ✦  Novo projeto criado
  ├─ Cliente : ${brandName}  ·  iniciais "${initials}"  ·  logo monograma
  ├─ Estilo  : ${estilo}
  ├─ Domínio : ${domain}  (placeholder — ajuste no JSON)
  ├─ Pasta   : ${target}
  ├─ Config  : config-clientes.json (pré-preenchido — procure por "EDITE:")
  └─ Build   : ${built ? 'dist/ gerado ✓' : 'pendente'}

  Próximos passos:
    1. Edite ${path.join(folderName, 'config-clientes.json')} (tema, fontes, textos).
    2. ${built ? 'Revise dist/index.html.' : 'node build.js   (ou: npm run build)'}
    3. npx vercel --prod --yes
`);
