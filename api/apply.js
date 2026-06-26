// MODUS | Strategy — Captura e triagem de leads de alto ticket
// Vercel Serverless Function (Node 18+). Sem dependências: usa fetch nativo.
//
// Recebe a aplicação do formulário (POST JSON) e dispara DOIS e-mails via Resend:
//   1. Notificação interna  → LEAD_NOTIFY_EMAIL (gatilho de sucesso; falha = 502)
//   2. Auto-ack ao aplicante → confirma recebimento e calibra a expectativa
//      (falha do ack não derruba a captura — o lead segue registrado, 200)
//
// Variáveis de ambiente (configurar na Vercel → Settings → Environment Variables):
//   RESEND_API_KEY    — chave da API do Resend (https://resend.com)
//   LEAD_NOTIFY_EMAIL — para onde os leads vão (padrão abaixo)
//   LEAD_FROM_EMAIL   — remetente. ATENÇÃO: o auto-ack vai para o e-mail do lead,
//                       então o domínio do remetente PRECISA estar verificado no
//                       Resend (o sandbox onboarding@resend.dev só entrega para a
//                       conta dona da chave — acks a leads reais serão recusados).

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

  // Sem chave configurada: registra no log e devolve ok (UX funciona em preview/dev).
  const key = process.env.RESEND_API_KEY;
  if (!key) {
    console.log('[MODUS LEAD — RESEND_API_KEY ausente, não enviado]', lead);
    return res.status(200).json({ ok: true, delivered: false });
  }

  // 1. Notificação interna — responder ao lead com 1 clique (reply_to = lead).
  const notify = sendEmail(key, {
    from: FROM,
    to: [NOTIFY_TO],
    reply_to: email,
    subject: `[MODUS · Lead] ${lead.clinica} — ${lead.momento}`,
    html: renderNotifyEmail(lead),
    text: renderNotifyText(lead),
  });

  // 2. Auto-ack ao aplicante — respostas dele caem na caixa interna (reply_to = NOTIFY_TO).
  const ack = sendEmail(key, {
    from: FROM,
    to: [email],
    reply_to: NOTIFY_TO,
    subject: `Recebemos sua aplicação — ${BRAND}`,
    html: renderAckEmail(lead),
    text: renderAckText(lead),
  });

  const [notifyRes, ackRes] = await Promise.allSettled([notify, ack]);
  const notifyOk = notifyRes.status === 'fulfilled' && notifyRes.value.ok;
  const ackOk    = ackRes.status   === 'fulfilled' && ackRes.value.ok;

  // A notificação interna é crítica: sem ela, a operação não sabe que o lead chegou.
  if (!notifyOk) {
    const detail = notifyRes.status === 'fulfilled' ? notifyRes.value.detail : String(notifyRes.reason);
    console.error('[MODUS LEAD — falha na notificação interna]', detail, lead);
    return res.status(502).json({ ok: false, error: 'Falha no envio. Tente novamente.' });
  }

  // Ack é desejável, não bloqueante: lead já está registrado. Logamos para auditoria.
  if (!ackOk) {
    const detail = ackRes.status === 'fulfilled' ? ackRes.value.detail : String(ackRes.reason);
    console.error('[MODUS LEAD — auto-ack não entregue (lead registrado)]', detail, email);
  }

  return res.status(200).json({ ok: true, delivered: true, ack: ackOk });
}

/* ───────────────────────── envio ───────────────────────── */

// Dispara um e-mail pelo Resend. Nunca lança: devolve { ok, detail } para o
// chamador decidir o que é crítico (notificação) e o que degrada (ack).
async function sendEmail(key, payload) {
  try {
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${key}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });
    if (!r.ok) return { ok: false, detail: `${r.status} ${await r.text()}` };
    return { ok: true };
  } catch (err) {
    return { ok: false, detail: String((err && err.message) || err) };
  }
}

/* ───────────────────────── helpers ───────────────────────── */

function clean(v) { return (typeof v === 'string' ? v.trim() : '').slice(0, 2000); }
function isEmail(v) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v); }
function safeParse(s) { try { return JSON.parse(s); } catch { return {}; } }
function esc(s) { return String(s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c])); }

/* ─────────────────── e-mail 1 · notificação interna ─────────────────── */

function renderNotifyText(l) {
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

function renderNotifyEmail(l) {
  const row = (k, v) =>
    `<tr>
       <td style="padding:10px 28px;color:#9D978D;font:600 11px/1.4 monospace;text-transform:uppercase;letter-spacing:.12em;white-space:nowrap;vertical-align:top;border-bottom:1px solid #E6E0D6">${esc(k)}</td>
       <td style="padding:10px 28px;color:#0C0C0C;font:400 15px/1.5 -apple-system,Segoe UI,Arial,sans-serif;border-bottom:1px solid #E6E0D6">${esc(v)}</td>
     </tr>`;

  return `<!doctype html><html><head><meta charset="utf-8"></head><body style="margin:0;background:#0C0C0C">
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

/* ─────────────────── e-mail 2 · auto-ack ao aplicante ─────────────────── */

function renderAckText(l) {
  return [
    `Recebemos sua aplicação — ${BRAND}`,
    '',
    `${l.nome}, sua aplicação está em triagem.`,
    '',
    'Avaliamos cada aplicação individualmente — não por ordem de chegada.',
    'Você terá uma resposta em até 48 horas úteis.',
    '',
    'Se o encaixe existir, o caminho é este:',
    '  02 · Diagnóstico — sessão de marca e operação, por agendamento.',
    '  03 · Proposta — escopo fechado, prazo e entregáveis.',
    '  04 · Execução — design, build e automação.',
    '',
    'Sua aplicação:',
    `  Clínica:  ${l.clinica}`,
    `  Área:     ${l.area}`,
    `  Momento:  ${l.momento}`,
    `  Gargalo:  ${l.gargalo}`,
    '',
    `— ${BRAND}`,
    'Automação de valor.',
  ].join('\n');
}

function renderAckEmail(l) {
  const step = (num, title, text) =>
    `<tr>
       <td style="padding:9px 0;color:#C4922A;font:600 12px/1.5 monospace;letter-spacing:.08em;white-space:nowrap;vertical-align:top">${esc(num)}</td>
       <td style="padding:9px 0 9px 16px">
         <div style="color:#0C0C0C;font:500 15px/1.4 -apple-system,Segoe UI,Arial,sans-serif">${esc(title)}</div>
         <div style="color:#5C574F;font:400 13px/1.5 -apple-system,Segoe UI,Arial,sans-serif;margin-top:2px">${esc(text)}</div>
       </td>
     </tr>`;

  const recap = (k, v) =>
    `<tr>
       <td style="padding:6px 0;color:#9D978D;font:600 11px/1.4 monospace;text-transform:uppercase;letter-spacing:.12em;white-space:nowrap;vertical-align:top">${esc(k)}</td>
       <td style="padding:6px 0 6px 16px;color:#0C0C0C;font:400 14px/1.5 -apple-system,Segoe UI,Arial,sans-serif">${esc(v)}</td>
     </tr>`;

  return `<!doctype html><html><head><meta charset="utf-8"></head><body style="margin:0;background:#0C0C0C">
  <div style="background:#0C0C0C;padding:32px 16px;font-family:-apple-system,Segoe UI,Arial,sans-serif">
    <div style="max-width:580px;margin:0 auto;background:#F4F1EC;border-radius:16px;overflow:hidden">
      <div style="background:#0C0C0C;padding:24px 28px;border-bottom:2px solid #C4922A">
        <span style="color:#F4F1EC;font-weight:600;letter-spacing:.14em;font-size:15px">${esc(BRAND)}</span>
        <div style="color:#C4922A;font:600 11px/1 monospace;letter-spacing:.2em;text-transform:uppercase;margin-top:10px">Aplicação recebida · em triagem</div>
      </div>

      <div style="padding:28px 28px 8px">
        <h1 style="margin:0;color:#0C0C0C;font:300 24px/1.3 'Helvetica Neue',Helvetica,Arial,sans-serif">Recebemos sua aplicação.</h1>
        <p style="margin:14px 0 0;color:#3A352E;font:400 15px/1.65 -apple-system,Segoe UI,Arial,sans-serif">
          ${esc(l.nome)}, sua aplicação está em triagem. Avaliamos cada uma individualmente — não por ordem de chegada.
          Você terá uma resposta <strong style="color:#0C0C0C;font-weight:600">em até 48 horas úteis</strong>.
        </p>
      </div>

      <div style="padding:8px 28px 4px">
        <div style="color:#9D978D;font:600 11px/1.4 monospace;text-transform:uppercase;letter-spacing:.12em;padding-top:14px;border-top:1px solid #E6E0D6">Se o encaixe existir</div>
        <table style="width:100%;border-collapse:collapse;margin-top:6px">
          ${step('02', 'Diagnóstico', 'Sessão de marca e operação, por agendamento.')}
          ${step('03', 'Proposta', 'Escopo fechado, prazo e entregáveis. Sem ambiguidade.')}
          ${step('04', 'Execução', 'Design, build e automação. Entrega e acompanhamento.')}
        </table>
      </div>

      <div style="padding:8px 28px 4px">
        <div style="color:#9D978D;font:600 11px/1.4 monospace;text-transform:uppercase;letter-spacing:.12em;padding-top:14px;border-top:1px solid #E6E0D6">Sua aplicação</div>
        <table style="width:100%;border-collapse:collapse;margin-top:4px">
          ${recap('Clínica', l.clinica)}
          ${recap('Área', l.area)}
          ${recap('Momento', l.momento)}
          ${recap('Gargalo', l.gargalo)}
        </table>
      </div>

      <div style="padding:20px 28px 24px;margin-top:8px;border-top:1px solid #E6E0D6">
        <div style="color:#0C0C0C;font-weight:600;letter-spacing:.06em;font-size:13px">${esc(BRAND)}</div>
        <div style="color:#C4922A;font:600 11px/1.4 monospace;letter-spacing:.16em;text-transform:uppercase;margin-top:4px">Automação de valor</div>
      </div>
    </div>
  </div></body></html>`;
}
