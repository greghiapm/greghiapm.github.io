/* Ligação com o Asaas. É o único arquivo que conhece os nomes e formatos do gateway.
   Para trocar de gateway, escreva outro arquivo com as mesmas funções e mude o import em assinaturas.js:

   criarCliente(env, pedido) -> id. Nasce com os avisos de cobrança desligados: ninguém recebe e-mail por um pedido que não fez
   criarAssinatura(env, pedido, clienteId) -> id
   primeiraCobranca(env, assinaturaId, forma) -> { id, vencimento, pix: { imagem, codigo } | null, link: url | null }
   buscarPorReferencia(env, pedidoId) -> ids das assinaturas ativas deste pedido
   cobrancasDe(env, assinaturaId) -> lista no formato de consultarPagamento
   encerrarAssinatura(env, id) -> para de cobrar e apaga as cobranças sem pagamento
   ligarAvisos(env, clienteId) -> o cliente passa a receber os avisos de cobrança
   apagarCliente(env, clienteId)
   webhookAutentico(request, env) -> true | false, só pelos cabeçalhos
   lerEvento(corpo) -> { id, tipo, objeto: "pagamento" | "assinatura" | null, objetoId, recusado } ou null
   consultarPagamento(env, id) -> { id, assinaturaId, referencia, situacao, emAberto, estornado, valorCentavos, vencimento }, ou null se não existe
   consultarAssinatura(env, id) -> { id, referencia, cancelada }

   Cartão: o Asaas não tem tokenização no navegador. Receber o cartão aqui faria o número passar pelo nosso servidor,
   então quem paga com cartão vai para a página de cobrança do próprio Asaas (invoiceUrl).
   Documentação: https://docs.asaas.com */

export const nome = 'asaas';

const BASES = { producao: 'https://api.asaas.com/v3', sandbox: 'https://api-sandbox.asaas.com/v3' };
const ID = /^[a-z]+_[A-Za-z0-9]{1,60}$/;

export class ErroGateway extends Error {
  constructor(status) { super(`gateway ${status}`); this.status = status; }
}

async function chamar(env, metodo, caminho, corpo) {
  // ASAAS_URL existe só para os testes (servidor falso no próprio computador): com cobrança de verdade é ignorado
  const resposta = await fetch((env.ASAAS_AMBIENTE === 'sandbox' && env.ASAAS_URL || BASES[env.ASAAS_AMBIENTE]) + caminho, {
    method: metodo,
    headers: { access_token: env.ASAAS_API_KEY, 'User-Agent': 'site-assinaturas', ...(corpo && { 'Content-Type': 'application/json' }) },
    body: corpo && JSON.stringify(corpo),
    redirect: 'manual', // a chave nunca segue para outro endereço: redirecionamento cai no erro abaixo
    signal: AbortSignal.timeout(8000),
  });
  if (!resposta.ok) throw new ErroGateway(resposta.status); // o corpo do erro pode repetir dados do cliente: não vai para o registro
  return resposta.json();
}

const conferirId = (id) => { if (!ID.test(id || '')) throw new ErroGateway('id'); return id; };
const hojeEmBrasilia = () => new Date(Date.now() - 3 * 3600 * 1000).toISOString().slice(0, 10);

export async function criarCliente(env, p) {
  const cliente = await chamar(env, 'POST', '/customers', {
    name: p.cliente.nome, company: p.cliente.empresa, email: p.cliente.email, cpfCnpj: p.cliente.documento,
    [p.cliente.whatsapp.length === 11 ? 'mobilePhone' : 'phone']: p.cliente.whatsapp, externalReference: p.cliente.id,
    notificationDisabled: true,
  });
  return conferirId(cliente.id);
}

export async function criarAssinatura(env, p, clienteId) {
  const cartao = p.forma === 'credit_card';
  const assinatura = await chamar(env, 'POST', '/subscriptions', {
    customer: conferirId(clienteId),
    billingType: cartao ? 'CREDIT_CARD' : 'PIX',
    cycle: p.periodo === 'yearly' ? 'YEARLY' : 'MONTHLY',
    value: p.valorCentavos / 100, // o Asaas usa reais com decimais
    nextDueDate: hojeEmBrasilia(),
    description: p.descricao,
    externalReference: p.id,
    // volta para o checkout depois do cartão; o domínio precisa estar cadastrado nos dados comerciais da conta
    ...(cartao && { callback: { successUrl: p.voltarPara, autoRedirect: true } }),
  });
  return conferirId(assinatura.id);
}

export async function primeiraCobranca(env, assinaturaId, forma) {
  let pagamento;
  for (let i = 0; i < 4 && !pagamento; i++) { // a primeira cobrança pode demorar um instante para existir
    if (i) await new Promise((r) => setTimeout(r, 600));
    pagamento = (await chamar(env, 'GET', `/subscriptions/${conferirId(assinaturaId)}/payments`)).data?.[0];
  }
  const id = conferirId(pagamento?.id);
  if (forma === 'credit_card') {
    const link = new URL(pagamento.invoiceUrl);
    if (link.protocol !== 'https:' || !/(^|\.)asaas\.com$/.test(link.hostname)) throw new ErroGateway('link');
    return { id, vencimento: pagamento.dueDate, pix: null, link: link.href };
  }
  const qr = await chamar(env, 'GET', `/payments/${id}/pixQrCode`);
  if (!/^[A-Za-z0-9+/=]+$/.test(qr.encodedImage || '') || !qr.payload) throw new ErroGateway('pix');
  return { id, vencimento: pagamento.dueDate, pix: { imagem: `data:image/png;base64,${qr.encodedImage}`, codigo: String(qr.payload) }, link: null };
}

// Quem chama apaga o que vier daqui: a referência é conferida de novo, sem confiar no filtro do Asaas.
export const buscarPorReferencia = async (env, pedidoId) =>
  ((await chamar(env, 'GET', `/subscriptions?externalReference=${encodeURIComponent(pedidoId)}`)).data || []).filter((s) => s.externalReference === pedidoId).map((s) => conferirId(s.id));
export const cobrancasDe = async (env, id) => ((await buscar(env, `/subscriptions/${conferirId(id)}/payments`))?.data || []).map(lerPagamento);
export const encerrarAssinatura = (env, id) => apagar(env, `/subscriptions/${conferirId(id)}`);
export const ligarAvisos = (env, clienteId) => chamar(env, 'PUT', `/customers/${conferirId(clienteId)}`, { notificationDisabled: false });
export const apagarCliente = (env, clienteId) => apagar(env, `/customers/${conferirId(clienteId)}`);

/* O Asaas manda um token fixo no cabeçalho e não assina o corpo. Por isso, além do token, assinaturas.js consulta
   a cobrança na API antes de mudar qualquer coisa: um aviso falso não ativa assinatura. */
export async function webhookAutentico(request, env) {
  if (!env.ASAAS_WEBHOOK_TOKEN || env.ASAAS_WEBHOOK_TOKEN.length < 32) return false;
  const resumo = async (t) => new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)));
  const [a, b] = await Promise.all([resumo(request.headers.get('asaas-access-token') || ''), resumo(env.ASAAS_WEBHOOK_TOKEN)]);
  let diferenca = 0; // compara todos os bytes sempre: o tempo não revela onde está a diferença
  for (let i = 0; i < a.length; i++) diferenca |= a[i] ^ b[i];
  return diferenca === 0;
}

const DE_PAGAMENTO = new Set(['PAYMENT_CONFIRMED', 'PAYMENT_RECEIVED', 'PAYMENT_OVERDUE', 'PAYMENT_REFUNDED', 'PAYMENT_DELETED',
  'PAYMENT_CREDIT_CARD_CAPTURE_REFUSED', 'PAYMENT_REPROVED_BY_RISK_ANALYSIS',
  'PAYMENT_CHARGEBACK_REQUESTED', 'PAYMENT_CHARGEBACK_DISPUTE', 'PAYMENT_AWAITING_CHARGEBACK_REVERSAL']);
const DE_ASSINATURA = new Set(['SUBSCRIPTION_DELETED', 'SUBSCRIPTION_INACTIVATED']);

export function lerEvento(corpo) {
  const { id, event } = corpo || {};
  if (typeof id !== 'string' || !id || id.length > 200 || typeof event !== 'string' || !/^[A-Z_]{1,80}$/.test(event)) return null;
  const objeto = DE_PAGAMENTO.has(event) ? 'pagamento' : DE_ASSINATURA.has(event) ? 'assinatura' : null;
  const objetoId = objeto && (objeto === 'pagamento' ? corpo.payment : corpo.subscription)?.id;
  const valido = typeof objetoId === 'string' && ID.test(objetoId); // sem o objeto não há o que consultar: fica registrado e ignorado
  return { id, tipo: event, objeto: valido ? objeto : null, objetoId: valido ? objetoId : null, recusado: /REFUSED|REPROVED/.test(event), contestado: /CHARGEBACK/.test(event) };
}

const SITUACAO = { CONFIRMED: 'paid', RECEIVED: 'paid', RECEIVED_IN_CASH: 'paid', OVERDUE: 'past_due', REFUNDED: 'canceled' };

// 404 vira null: a conta não tem mais (ou nunca teve) esse registro. Qualquer outro erro sobe, e o Asaas avisa de novo.
const nuloSe404 = (e) => { if (e.status === 404) return null; throw e; };
const buscar = (env, caminho) => chamar(env, 'GET', caminho).catch(nuloSe404);
const apagar = (env, caminho) => chamar(env, 'DELETE', caminho).catch(nuloSe404);

export async function consultarPagamento(env, id) {
  const p = await buscar(env, `/payments/${conferirId(id)}`);
  return p && lerPagamento(p);
}
function lerPagamento(p) {
  return {
    id: p.id, assinaturaId: p.subscription || null, referencia: p.externalReference || null,
    situacao: p.deleted ? 'canceled' : SITUACAO[p.status] || 'pending', estornado: p.status === 'REFUNDED',
    emAberto: !p.deleted && ['PENDING', 'OVERDUE'].includes(p.status), // o resto está pago, em análise, em contestação...
    valorCentavos: typeof p.value === 'number' && Number.isFinite(p.value) ? Math.round(p.value * 100) : NaN, vencimento: p.dueDate || null, // NaN é recusado em aplicarPagamento
  };
}

export async function consultarAssinatura(env, id) {
  const s = await buscar(env, `/subscriptions/${conferirId(id)}`);
  return { id, referencia: s?.externalReference || null, cancelada: !s || Boolean(s.deleted) || s.status !== 'ACTIVE' };
}
