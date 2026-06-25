# MODUS | Strategy — Playbook de atendimento de leads

Operação de resposta aos leads que chegam pelo formulário de `#aplicar`.
A primeira resposta é a primeira amostra do produto. Velocidade e precisão
valem mais que volume. Tom: o mesmo do site — seco, preciso, ponto final.

> **SLA (fase de baixo volume):** auto-ack automático no envio + **resposta
> humana no mesmo dia útil**. O site promete 48h úteis; supere a própria
> promessa enquanto dá para responder pessoalmente cada um.

---

## 1. Rubrica de triagem — sinal, não feeling

A triagem usa os campos do formulário (já são o filtro). O sinal primário é o
**Momento** (existe operação rodando + capacidade de investir); o secundário é o
**Gargalo** (concreto e endereçável por automação/operação, ou vago/fora de
escopo). **Área** é desempate.

### Campos e valores possíveis

| Campo | Valores |
|-------|---------|
| **Área** | Clínica de alta performance · Consultório/especialidade premium · Estética/bem-estar · Saúde mental/performance · Outra área da saúde |
| **Momento** | Estruturando a operação · Em crescimento · Consolidada, buscando escala · Alta performance, otimizando |
| **Gargalo** | No-show (agenda com furos) · Marca não comunica valor · Recepção sobrecarregada · Não escala — tudo depende de mim · Tráfego com baixa conversão · Outro |

### As três faixas

| Faixa | Momento | Gargalo | Leitura | Ação | Janela |
|-------|---------|---------|---------|------|--------|
| **A — Encaixe** | Consolidada, buscando escala · Alta performance, otimizando | No-show · Não escala · Baixa conversão · Marca não comunica valor | Operação rodando + dor que vira número. Tem com o que escalar e com o que pagar. | Convite direto ao **Diagnóstico** | Mesmo dia útil |
| **B — Nutrir** | Em crescimento · (ou Momento alto + Gargalo "Outro"/contexto vago) | Qualquer (ou indefinido) | Tração real, ainda estruturando escala — ou encaixe provável que falta 1 dado. | **Diagnóstico com expectativa calibrada** ou 1 pergunta de qualificação | ≤ 1 dia útil |
| **C — Fora (por ora)** | Estruturando a operação | Qualquer | Ainda não há operação para escalar. Não é "não" — é "ainda não". | **Recusa elegante** (preserva a marca) | ≤ 1 dia útil |

**Regra de desempate por Área:** "Outra área da saúde" ou "Estética/bem-estar"
com Momento alto → mantém na faixa, mas confirme escopo no Diagnóstico.
A rubrica orienta; a decisão é humana.

### Cadência (espelha o funil do site)

| Estágio | Ação | Janela |
|---------|------|--------|
| Aplicação | Auto-ack (automático) + triagem em faixa | Imediato / mesmo dia |
| Diagnóstico | Sessão 30–45 min (marca + operação) | ≤ 3 dias úteis |
| Proposta | Escopo, prazo, entregáveis | 48h pós-diagnóstico |
| Execução | Onboarding | — |

### Métricas desde o lead #1

Quatro números, revisados toda semana:
`tempo da 1ª resposta` · `aplicação→diagnóstico` · `diagnóstico→proposta` · `proposta→fechamento`.

---

## 2. Templates

Variáveis: `{{nome}}`, `{{clinica}}`, `{{gargalo}}`, `{{area}}`, `{{link_agenda}}`,
`{{seu_nome}}`. Substitua antes de enviar. E-mail é o canal primário; a variante
curta serve para WhatsApp `(11) 97419-1375`.

> **Nunca**: exclamação, emoji em contexto institucional, "incrível",
> "revolucionário", "solução completa". Frase curta = domínio.

---

### Template 1 — 1ª resposta · Faixa A (Encaixe → Diagnóstico)

**Assunto:** `{{clinica}} — próximo passo: diagnóstico`

```
{{nome}},

Sua aplicação passou pela triagem. Pelo que você descreveu —
{{gargalo}} numa operação já em escala — há encaixe.

O próximo passo é um diagnóstico de 30 a 45 minutos. Olhamos marca e
operação juntas e saímos com a leitura do gargalo e a ordem de ataque.
Não é reunião de vendas; é a primeira entrega.

Escolha um horário: {{link_agenda}}

Antes da sessão, uma pergunta que adianta o trabalho: qual número hoje
mais dói — taxa de no-show, conversão de leads ou ticket médio?

— {{seu_nome}}
MODUS | Strategy
```

**WhatsApp (curto):**
```
{{nome}}, sua aplicação passou pela triagem — há encaixe. Próximo passo:
um diagnóstico de marca e operação (30–45 min). Horários: {{link_agenda}}
— {{seu_nome}}, MODUS | Strategy
```

---

### Template 2 — 1ª resposta · Faixa B (Nutrir → Diagnóstico calibrado)

**Assunto:** `{{clinica}} — sua aplicação`

```
{{nome}},

Recebemos sua aplicação e ela tem fundamento. Você está construindo a
operação no momento certo, e {{gargalo}} é um gargalo que resolvemos.

Antes de marcar o diagnóstico, preciso entender uma coisa para não te
fazer perder tempo: hoje você já tem volume de agenda e equipe rodando,
ou a operação ainda está sendo montada?

Com essa resposta eu te digo se o diagnóstico agora gera retorno ou se
o melhor é uma conversa mais curta primeiro. Trabalhamos com um número
limitado de projetos por trimestre — quero te colocar no ponto certo.

— {{seu_nome}}
MODUS | Strategy
```

**WhatsApp (curto):**
```
{{nome}}, sua aplicação tem fundamento. Uma pergunta antes do diagnóstico:
você já tem agenda e equipe rodando, ou a operação ainda está sendo
montada? Com isso te digo o melhor próximo passo. — {{seu_nome}}, MODUS
```

---

### Template 3 — Recusa elegante · Faixa C (Fora por ora)

**Assunto:** `{{clinica}} — sua aplicação`

```
{{nome}},

Obrigado pela aplicação e pela transparência sobre onde a {{clinica}}
está.

Seremos diretos, porque é assim que trabalhamos: nosso método entrega
retorno quando já existe uma operação rodando para escalar e otimizar.
No momento de estruturação, o investimento que pedimos não se pagaria
na velocidade que você merece — e não vendemos o que não vai render.

Não é um não definitivo. É calibragem de timing. Quando a operação
estiver de pé e o gargalo for de escala — não de montagem — a porta
está aberta. Guarde este contato.

Sucesso na construção. Ela é a parte que ninguém pode pular.

— {{seu_nome}}
MODUS | Strategy
```

---

### Template 4 — Proposta (pós-diagnóstico)

**Assunto:** `Proposta — {{clinica}} × MODUS`

```
{{nome}},

Como combinado no diagnóstico, segue a proposta. Escopo fechado, prazo e
entregáveis. Sem ambiguidade.

CONTEXTO
{{1–2 linhas: o estado atual e o gargalo principal validado no diagnóstico}}

OBJETIVO
{{o número-alvo: ex. reduzir no-show de X% para Y% em N semanas}}

ESCOPO
1. {{frente 1 — ex. automação de confirmação e reagendamento}}
2. {{frente 2 — ex. fluxo de captação e qualificação}}
3. {{frente 3 — ex. painel de operação / métricas}}

ENTREGÁVEIS
- {{artefato concreto 1}}
- {{artefato concreto 2}}
- Treinamento da equipe + acompanhamento de {{N}} semanas

PRAZO
{{N}} semanas. Marco 1: {{...}}. Entrega: {{...}}.

INVESTIMENTO
{{valor}} — {{condição: ex. entrada + N parcelas / setup + recorrência}}

PRÓXIMO PASSO
Aceite por este e-mail e enviamos o onboarding em 24h. A vaga no
trimestre fica reservada por 5 dias úteis.

— {{seu_nome}}
MODUS | Strategy
Automação de valor.
```

---

## 3. Tracker de leads (próximo — #3)

Fonte única de verdade. Sem isso, lead esfria no e-mail. Esquema mínimo por lead:

`data` · `nome` · `clinica` · `area` · `momento` · `gargalo` · `faixa (A/B/C)`
· `status (aplicado / diagnóstico agendado / proposta / fechado / perdido)`
· `1ª resposta em` · `próxima ação` · `data próxima ação`

Opções: Sheet/Notion manual agora, ou log automático no `api/apply.js`
(persistir cada aplicação já triada). A definir.
