/* Checkout, webhook de pagamento e onboarding. Roda no Worker da Cloudflare, com PostgreSQL (Hyperdrive) e arquivos no R2.

   GET  /api/assinar/planos          -> { ativo, teste, planos } : valores que estão no banco
   POST /api/assinar                 -> cria a assinatura no Asaas; devolve o Pix ou o link da página de cartão
   GET  /api/assinar/situacao        -> { situacao } do pedido deste navegador (cookie); se pago, abre o onboarding
   POST /api/webhooks/payments       -> avisos do Asaas
   POST /api/onboarding/entrar       -> troca o token do link, que vale uma vez, por um acesso novo em cookie
   POST /api/onboarding/sair         -> encerra o acesso ao briefing em todos os navegadores
   GET  /api/onboarding              -> pedido e rascunho
   PUT  /api/onboarding/rascunho     -> guarda o rascunho
   POST /api/onboarding/arquivos     -> recebe um logo ou uma foto (?tipo=logo|foto, corpo = o arquivo)
   GET  /api/onboarding/arquivos/X   -> mostra o arquivo para quem o enviou
   POST /api/onboarding              -> envia o briefing; project_status vira in_production

   Quem é a pessoa vem sempre do token no cookie, nunca de um id enviado pelo navegador.
   Os registros (console) levam só códigos: nada de nome, e-mail, CPF/CNPJ, token ou corpo recebido. */
import pg from 'pg';
import { MODELOS, PLANOS, PRIVACIDADE } from '../lib/catalogo.js';
import { tipoDocumento } from '../lib/validacao.js';
import * as gateway from './asaas.js';
import { dentroDoLimite, lerAte, lerBytesAte } from './comum.js';
import { BRIEFING, errosDe, PEDIDO, RASCUNHO } from './esquemas.js';

const HORA = 3600 * 1000;
const VALIDADE_CHECKOUT = 48 * HORA;
const VALIDADE_ONBOARDING = 30 * 24 * HORA; // do link e de cada acesso
const MAX_ACESSOS = 5; // navegadores ao mesmo tempo no mesmo briefing; o mais antigo sai. Parado por 7 dias também sai (buscarBriefing)
const MAX_POR_DOCUMENTO = 5; // pedidos em 24 horas; o limitador da Cloudflare é aproximado, este é exato
const MAX_POR_DIA = 50; // pedidos abertos, sem pagamento, em 24 horas, somando todo mundo: acima disso a venda segue pelo WhatsApp
const MAX_CRIADOS_POR_DIA = 200; // o mesmo, contando os cancelados: criar e cancelar em sequência não gera pedidos sem fim no Asaas
const POR_VEZ = 10; // quantos registros cada etapa da limpeza trata por hora (o plano grátis da Cloudflare limita as chamadas)
const MAX_ARQUIVO = 5 * 1024 * 1024;
const MAX_ARQUIVOS = 25; // por briefing, contando os que a pessoa trocou
const COOKIE_PEDIDO = '__Host-pedido';
const COOKIE_BRIEFING = '__Host-briefing';
const CICLO = { mensal: 'monthly', anual: 'yearly' };

// ---------- respostas (os cabeçalhos gerais entram em proteger(), no index.js) ----------
const json = (dados, status = 200, cookies = []) => {
  const h = new Headers({ 'Content-Type': 'application/json; charset=utf-8', 'Referrer-Policy': 'no-referrer' });
  cookies.forEach((c) => h.append('Set-Cookie', c));
  return new Response(JSON.stringify(dados), { status, headers: h });
};
const erro = (status, codigo, extra) => json({ erro: codigo, ...extra }, status);

const cookie = (nome, valor, ms) => `${nome}=${valor}; Path=/; Max-Age=${Math.floor(ms / 1000)}; HttpOnly; Secure; SameSite=Lax`;
const lerCookie = (request, nome) => {
  const achado = (request.headers.get('Cookie') || '').split(/;\s*/).find((c) => c.startsWith(nome + '='));
  const valor = achado?.slice(nome.length + 1) || '';
  return /^[A-Za-z0-9_-]{43}$/.test(valor) ? valor : null;
};

// objeto, ou uma resposta de erro pronta
async function lerJson(request, max) {
  const texto = await lerAte(request, max);
  if (texto === null) return erro(413, 'grande_demais');
  // o PostgreSQL não guarda o caractere nulo nem meio emoji: saem aqui, para todas as rotas
  try { return JSON.parse(texto, (_, v) => (typeof v === 'string' ? v.replaceAll('\0', '').toWellFormed() : v)); } catch { return erro(400, 'formato'); }
}

// ---------- tokens ----------
const b64 = (bytes) => btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const sortear = () => b64(crypto.getRandomValues(new Uint8Array(32)));
const resumo = async (t) => b64(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)));
/* Token do link do onboarding: 256 bits, impossível de adivinhar sem o segredo. O banco guarda o sorteio e o hash, nunca o token;
   como ele pode ser refeito com o segredo, "npm run banco:briefings" consegue mostrar o link depois. Vale uma vez.
   O acesso de cada navegador é outro código, sorteado na hora. Trocar o ONBOARDING_SECRET derruba links e acessos. */
export const tokenOnboarding = (segredo, briefingId, sorteio) => hmac(segredo, `onboarding:${briefingId}:${sorteio}`);
async function hmac(segredo, texto) {
  const chave = await crypto.subtle.importKey('raw', new TextEncoder().encode(segredo), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return b64(await crypto.subtle.sign('HMAC', chave, new TextEncoder().encode(texto)));
}

// ---------- banco ----------
async function comBanco(env, fazer) {
  const bd = new pg.Client({ connectionString: env.HYPERDRIVE.connectionString });
  await bd.connect(); // uma conexão por pedido: quem reaproveita é o Hyperdrive
  try { return await fazer(bd); } finally { await bd.end().catch(() => {}); }
}
async function transacao(bd, fazer) {
  await bd.query('BEGIN');
  try {
    const r = await fazer();
    await bd.query('COMMIT');
    return r;
  } catch (e) {
    await bd.query('ROLLBACK').catch(() => {});
    throw e;
  }
}
const uma = async (bd, sql, valores) => (await bd.query(sql, valores)).rows[0];

// ---------- o checkout só existe com tudo ligado ----------
const configurado = (env) => Boolean(env.HYPERDRIVE && env.ARQUIVOS && env.LIMITE_CHECKOUT && env.LIMITE_ESCRITA && env.LIMITE_LEITURA && env.ASAAS_API_KEY && env.ASAAS_WEBHOOK_TOKEN?.length >= 32
    && env.ONBOARDING_SECRET?.length >= 32 && ['producao', 'sandbox'].includes(env.ASAAS_AMBIENTE));
function ligado(request, env) {
  // Cobrança de verdade só no greghi.dev, e nunca cobrança de teste nele: ninguém paga achando que valeu.
  return configurado(env) && (env.ASAAS_AMBIENTE === 'producao') === (new URL(request.url).hostname === 'greghi.dev');
}
// Dado pessoal de gente de verdade só com o aviso de privacidade publicado (lib/config.js). Quem já pagou continua com o briefing.
const vendendo = (request, env) => ligado(request, env) && Boolean(PRIVACIDADE || env.ASAAS_AMBIENTE === 'sandbox');
// Sem limitador, ou com ele em erro, recusa.
const passouDoLimite = async (env, request, rota) => !(await dentroDoLimite(env.LIMITE_CHECKOUT, request, rota, { falhaPassa: false }));
async function passouDoLimiteDe(limitador, chave) {
  try { return !(await limitador.limit({ key: chave })).success; } catch { return true; }
}

// ---------- checkout ----------
async function planos(request, env) {
  if (!vendendo(request, env)) return json({ ativo: false });
  const linhas = await comBanco(env, async (bd) => (await bd.query('SELECT slug, monthly_price_cents AS mensal, yearly_price_cents AS anual FROM plans WHERE active')).rows);
  const comPreco = linhas.filter((l) => l.mensal || l.anual);
  return json({ ativo: comPreco.length > 0, teste: env.ASAAS_AMBIENTE === 'sandbox', planos: Object.fromEntries(comPreco.map((l) => [l.slug, { mensal: l.mensal, anual: l.anual }])) });
}

async function assinar(request, env) {
  if (!vendendo(request, env)) return erro(503, 'desligado');
  if (await passouDoLimite(env, request, 'assinar')) return erro(429, 'muitas_tentativas');
  const corpo = await lerJson(request, 4000);
  if (corpo instanceof Response) return corpo;
  const lido = PEDIDO.safeParse(corpo);
  if (!lido.success) return erro(422, 'campos', { campos: errosDe(lido) });
  const p = lido.data;
  const documento = await hmac(env.ONBOARDING_SECRET, `documento:${p.documento}`);
  if (await passouDoLimiteDe(env.LIMITE_CHECKOUT, documento)) return erro(429, 'muitas_tentativas');

  const plano = PLANOS.find((x) => x.id === p.plano && x.compra);
  const modelo = p.modelo && MODELOS.find((m) => m.id === p.modelo);
  // o modelo não pode pedir um plano maior do que o escolhido
  if (!plano || (p.modelo && !modelo) || (modelo && PLANOS.findIndex((x) => x.id === modelo.plano) > PLANOS.indexOf(plano))) return erro(422, 'plano');

  const token = sortear();
  return comBanco(env, async (bd) => {
    const preso = await resolverAnterior(bd, env, lerCookie(request, COOKIE_PEDIDO));
    if (preso) return preso;
    let pedido;
    try {
      pedido = await transacao(bd, async () => {
        await bd.query("SELECT pg_advisory_xact_lock(hashtextextended('assinar', 0))"); // um de cada vez, para as contagens serem exatas
        const abertos = await uma(bd, `SELECT count(*) FILTER (WHERE status IN ('pending', 'past_due'))::int AS n, count(*)::int AS criados
          FROM subscriptions WHERE activated_at IS NULL AND created_at > now() - interval '24 hours'`);
        if (abertos.n >= MAX_POR_DIA || abertos.criados >= MAX_CRIADOS_POR_DIA) { console.error('assinar: teto diário atingido'); return erro(429, 'lotado'); }
        const feitos = await uma(bd, "SELECT count(*)::int AS n FROM customers WHERE tax_id_hmac = $1 AND created_at > now() - interval '24 hours'", [documento]);
        if (feitos.n >= MAX_POR_DOCUMENTO) return erro(429, 'muitas_tentativas');
        const preco = await uma(bd, 'SELECT id, CASE $2 WHEN \'monthly\' THEN monthly_price_cents ELSE yearly_price_cents END AS centavos FROM plans WHERE slug = $1 AND active', [p.plano, CICLO[p.periodo]]);
        if (!preco?.centavos) return null;
        const cliente = await uma(bd,
          `INSERT INTO customers (name, company_name, email, whatsapp, tax_id_type, tax_id_last4, tax_id_hmac, gateway) VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING id`,
          [p.nome, p.empresa, p.email, p.whatsapp, tipoDocumento(p.documento), p.documento.slice(-4), documento, gateway.nome]);
        const assinatura = await uma(bd,
          `INSERT INTO subscriptions (customer_id, plan_id, billing_cycle, payment_method, amount_cents, template_slug, gateway, idempotency_key, checkout_token_hash, checkout_expires_at)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10) RETURNING id`,
          [cliente.id, preco.id, CICLO[p.periodo], p.pagamento === 'pix' ? 'pix' : 'credit_card', preco.centavos, p.modelo, gateway.nome, p.chave, await resumo(token), new Date(Date.now() + VALIDADE_CHECKOUT)]);
        return { id: assinatura.id, clienteId: cliente.id, centavos: preco.centavos };
      });
    } catch (e) {
      if (e.code === '23505') return erro(409, 'repetido'); // mesma chave: clique duplo
      throw e;
    }
    if (!pedido) return erro(409, 'sem_preco');
    if (pedido instanceof Response) return pedido;

    const noGateway = {
      id: pedido.id, valorCentavos: pedido.centavos, periodo: CICLO[p.periodo], forma: p.pagamento === 'pix' ? 'pix' : 'credit_card',
      descricao: `Site por assinatura: plano ${plano.nome} (${p.periodo})`, voltarPara: `${new URL(request.url).origin}/assinar/?retorno=1`,
      cliente: { id: pedido.clienteId, nome: p.nome, empresa: p.empresa, email: p.email, whatsapp: p.whatsapp, documento: p.documento },
    };
    // Cada id é gravado assim que existe: se algo falhar no meio, a limpeza sabe o que encerrar no Asaas.
    const s = { id: pedido.id, g: null };
    try {
      const clienteId = await gateway.criarCliente(env, noGateway);
      await bd.query('UPDATE customers SET gateway_customer_id = $2, updated_at = now() WHERE id = $1', [pedido.clienteId, clienteId]);
      s.g = await gateway.criarAssinatura(env, noGateway, clienteId);
      await bd.query('UPDATE subscriptions SET gateway_subscription_id = $2, updated_at = now() WHERE id = $1', [s.id, s.g]);
      const cobranca = await gateway.primeiraCobranca(env, s.g, noGateway.forma);
      // o aviso de pagamento pode ter chegado antes desta linha: não sobrescreve
      await bd.query(
        `INSERT INTO payments (subscription_id, gateway, gateway_payment_id, amount_cents, due_date) VALUES ($1, $2, $3, $4, $5)
         ON CONFLICT (gateway, gateway_payment_id) DO NOTHING`, [s.id, gateway.nome, cobranca.id, pedido.centavos, cobranca.vencimento]);
      return json({ valor: pedido.centavos, pix: cobranca.pix, link: cobranca.link }, 201, [cookie(COOKIE_PEDIDO, token, VALIDADE_CHECKOUT)]);
    } catch (e) {
      console.error('assinar: gateway', e.status || e.code || e.name);
      // se nem isto funcionar, o pedido continua pendente e a limpeza de hora em hora tenta de novo
      await encerrarSemPagamento(bd, env, s).catch((x) => console.error('assinar: pedido não foi encerrado', x.status || x.code || x.name));
      return erro(502, e.status === 400 ? 'recusado' : 'gateway');
    }
  });
}

/* Quem volta e muda o plano ou a forma de pagamento deixa um pedido para trás. Se ele já foi pago (o aviso pode estar a caminho),
   não nasce outro: a página abre o briefing. Se não foi, para de cobrar antes de existir o novo. */
async function resolverAnterior(bd, env, token) {
  const s = token && await uma(bd,
    `SELECT s.id, s.status, s.activated_at, s.gateway_subscription_id AS g, b.submitted_at FROM subscriptions s LEFT JOIN onboarding_briefings b ON b.subscription_id = s.id
      WHERE s.checkout_token_hash = $1 AND s.checkout_expires_at > now()`, [await resumo(token)]);
  if (!s || s.status === 'canceled' || s.submitted_at) return null;
  if (s.activated_at) return erro(409, 'ja_pago');
  try {
    const r = await encerrarSemPagamento(bd, env, s);
    return r === 'encerrado' ? null : erro(409, r === 'pago' ? 'ja_pago' : 'em_analise');
  } catch (e) {
    console.error('assinar: pedido anterior não foi encerrado', e.status || e.code || e.name);
    return erro(502, 'gateway');
  }
}

/* Encerra no Asaas e aqui um pedido que nunca foi pago, consultando as cobranças antes.
   Devolve "encerrado", "pago" (e então o pagamento é aplicado) ou "em_analise" (nada muda). */
async function encerrarSemPagamento(bd, env, s) {
  const ids = s.g ? [s.g] : await gateway.buscarPorReferencia(env, s.id);
  const cobrancas = (await Promise.all(ids.map((id) => gateway.cobrancasDe(env, id)))).flat();
  const pagas = cobrancas.filter((c) => c.situacao === 'paid');
  if (pagas.length) {
    for (const c of pagas) await transacao(bd, () => aplicarPagamento(bd, env, c, false));
    if ((await uma(bd, 'SELECT activated_at FROM subscriptions WHERE id = $1', [s.id])).activated_at) return 'pago';
    return 'em_analise'; // pago a menos, por exemplo: quem decide é a Ana
  }
  if (cobrancas.some((c) => !c.emAberto && c.situacao !== 'canceled')) return 'em_analise';
  for (const id of ids) await gateway.encerrarAssinatura(env, id);
  await bd.query("UPDATE subscriptions SET status = 'canceled', canceled_at = now(), updated_at = now() WHERE id = $1 AND activated_at IS NULL AND status <> 'canceled'", [s.id]);
  return 'encerrado';
}

/* De hora em hora (triggers.crons no wrangler.jsonc). Cada registro que falha vai para o fim da fila e não trava os outros. */
export async function limpeza(env) {
  if (!configurado(env)) return;
  await comBanco(env, async (bd) => {
    const etapa = async (nome, tabela, sql, fazer) => {
      for (const l of (await bd.query(sql, [POR_VEZ])).rows) {
        try { await fazer(l); } catch (e) {
          console.error('limpeza', nome, e.status || e.code || e.name);
          await bd.query(`UPDATE ${tabela} SET updated_at = now() WHERE id = $1`, [l.id]);
        }
      }
    };
    // 1. pedido sem pagamento depois de 48 horas para de cobrar
    await etapa('encerrar', 'subscriptions',
      `SELECT id, gateway_subscription_id AS g FROM subscriptions
        WHERE activated_at IS NULL AND status IN ('pending', 'past_due') AND created_at < now() - interval '48 hours' ORDER BY updated_at LIMIT $1`,
      async (s) => { if (await encerrarSemPagamento(bd, env, s) === 'em_analise') await bd.query('UPDATE subscriptions SET updated_at = now() WHERE id = $1', [s.id]); });
    // 2. quem pagou passa a receber os avisos de cobrança do Asaas (no Pix, é por eles que a pessoa paga o mês seguinte)
    await etapa('avisos', 'customers',
      `SELECT c.id, c.gateway_customer_id AS g FROM customers c JOIN subscriptions s ON s.customer_id = c.id
        WHERE NOT c.notifications_enabled AND c.gateway_customer_id IS NOT NULL AND s.status IN ('active', 'past_due') AND s.activated_at IS NOT NULL ORDER BY c.updated_at LIMIT $1`,
      async (c) => { await gateway.ligarAvisos(env, c.g); await bd.query('UPDATE customers SET notifications_enabled = true, updated_at = now() WHERE id = $1', [c.id]); });
    // 3. quem nunca pagou tem os dados apagados, aqui e no Asaas, 30 dias depois do cancelamento
    await etapa('apagar', 'customers',
      `SELECT c.id, c.gateway_customer_id AS g FROM customers c JOIN subscriptions s ON s.customer_id = c.id
        WHERE s.status = 'canceled' AND s.activated_at IS NULL AND s.canceled_at < now() - interval '30 days'
          AND NOT EXISTS (SELECT 1 FROM payments p WHERE p.subscription_id = s.id AND p.paid_at IS NOT NULL) ORDER BY c.updated_at LIMIT $1`,
      async (c) => {
        if (c.g) await gateway.apagarCliente(env, c.g);
        await transacao(bd, async () => {
          await bd.query('DELETE FROM payments WHERE subscription_id IN (SELECT id FROM subscriptions WHERE customer_id = $1)', [c.id]);
          await bd.query('DELETE FROM subscriptions WHERE customer_id = $1', [c.id]);
          await bd.query('DELETE FROM customers WHERE id = $1', [c.id]);
        });
      });
    // 4. acessos ao briefing que já venceram
    await bd.query("DELETE FROM briefing_sessions WHERE expires_at < now() OR last_seen_at < now() - interval '7 days'");
  });
}

async function situacao(request, env) {
  if (!ligado(request, env)) return erro(503, 'desligado');
  const token = lerCookie(request, COOKIE_PEDIDO);
  if (!token) return erro(401, 'sem_pedido');
  const acesso = lerCookie(request, COOKIE_BRIEFING);
  return comBanco(env, async (bd) => {
    const s = await uma(bd,
      `SELECT s.status, s.amount_cents, s.billing_cycle, pl.slug, b.id AS briefing
         FROM subscriptions s JOIN plans pl ON pl.id = s.plan_id LEFT JOIN onboarding_briefings b ON b.subscription_id = s.id
        WHERE s.checkout_token_hash = $1 AND s.checkout_expires_at > now()`, [await resumo(token)]);
    if (!s) return erro(401, 'sem_pedido');
    if (s.status !== 'active' || !s.briefing) return json({ situacao: { past_due: 'recusado', canceled: 'cancelado' }[s.status] || 'pendente' });
    const jaEntrou = (await buscarBriefing(bd, env, acesso))?.id === s.briefing;
    return json({ situacao: 'pago', plano: s.slug, periodo: s.billing_cycle === 'yearly' ? 'anual' : 'mensal', valor: s.amount_cents }, 200,
      jaEntrou ? [] : [cookie(COOKIE_BRIEFING, await transacao(bd, () => abrirAcesso(bd, env, s.briefing)), VALIDADE_ONBOARDING)]);
  });
}

// ---------- webhook ----------
async function webhook(request, env) {
  if (!(await gateway.webhookAutentico(request, env))) return erro(401, 'nao_autorizado');
  // Não responde 200: o aviso se perderia. Com erro, o Asaas guarda e repete depois que a configuração for corrigida.
  if (!env.HYPERDRIVE || !env.ONBOARDING_SECRET || !env.ASAAS_API_KEY || !['producao', 'sandbox'].includes(env.ASAAS_AMBIENTE)) {
    console.error('webhook: falta configuração (HYPERDRIVE, ONBOARDING_SECRET, ASAAS_API_KEY ou ASAAS_AMBIENTE)');
    return erro(503, 'desligado');
  }
  const corpo = await lerJson(request, 64 * 1024);
  if (corpo instanceof Response) return corpo;
  const evento = gateway.lerEvento(corpo);
  // Resposta diferente de 200 faz o Asaas repetir e, depois de 15 falhas, parar a fila inteira: só vale para o que a repetição resolve.
  if (!evento) { console.error('webhook: aviso sem id ou sem nome'); return json({ ok: true }); }

  return comBanco(env, async (bd) => {
    const repetido = () => uma(bd, 'SELECT 1 FROM webhook_events WHERE gateway = $1 AND external_event_id = $2', [gateway.nome, evento.id]);
    if (evento.objeto && await repetido()) return json({ ok: true });
    // A verdade vem da API do gateway, não do corpo do aviso. Se ela não responder, dá erro e o Asaas tenta de novo.
    const pagamento = evento.objeto === 'pagamento' ? await gateway.consultarPagamento(env, evento.objetoId) : null;
    const consultada = evento.objeto === 'assinatura' ? await gateway.consultarAssinatura(env, evento.objetoId) : null;

    await transacao(bd, async () => {
      // Registrar o evento e aplicar o efeito é uma coisa só: se algo falhar, os dois voltam atrás.
      const novo = await uma(bd,
        `INSERT INTO webhook_events (gateway, external_event_id, event_type, gateway_object_id, result) VALUES ($1, $2, $3, $4, 'ignored')
         ON CONFLICT (gateway, external_event_id) DO NOTHING RETURNING id`, [gateway.nome, evento.id, evento.tipo, evento.objetoId]);
      if (!novo) return; // outro aviso igual já foi tratado
      let detalhe = pagamento ? await aplicarPagamento(bd, env, pagamento, evento.recusado)
        : consultada?.cancelada ? await cancelar(bd, consultada) : 'sem efeito';
      // Contestação do cartão não tira o acesso sozinha: a Ana decide. O banco:briefings mostra em destaque.
      if (evento.contestado) { console.error('webhook: contestação de cartão', evento.objetoId); detalhe ??= 'contestação: resolver no Asaas'; }
      await bd.query('UPDATE webhook_events SET result = $2, detail = $3 WHERE id = $1', [novo.id, detalhe === null ? 'processed' : 'ignored', detalhe]);
    });
    return json({ ok: true }); // o Asaas só aceita 200
  });
}

async function cancelar(bd, a) {
  const r = await bd.query(
    "UPDATE subscriptions SET status = 'canceled', canceled_at = coalesce(canceled_at, now()), updated_at = now() WHERE gateway = $1 AND (gateway_subscription_id = $2 OR (gateway_subscription_id IS NULL AND id::text = $3))",
    [gateway.nome, a.id, a.referencia]);
  return r.rowCount ? null : 'assinatura desconhecida';
}

// Devolve null se aplicou, ou o motivo de ter ignorado.
async function aplicarPagamento(bd, env, pg_, recusado) {
  if (!pg_.assinaturaId) return 'cobrança avulsa';
  const s = await uma(bd,
    `SELECT id, status, amount_cents, activated_at, canceled_at FROM subscriptions
      WHERE gateway = $1 AND (gateway_subscription_id = $2 OR (gateway_subscription_id IS NULL AND id::text = $3)) FOR UPDATE`,
    [gateway.nome, pg_.assinaturaId, pg_.referencia]);
  if (!s) return 'assinatura desconhecida';
  if (!(Number.isInteger(pg_.valorCentavos) && pg_.valorCentavos > 0 && pg_.valorCentavos < 2 ** 31)) return 'valor inválido';
  const pagoAgora = pg_.situacao === 'paid';
  // A primeira cobrança precisa cobrir o preço do plano. Nas seguintes, a Ana pode ter reajustado o valor no Asaas.
  if (pagoAgora && !s.activated_at && pg_.valorCentavos < s.amount_cents) return 'valor menor que o plano';

  // Avisos podem chegar fora de ordem: cobrança cancelada não volta, e paga só muda para cancelada (estorno).
  const cobranca = await uma(bd,
    `INSERT INTO payments (subscription_id, gateway, gateway_payment_id, amount_cents, due_date, status, paid_at)
     VALUES ($1, $2, $3, $4, $5, $6, CASE WHEN $6 = 'paid' THEN now() END)
     ON CONFLICT (gateway, gateway_payment_id) DO UPDATE SET
       status = CASE WHEN payments.status = 'canceled' OR (payments.status = 'paid' AND EXCLUDED.status <> 'canceled') THEN payments.status ELSE EXCLUDED.status END,
       paid_at = coalesce(payments.paid_at, EXCLUDED.paid_at), updated_at = now() RETURNING paid_at`,
    [s.id, gateway.nome, pg_.id, pg_.valorCentavos, pg_.vencimento, recusado && pg_.situacao === 'pending' ? 'past_due' : pg_.situacao]);

  if (s.status === 'canceled') { // o pagamento fica registrado, mas não reativa
    // Só o que foi pago depois do cancelamento: o cartão avisa de novo quando o dinheiro cai, e esse já valia.
    if (!pagoAgora || cobranca.paid_at <= s.canceled_at) return null;
    console.error('webhook: pagamento em assinatura cancelada', s.id, pg_.id);
    return 'pago após cancelamento: estornar ou ativar';
  }
  if (pg_.estornado) {
    await bd.query("UPDATE subscriptions SET status = 'canceled', canceled_at = now(), updated_at = now() WHERE id = $1", [s.id]);
    return null;
  }
  // A situação da assinatura é a soma das cobranças: uma vencida basta para past_due.
  const c = await uma(bd, "SELECT count(*) FILTER (WHERE status = 'past_due')::int AS vencidas, count(*) FILTER (WHERE status = 'paid')::int AS pagas FROM payments WHERE subscription_id = $1", [s.id]);
  const status = c.vencidas ? 'past_due' : c.pagas ? 'active' : 'pending';
  await bd.query("UPDATE subscriptions SET status = $2, activated_at = CASE WHEN $2 = 'active' THEN coalesce(activated_at, now()) ELSE activated_at END, updated_at = now() WHERE id = $1", [s.id, status]);
  if (status === 'active') {
    const id = crypto.randomUUID(), sorteio = sortear();
    await bd.query(
      `INSERT INTO onboarding_briefings (id, subscription_id, token_nonce, token_hash, token_expires_at) VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (subscription_id) DO NOTHING`,
      [id, s.id, sorteio, await resumo(await tokenOnboarding(env.ONBOARDING_SECRET, id, sorteio)), new Date(Date.now() + VALIDADE_ONBOARDING)]);
  }
  return null;
}

// ---------- onboarding ----------
const hashDoAcesso = (env, token) => hmac(env.ONBOARDING_SECRET, `acesso:${token}`);

async function buscarBriefing(bd, env, token) {
  if (!token) return null;
  const hash = await hashDoAcesso(env, token);
  const b = await uma(bd,
    `SELECT b.id, b.subscription_id, b.draft, b.data, b.submitted_at, s.billing_cycle, s.template_slug, pl.slug, c.company_name, c.whatsapp, a.last_seen_at < now() - interval '1 hour' AS renovar
       FROM briefing_sessions a JOIN onboarding_briefings b ON b.id = a.briefing_id JOIN subscriptions s ON s.id = b.subscription_id JOIN plans pl ON pl.id = s.plan_id JOIN customers c ON c.id = s.customer_id
      WHERE a.token_hash = $1 AND a.expires_at > now() AND a.last_seen_at > now() - interval '7 days' AND s.status <> 'canceled'`, [hash]);
  if (b?.renovar) await bd.query('UPDATE briefing_sessions SET last_seen_at = now() WHERE token_hash = $1', [hash]);
  return b;
}

// Chame dentro de uma transação. Devolve o código que vai no cookie.
async function abrirAcesso(bd, env, briefingId) {
  const token = sortear();
  await bd.query('SELECT 1 FROM onboarding_briefings WHERE id = $1 FOR UPDATE', [briefingId]); // um de cada vez, para a contagem ser exata
  await bd.query('DELETE FROM briefing_sessions WHERE token_hash IN (SELECT token_hash FROM briefing_sessions WHERE briefing_id = $1 ORDER BY created_at DESC OFFSET $2)', [briefingId, MAX_ACESSOS - 1]);
  await bd.query('INSERT INTO briefing_sessions (token_hash, briefing_id, expires_at) VALUES ($1, $2, $3)', [await hashDoAcesso(env, token), briefingId, new Date(Date.now() + VALIDADE_ONBOARDING)]);
  console.log('acesso: aberto', briefingId);
  return token;
}

async function entrar(request, env) {
  if (await passouDoLimite(env, request, 'entrar')) return erro(429, 'muitas_tentativas');
  const corpo = await lerJson(request, 500);
  if (corpo instanceof Response) return corpo;
  const token = typeof corpo?.token === 'string' && /^[A-Za-z0-9_-]{43}$/.test(corpo.token) ? corpo.token : null;
  if (!token) return erro(401, 'sem_acesso');
  return comBanco(env, async (bd) => {
    const novo = await transacao(bd, async () => {
      const b = await uma(bd,
        `SELECT b.id, b.token_nonce FROM onboarding_briefings b JOIN subscriptions s ON s.id = b.subscription_id
          WHERE b.token_hash = $1 AND b.token_expires_at > now() AND b.link_used_at IS NULL AND s.status <> 'canceled' FOR UPDATE OF b`, [await resumo(token)]);
      // refazer o token confere se ele nasceu do segredo atual: depois de uma troca, link antigo não entra
      if (!b || await tokenOnboarding(env.ONBOARDING_SECRET, b.id, b.token_nonce) !== token) return null;
      await bd.query('UPDATE onboarding_briefings SET link_used_at = now(), updated_at = now() WHERE id = $1', [b.id]);
      return abrirAcesso(bd, env, b.id);
    });
    return novo ? json({ ok: true }, 200, [cookie(COOKIE_BRIEFING, novo, VALIDADE_ONBOARDING)]) : erro(401, 'sem_acesso');
  });
}

// Encerra todos os acessos deste briefing, e também o do checkout, que abriria outro.
async function sair(b, bd) {
  await transacao(bd, async () => {
    await bd.query('DELETE FROM briefing_sessions WHERE briefing_id = $1', [b.id]);
    await bd.query('UPDATE subscriptions SET checkout_expires_at = now(), updated_at = now() WHERE id = $1', [b.subscription_id]);
  });
  console.log('acesso: encerrado', b.id);
  return json({ ok: true }, 200, [cookie(COOKIE_BRIEFING, '', 0), cookie(COOKIE_PEDIDO, '', 0)]);
}

const verOnboarding = (b) => json({
  enviado: Boolean(b.submitted_at), rascunho: b.data || b.draft,
  pedido: { plano: b.slug, periodo: b.billing_cycle === 'yearly' ? 'anual' : 'mensal', modelo: b.template_slug, empresa: b.company_name, whatsapp: b.whatsapp },
});

async function guardarRascunho(b, request, env, bd) {
  const corpo = await lerJson(request, 20000);
  if (corpo instanceof Response) return corpo;
  const lido = RASCUNHO.safeParse(corpo);
  if (!lido.success) return erro(422, 'campos', { campos: errosDe(lido) });
  const r = await bd.query('UPDATE onboarding_briefings SET draft = $2, updated_at = now() WHERE id = $1 AND submitted_at IS NULL', [b.id, JSON.stringify(lido.data)]);
  return r.rowCount ? json({ ok: true }) : erro(409, 'ja_enviado');
}

// Tipo pelo conteúdo, não pelo nome nem pelo que o navegador diz. SVG fica de fora: pode carregar script.
function tipoDaImagem(b) {
  const em = (i, ...bytes) => bytes.every((x, k) => b[i + k] === x);
  if (em(0, 0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a)) return ['png', 'image/png'];
  if (em(0, 0xff, 0xd8, 0xff)) return ['jpg', 'image/jpeg'];
  if (em(0, 0x52, 0x49, 0x46, 0x46) && em(8, 0x57, 0x45, 0x42, 0x50)) return ['webp', 'image/webp'];
  return null;
}
const RE_ARQUIVO = /^(logo|foto)-[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}\.(png|jpg|webp)$/;
const pastaDe = (b) => `briefings/${b.id}/`;

async function receberArquivo(b, request, env) {
  if (b.submitted_at) return erro(409, 'ja_enviado');
  const tipo = new URL(request.url).searchParams.get('tipo');
  if (tipo !== 'logo' && tipo !== 'foto') return erro(400, 'formato');
  const bytes = await lerBytesAte(request, MAX_ARQUIVO);
  if (!bytes) return erro(413, 'grande_demais');
  const imagem = tipoDaImagem(bytes);
  if (!imagem) return erro(415, 'tipo');
  if ((await env.ARQUIVOS.list({ prefix: pastaDe(b), limit: MAX_ARQUIVOS })).objects.length >= MAX_ARQUIVOS) return erro(409, 'muitos_arquivos');
  const nome = `${tipo}-${crypto.randomUUID()}.${imagem[0]}`;
  await env.ARQUIVOS.put(pastaDe(b) + nome, bytes, { httpMetadata: { contentType: imagem[1] } });
  return json({ url: `${new URL(request.url).origin}/api/onboarding/arquivos/${nome}` }, 201);
}

// "attachment": aberto direto, o navegador baixa em vez de exibir no endereço do site. Na página, a imagem aparece igual.
async function verArquivo(b, nome, env) {
  const arquivo = RE_ARQUIVO.test(nome) && await env.ARQUIVOS.get(pastaDe(b) + nome);
  if (!arquivo) return erro(404, 'nao_encontrado');
  return new Response(arquivo.body, { headers: { 'Content-Type': arquivo.httpMetadata.contentType, 'Content-Disposition': `attachment; filename="${nome}"`, 'Referrer-Policy': 'no-referrer' } });
}

async function enviarBriefing(b, request, env, bd) {
  const corpo = await lerJson(request, 20000);
  if (corpo instanceof Response) return corpo;
  const lido = BRIEFING.safeParse(corpo);
  if (!lido.success) return erro(422, 'campos', { campos: errosDe(lido) });
  const dados = lido.data;
  // As URLs precisam ser deste site e de arquivos deste briefing. Nenhum endereço recebido é aberto: só o nome é usado.
  const base = `${new URL(request.url).origin}/api/onboarding/arquivos/`;
  const conferir = async (url, tipo) => {
    const nome = url.startsWith(base) ? url.slice(base.length) : '';
    if (!RE_ARQUIVO.test(nome) || !nome.startsWith(tipo)) return null;
    const a = await env.ARQUIVOS.head(pastaDe(b) + nome);
    return a && a.size > 0 && a.size <= MAX_ARQUIVO && /^image\/(png|jpeg|webp)$/.test(a.httpMetadata?.contentType) ? pastaDe(b) + nome : null;
  };
  const logo = dados.logo && await conferir(dados.logo, 'logo');
  if (dados.logo && !logo) return erro(422, 'campos', { campos: { logo: 'Envie o logo de novo.' } });
  const fotos = await Promise.all(dados.fotos.map((f) => conferir(f, 'foto')));
  if (fotos.includes(null)) return erro(422, 'campos', { campos: { fotos: 'Uma das fotos não chegou. Remova e envie de novo.' } });

  const r = await bd.query(
    `UPDATE onboarding_briefings SET data = $2, draft = '{}'::jsonb, submitted_at = now(), project_status = 'in_production', updated_at = now()
      WHERE id = $1 AND submitted_at IS NULL AND project_status = 'awaiting_briefing'`, [b.id, JSON.stringify({ ...dados, logo, fotos })]);
  return r.rowCount ? json({ ok: true }) : erro(409, 'ja_enviado');
}

// ---------- rotas ----------
// Para os registros: sem o nome do arquivo e sem endereço comprido
const rotaCurta = (rota) => rota.replace(/arquivos\/.+/, 'arquivos/X').slice(0, 80);

/* Registra o que foi recusado (sem acesso, outra origem, limite), sem IP nem token. No máximo 300 por minuto no total,
   para um ataque não encher os registros. */
export async function assinaturas(request, env) {
  const r = await atender(request, env);
  if ([401, 403, 429].includes(r.status) && env.LIMITE_LEITURA && !(await passouDoLimiteDe(env.LIMITE_LEITURA, 'registro'))) {
    console.error('recusado', r.status, rotaCurta(`${request.method} ${new URL(request.url).pathname}`));
  }
  return r;
}

async function atender(request, env) {
  const { pathname, origin } = new URL(request.url);
  const rota = `${request.method} ${pathname}`;
  try {
    if (rota === 'POST /api/webhooks/payments') return await webhook(request, env);
    // Tudo o que muda alguma coisa só vale vindo das próprias páginas (o cookie sozinho não basta).
    if (request.method !== 'GET' && request.headers.get('Origin') !== origin) return erro(403, 'origem');
    if (request.method === 'GET' && !(await dentroDoLimite(env.LIMITE_LEITURA, request, 'assinaturas'))) return erro(429, 'muitas_tentativas');
    if (rota === 'GET /api/assinar/planos') return await planos(request, env);
    if (rota === 'POST /api/assinar') return await assinar(request, env);
    if (rota === 'GET /api/assinar/situacao') return await situacao(request, env);

    if (pathname !== '/api/onboarding' && !pathname.startsWith('/api/onboarding/')) return erro(404, 'nao_encontrado');
    if (!ligado(request, env)) return erro(503, 'desligado');
    if (rota === 'POST /api/onboarding/entrar') return await entrar(request, env);
    const token = lerCookie(request, COOKIE_BRIEFING);
    if (!token) return erro(401, 'sem_acesso');
    // por endereço e por acesso: um cookie inventado a cada pedido não escapa do limite
    if (request.method !== 'GET' && (!(await dentroDoLimite(env.LIMITE_ESCRITA, request, 'onboarding', { falhaPassa: false }))
      || await passouDoLimiteDe(env.LIMITE_ESCRITA, `briefing:${await resumo(token)}`))) return erro(429, 'muitas_tentativas');
    return await comBanco(env, async (bd) => {
      const b = await buscarBriefing(bd, env, token);
      if (!b) return erro(401, 'sem_acesso');
      if (rota === 'GET /api/onboarding') return verOnboarding(b);
      if (rota === 'POST /api/onboarding/sair') return sair(b, bd);
      if (rota === 'PUT /api/onboarding/rascunho') return guardarRascunho(b, request, env, bd);
      if (rota === 'POST /api/onboarding/arquivos') return receberArquivo(b, request, env);
      if (rota === 'POST /api/onboarding') return enviarBriefing(b, request, env, bd);
      if (rota.startsWith('GET /api/onboarding/arquivos/')) return verArquivo(b, pathname.split('/').pop(), env);
      return erro(404, 'nao_encontrado');
    });
  } catch (e) {
    console.error('assinaturas', rotaCurta(rota), e.code || e.status || e.name); // só o código: a mensagem do banco pode ter dados
    return erro(500, 'interno');
  }
}
