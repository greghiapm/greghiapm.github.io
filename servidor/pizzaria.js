/* Servidor do modelo Brasa & Massa: liga dois aparelhos (cliente e painel) por uma "sala" temporária.
   Roda no Worker da Cloudflare que publica o site (servidor/index.js) e guarda no banco D1 PIZZARIA_DB (wrangler.jsonc).
   Não recebe texto livre: só códigos do cardápio, bairro, forma de pagamento, valores e horários. Nome, telefone,
   endereço e observações nunca saem do aparelho de quem faz o pedido.

   GET  /api/pizzaria                          -> { ok: true } se o banco está ligado
   POST /api/pizzaria/salas                    -> { codigo, expiraEm }
   GET  /api/pizzaria/salas/CODIGO             -> { expiraEm, pedidos: [{ id, dados, etapa, em }] }
   PUT  /api/pizzaria/salas/CODIGO/pedidos/ID  -> grava o pedido, ou avança a etapa (nunca volta) */

import { dentroDoLimite, lerAte } from './comum.js';

const VALIDADE = 6 * 3600 * 1000;
const SEM_USO = 15 * 60 * 1000; // sala sem pedido há mais que isso pode dar lugar a outra quando lotar
const MAX_SALAS = 500;
const MAX_PEDIDOS = 30;
const LETRAS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // 32 símbolos, sem I, O, 0 e 1
const RE_SALA = /^[A-HJ-NP-Z2-9]{8}$/;
const RE_PEDIDO = /^BM-\d{5}$/;
const RE_COD = /^[a-z0-9-]{1,20}$/;

const json = (dados, status = 200) => new Response(JSON.stringify(dados), {
  status,
  headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' },
});
const erro = (status, codigo) => json({ erro: codigo }, status);

const TABELAS = [
  'CREATE TABLE IF NOT EXISTS salas (codigo TEXT PRIMARY KEY, criada INTEGER NOT NULL)',
  'CREATE TABLE IF NOT EXISTS pedidos (sala TEXT NOT NULL, id TEXT NOT NULL, dados TEXT NOT NULL, etapa INTEGER NOT NULL, em TEXT NOT NULL, PRIMARY KEY (sala, id))',
];

function novoCodigo() {
  return [...crypto.getRandomValues(new Uint8Array(8))].map((b) => LETRAS[b % 32]).join('');
}

const instante = (v) => Number.isSafeInteger(v) && v > 1.6e12 && v < 4e12;
const cod = (v) => typeof v === 'string' && RE_COD.test(v);

/* Copia só os campos conhecidos; devolve null se algo não confere. */
export function limparPedido(c) {
  if (!c || typeof c !== 'object') return null;
  const { itens, tipo, bairro, cupom, pag, troco, criadoEm, agenda, etapa, em } = c;
  if (!Array.isArray(itens) || !itens.length || itens.length > 20) return null;
  const limpos = [];
  for (const i of itens) {
    if (!i || !cod(i.itemId) || !Number.isInteger(i.qtd) || i.qtd < 1 || i.qtd > 20) return null;
    if (i.tam && !cod(i.tam)) return null;
    if (i.metade && !cod(i.metade)) return null;
    const sel = {};
    const grupos = Object.entries(i.sel || {});
    if (grupos.length > 8) return null;
    for (const [g, ops] of grupos) {
      if (!cod(g) || !Array.isArray(ops) || ops.length > 10 || !ops.every(cod)) return null;
      sel[g] = ops;
    }
    limpos.push({ itemId: i.itemId, qtd: i.qtd, tam: i.tam || '', metade: i.metade || '', sel });
  }
  if (tipo !== 'entrega' && tipo !== 'retirada') return null;
  if (tipo === 'entrega' ? !cod(bairro) : bairro) return null;
  if (cupom && !['BRASA10', 'PRIMEIRA', 'FRETEGRATIS'].includes(cupom)) return null;
  if (!['pix', 'cartao', 'dinheiro'].includes(pag)) return null;
  if (troco != null && !(typeof troco === 'number' && troco > 0 && troco < 100000)) return null;
  if (!instante(criadoEm) || (agenda != null && !instante(agenda))) return null;
  if (!Number.isInteger(etapa) || etapa < 0 || etapa > 3) return null;
  if (!Array.isArray(em) || em.length !== etapa + 1 || !em.every(instante)) return null;
  return {
    dados: { itens: limpos, tipo, bairro: bairro || '', cupom: cupom || '', pag, troco: troco ?? null, criadoEm, agenda: agenda ?? null },
    etapa, em,
  };
}

async function atender(request, env) {
  const url = new URL(request.url);
  const rota = url.pathname.replace(/^\/api\/pizzaria\/?/, '').split('/').filter(Boolean);
  const bd = env.PIZZARIA_DB;
  if (!bd) return erro(503, 'sem-banco');
  const metodo = request.method;
  // gravação só a partir do próprio site
  if (metodo !== 'GET' && request.headers.get('Origin') !== url.origin) return erro(403, 'origem');

  // criar sala pesa mais: são 5 por minuto e por endereço, contra 30 gravações de pedido
  const criando = metodo === 'POST';
  const cabe = metodo === 'GET'
    ? await dentroDoLimite(env.LIMITE_LEITURA, request, 'pizzaria')
    : await dentroDoLimite(env.LIMITE_ESCRITA, request, criando ? 'sala' : 'pedido', { peso: criando ? 6 : 1 });
  if (!cabe) return erro(429, 'muitos-pedidos');

  if (!rota.length) return metodo === 'GET' ? json({ ok: true }) : erro(405, 'metodo');
  if (rota[0] !== 'salas') return erro(404, 'rota');
  const agora = Date.now();
  const limite = agora - VALIDADE;

  if (rota.length === 1) {
    if (metodo !== 'POST') return erro(405, 'metodo');
    await bd.batch(TABELAS.map((t) => bd.prepare(t)));
    await bd.batch([
      bd.prepare('DELETE FROM pedidos WHERE sala IN (SELECT codigo FROM salas WHERE criada < ?)').bind(limite),
      bd.prepare('DELETE FROM salas WHERE criada < ?').bind(limite),
    ]);
    const codigo = novoCodigo();
    const criar = () => bd.prepare('INSERT INTO salas (codigo, criada) SELECT ?1, ?2 WHERE (SELECT COUNT(*) FROM salas) < ?3')
      .bind(codigo, agora, MAX_SALAS).run();
    let r = await criar();
    if (!r.meta.changes) { // lotou: abre espaço tirando as salas paradas e sem nenhum pedido
      await bd.prepare('DELETE FROM salas WHERE criada < ? AND codigo NOT IN (SELECT sala FROM pedidos)').bind(agora - SEM_USO).run();
      r = await criar();
    }
    if (!r.meta.changes) return erro(429, 'lotado');
    return json({ codigo, expiraEm: agora + VALIDADE }, 201);
  }

  const codigo = rota[1];
  if (!RE_SALA.test(codigo)) return erro(404, 'sala');
  const sala = await bd.prepare('SELECT criada FROM salas WHERE codigo = ? AND criada >= ?').bind(codigo, limite).first();
  if (!sala) return erro(404, 'sala');

  if (rota.length === 2) {
    if (metodo !== 'GET') return erro(405, 'metodo');
    const { results } = await bd.prepare('SELECT id, dados, etapa, em FROM pedidos WHERE sala = ? ORDER BY id').bind(codigo).all();
    return json({ expiraEm: sala.criada + VALIDADE, pedidos: results.map((p) => ({ id: p.id, dados: JSON.parse(p.dados), etapa: p.etapa, em: JSON.parse(p.em) })) });
  }

  if (rota.length === 4 && rota[2] === 'pedidos' && RE_PEDIDO.test(rota[3])) {
    if (metodo !== 'PUT') return erro(405, 'metodo');
    const texto = await lerAte(request, 8000);
    if (texto === null) return erro(413, 'tamanho');
    let corpo; try { corpo = JSON.parse(texto); } catch { return erro(400, 'json'); }
    const p = limparPedido(corpo);
    if (!p) return erro(400, 'pedido');
    // insere se couber na sala; se já existe, só avança a etapa
    const r = await bd.prepare(`INSERT INTO pedidos (sala, id, dados, etapa, em)
        SELECT ?1, ?2, ?3, ?4, ?5
        WHERE (SELECT COUNT(*) FROM pedidos WHERE sala = ?1) < ?6 OR EXISTS (SELECT 1 FROM pedidos WHERE sala = ?1 AND id = ?2)
        ON CONFLICT (sala, id) DO UPDATE SET etapa = excluded.etapa, em = excluded.em WHERE excluded.etapa > pedidos.etapa`)
      .bind(codigo, rota[3], JSON.stringify(p.dados), p.etapa, JSON.stringify(p.em), MAX_PEDIDOS).run();
    return json({ gravado: r.meta.changes > 0 });
  }
  return erro(404, 'rota');
}

export async function pizzaria(request, env) {
  try { return await atender(request, env); }
  catch (e) { console.error('pizzaria', e && e.message); return erro(503, 'indisponivel'); }
}
