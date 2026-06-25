# 03 · MODUS | Strategy — Gerador de Ativos Premium

Não é um site único: é um **motor**. Um template premium + um build que lê um JSON de
cliente e gera um site com **branding único** (cores, fontes, logo, conteúdo e seções).

> **Objetivo:** duplicar a pasta → trocar `config-clientes.json` → `npm run build` → site novo em ~30s.

## Arquitetura

| Arquivo | Papel |
|---------|-------|
| `config-clientes.json` | **O único arquivo a editar por cliente.** Tema, fontes, logo, textos, toggles. |
| `config-clientes.exemplo.json` | Exemplo real (Clínica Lumina — tema claro, monograma, portfólio off). |
| `template.html` | Estrutura com `{{placeholders}}`, `<!--IF-->` e `<!--EACH-->`. Não tem conteúdo fixo de marca. |
| `generate.js` | **Scaffolder.** Cria a pasta de um novo cliente + `config-clientes.json` pré-preenchido. |
| `build.js` | O motor. Lê o JSON + template → escreve `dist/index.html` (+ `favicon.svg`). |
| `lib/logo.js` | Gerador de logo SVG (iniciais + paleta): `diamond` ou `monogram`. |
| `api/apply.js` | Serverless Function de captura de leads (marca/destino via env vars). |
| `dist/` | **Saída gerada.** É o que a Vercel publica. Não edite à mão. |
| `vercel.json` | `buildCommand: node build.js` + `outputDirectory: dist`. |

## Uso

```bash
node generate.js --cliente "Clinica XPTO"   # cria pasta + config do cliente (scaffolder)
npm run build                               # gera dist/ a partir de config-clientes.json
npm run build:exemplo                       # gera a partir do exemplo (Clínica Lumina)
node build.js outro.json                    # gera a partir de um config específico
```

### Fluxo para um novo cliente (≈30s)
```bash
# 1. Cria a pasta do cliente já com o config pré-preenchido (e opcionalmente já buildando):
node generate.js --cliente "Clinica XPTO" --build
#    (sem --out, cria em ../clientes/Clinica_XPTO)

# 2. Edite os campos "EDITE:" do config-clientes.json (tema, fontes, textos).
# 3. Rebuild + deploy:
cd ../clientes/Clinica_XPTO
npm run build
npx vercel --prod --yes
```

**Flags do `generate.js`:** `--cliente <nome>` (obrigatório) · `--out <dir>` (base; padrão `../clientes`) ·
`--build` (já roda o build) · `--force` (sobrescreve pasta existente).
Deriva automaticamente: `brand.name`, iniciais do logo (monograma), domínio placeholder e e-mail.
Via npm: `npm run new -- --cliente "Clinica XPTO" --build`.

## Schema do `config-clientes.json`

- **`estilo`** — layout do site: `editorial` | `split` | `clinico` | `minimal` (padrão `editorial`).
- **`showcase`** — `true` gera previews dos outros estilos em `dist/estilos/<estilo>/` (usado só no site MODUS).
- **`brand`** — `name`, `suffix`, `tagline`, `email`, `domain`, `metaTitle`, `metaDescription`, `ogTitle`, `ogDescription`.
- **`logo`** — `variant` (`diamond` | `monogram`), `showInitials` (bool), `initials` (vazio = deriva do nome).
- **`theme`** — `ink`, `inkSoft`, `surface`, `surface2`, `line`, `bone`, `boneDim`, `accent`, `accentDeep`.
  > Inverter `ink`↔`bone` transforma o site em **tema claro** (ver exemplo Lumina). O accent recolore tudo.
- **`fonts`** — `sans`, `serif`, `mono` (nomes do Google Fonts; a URL é montada automaticamente).
- **`sections`** — liga/desliga: `exclusividade`, `metodo`, `portfolio`, `processo`, `depoimentos`, `cta`, `estilos` (vitrine, só MODUS).
- **`hero`** — `eyebrow`, `title`, `subtitle` (aceitam HTML), `image` (vazio = sem imagem), `ctaPrimary`/`ctaSecondary` (`{label, href}`).
- **`exclusividade[]`** — `{label, text}`.
- **`metodo`** — `eyebrow`, `title`, `intro`, `pilares[]` (`{num, title, text}`).
- **`processo`** — `eyebrow`, `title`, `intro`, `steps[]` (`{num, title, text}`).
- **`depoimentos`** — `eyebrow`, `title`, `items[]` (`{quote, author, role}`).
- **`cta`** — `eyebrow`, `title` (HTML), `intro`, `note`.

> O **portfólio** (Lumina/Atlas/Botânica) é o showcase do MODUS e é **estático** — para
> sites de cliente, deixe `sections.portfolio: false`.

## Estilos de layout (4 esqueletos)

O motor varia **estrutura**, não só cor/fonte. Cada estilo é um `templates/<estilo>.html` que monta
partials compartilhados (`partials/head|nav|cta|footer|scripts.html`) + CSS opcional (`styles/<estilo>.css`).

| Estilo | Esqueleto | Vibe |
|--------|-----------|------|
| `editorial` | Hero à esquerda, cards em grade, dot-grid | Consultoria / institucional |
| `split` | Hero 50/50 com imagem full-height, método em lista editorial, título serifado | Estética / lifestyle |
| `clinico` | Grade visível, monoespaçado, cantos retos, denso | Performance / medicina |
| `minimal` | Centralizado, respiro enorme, tipografia gigante, 1 coluna | Luxo silencioso |
| `vitrine` | Hero full-bleed (imagem + scrim), faixas edge-to-edge | Estética de luxo, spa, lifestyle |
| `dossie` | Coluna serifada estreita + índice fixo, seções numeradas (whitepaper) | Medicina séria, consultoria |
| `stack` | Painéis full-viewport com scroll-snap, 1 ideia por tela | Tech, lançamento, marca ousada |

Trocar o layout = mudar `"estilo"` no JSON. Via scaffolder: `--estilo split`.
Para criar um novo estilo: adicione `templates/<nome>.html` (use os `<!--INCLUDE:partials/...-->`) e, se precisar, `styles/<nome>.css`.

**Vitrine:** com `"showcase": true`, o build gera previews navegáveis de cada estilo em
`/estilos/<estilo>/` — é o que alimenta a seção "Estilos" do site MODUS.

## Captura de leads — `api/apply.js`

Vercel Serverless Function. Recebe o form por POST e envia por e-mail via [Resend](https://resend.com).
Configurável **por deploy** via Environment Variables (Vercel → Settings):

| Variável | Função |
|----------|--------|
| `RESEND_API_KEY` | Chave do Resend. Sem ela, o lead só vai pro log. |
| `LEAD_NOTIFY_EMAIL` | Destino dos leads (padrão `contato@modusstrategy.com.br`). |
| `LEAD_FROM_EMAIL` | Remetente (domínio verificado em produção). |
| `BRAND_NAME` | Nome da marca no e-mail (padrão `MODUS | Strategy`). |

## Deploy na Vercel

```bash
npx vercel --prod --yes
```
A Vercel detecta `vercel.json`, roda `node build.js`, publica `dist/` e mantém `/api` como function.

> **Teste local:** `npm run build && npx serve dist`. A rota `/api/apply` só roda em produção
> ou com `npx vercel dev`.

## Checklist pré-go-live (por cliente)
- [ ] `config-clientes.json` revisado (marca, tema, fontes, seções, textos).
- [ ] `npm run build` sem "placeholder órfão".
- [ ] Env vars no projeto Vercel (`RESEND_API_KEY`, `LEAD_NOTIFY_EMAIL`, `LEAD_FROM_EMAIL`, `BRAND_NAME`).
- [ ] Domínio apontado (Registro.br → nameservers da Vercel).
