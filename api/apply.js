// MODUS | Strategy — Captura e triagem de leads de alto ticket
// Vercel Serverless Function (Node 18+). Sem dependências: usa fetch nativo.
//
// Recebe a aplicação do formulário (POST JSON) e envia por e-mail via Resend
// direto para o destinatário configurado em LEAD_NOTIFY_EMAIL.
//
// Variáveis de ambiente (configurar na Vercel → Settings → Environment Variables):
//   RESEND_API_KEY    — chave da API do Resend (https://resend.com)
//   LEAD_NOTIFY_EMAIL — para onde os leads vão (padrão abaixo)
//   LEAD_FROM_EMAIL   — remetente; em produção use um domínio verificado no Resend

const NOTIFY_TO = process.env.LEAD_NOTIFY_EMAIL || 'contato@modusstrategy.com.br';
const FROM      = process.env.LEAD_FROM_EMAIL   || 'MODUS Strategy <onboarding@resend.dev>';
const BRAND     = process.env.BRAND_NAME        || 'MODUS | Strategy'; // por cliente, via env var

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ ok: false, error: 'Método não permitido.' });
  }

  // A Vercel já faz parse de JSON em req.body; cobrimos string por segurança.
  const body = typeof req.body === 'string' ? safeParse(req.body) : (req.body || {});

  // Honeypot anti-spam: campo invisível que só bots preenchem.
  if (clean(body.website)) {
    return res.status(200).json({ ok: true }); // finge sucesso, descarta silenciosamente
  }

  const nome  = clean(body.nome);
  const email = clean(body.email);
  if (!nome || !isEmail(email)) {
    return res.status(400).json({ ok: false, error: 'Nome e e-mail válidos são obrigatórios.' });
  }

  const lead = {
    nome,
    email,
    clinica:     clean(body.clinica)     || '—',
    area:        clean(body.area)        || '—',
    momento:     clean(body.momento)     || '—',
    gargalo:     clean(body.gargalo)     || '—',
    mensagem:    clean(body.mensagem)    || '—',
    recebidoEm:  new Date().toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' }),
    origem:      clean(req.headers['referer']) || '—',
  };

  const assunto = `[MODUS · Lead] ${lead.clinica} — ${lead.momento}`;
  const html = renderEmail(lead);
  const text = renderText(lead);

  // Sem chave configurada: registra no log e devolve ok (UX funciona em preview/dev).
  const key = process.env.RESEND_API_KEY;
  if (!key) {
    console.log('[MODUS LEAD — RESEND_API_KEY ausente, não enviado]', lead);
    return res.status(200).json({ ok: true, delivered: false });
  }

  try {
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${key}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: FROM,
        to: [NOTIFY_TO],
        reply_to: email,        // responder ao lead com 1 clique
        subject: assunto,
        html,
        text,
      }),
    });

    if (!r.ok) {
      const detail = await r.text();
      console.error('[MODUS LEAD — falha Resend]', r.status, detail, lead);
      return res.status(502).json({ ok: false, error: 'Falha no envio. Tente novamente.' });
    }
    return res.status(200).json({ ok: true, delivered: true });
  } catch (err) {
    console.error('[MODUS LEAD — erro inesperado]', err, lead);
    return res.status(500).json({ ok: false, error: 'Erro interno.' });
  }
}

/* ───────────────────────── helpers ───────────────────────── */

function clean(v) { return (typeof v === 'string' ? v.trim() : '').slice(0, 2000); }
function isEmail(v) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v); }
function safeParse(s) { try { return JSON.parse(s); } catch { return {}; } }
function esc(s) { return String(s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c])); }

function renderText(l) {
  return [
    `NOVA APLICAÇÃO — ${BRAND} (triagem)`,
    '',
    `Nome:         ${l.nome}`,
    `E-mail:       ${l.email}`,
    `Clínica:      ${l.clinica}`,
    `Área:         ${l.area}`,
    `Momento:      ${l.momento}`,
    `Gargalo:      ${l.gargalo}`,
    '',
    'Mensagem:',
    l.mensagem,
    '',
    `Recebido em:  ${l.recebidoEm}`,
    `Origem:       ${l.origem}`,
  ].join('\n');
}

function renderEmail(l) {
  const row = (k, v) =>
    `<tr>
       <td style="padding:10px 28px;color:#9D978D;font:600 11px/1.4 monospace;text-transform:uppercase;letter-spacing:.12em;white-space:nowrap;vertical-align:top;border-bottom:1px solid #E6E0D6">${esc(k)}</td>
       <td style="padding:10px 28px;color:#0C0C0C;font:400 15px/1.5 -apple-system,Segoe UI,Arial,sans-serif;border-bottom:1px solid #E6E0D6">${esc(v)}</td>
     </tr>`;

  return `<!doctype html><html><body style="margin:0;background:#0C0C0C">
  <div style="background:#0C0C0C;padding:32px 16px;font-family:-apple-system,Segoe UI,Arial,sans-serif">
    <div style="max-width:580px;margin:0 auto;background:#F4F1EC;border-radius:16px;overflow:hidden">
      <div style="background:#0C0C0C;padding:24px 28px;border-bottom:2px solid #C4922A">
        <span style="color:#F4F1EC;font-weight:600;letter-spacing:.14em;font-size:15px">${esc(BRAND)}</span>
        <div style="color:#C4922A;font:600 11px/1 monospace;letter-spacing:.2em;text-transform:uppercase;margin-top:10px">Nova aplicação · triagem de encaixe</div>
      </div>
      <table style="width:100%;border-collapse:collapse">
        ${row('Nome', l.nome)}
        ${row('E-mail', l.email)}
        ${row('Clínica', l.clinica)}
        ${row('Área', l.area)}
        ${row('Momento', l.momento)}
        ${row('Gargalo', l.gargalo)}
      </table>
      <div style="padding:18px 28px;border-bottom:1px solid #E6E0D6">
        <div style="color:#9D978D;font:600 11px/1.4 monospace;text-transform:uppercase;letter-spacing:.12em">Mensagem</div>
        <div style="color:#0C0C0C;font:400 15px/1.6 -apple-system,Segoe UI,Arial,sans-serif;margin-top:6px;white-space:pre-wrap">${esc(l.mensagem)}</div>
      </div>
      <div style="padding:16px 28px">
        <div style="color:#9D978D;font:400 12px/1.6 monospace">Recebido em ${esc(l.recebidoEm)}<br>Origem: ${esc(l.origem)}</div>
      </div>
    </div>
  </div></body></html>`;
}
