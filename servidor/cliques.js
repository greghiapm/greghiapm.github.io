/* Contador de cliques da página inicial (servidor/index.js encaminha POST /api/clique para cá).
   Guarda só totais por dia: qual botão, qual modelo e em qual idioma. Não usa cookie e não guarda IP,
   aparelho nem nada que identifique quem clicou. Fica na tabela "cliques" do banco D1 PIZZARIA_DB.

   Para ver, no painel da Cloudflare: banco pizzaria-demo > Console
   SELECT evento, alvo, SUM(total) AS cliques FROM cliques GROUP BY evento, alvo ORDER BY cliques DESC */

import { ALVOS } from './alvos.js'; // "evento|alvo" que existem nas páginas (gerado por gerar-cabecalhos.mjs)
import { dentroDoLimite, lerAte } from './comum.js';

const ACEITOS = new Set(ALVOS);
const MAX_LINHAS_DIA = 300; // combinações diferentes por dia; o site usa bem menos

const TABELA = 'CREATE TABLE IF NOT EXISTS cliques (dia TEXT NOT NULL, idioma TEXT NOT NULL, evento TEXT NOT NULL, alvo TEXT NOT NULL, total INTEGER NOT NULL, PRIMARY KEY (dia, idioma, evento, alvo))';
const SOMAR = `INSERT INTO cliques (dia, idioma, evento, alvo, total)
  SELECT ?1, ?2, ?3, ?4, 1
  WHERE EXISTS (SELECT 1 FROM cliques WHERE dia = ?1 AND idioma = ?2 AND evento = ?3 AND alvo = ?4)
     OR (SELECT COUNT(*) FROM cliques WHERE dia = ?1) < ?5
  ON CONFLICT (dia, idioma, evento, alvo) DO UPDATE SET total = total + 1`;

const vazio = (status) => new Response(null, { status, headers: { 'Cache-Control': 'no-store' } });

export async function clique(request, env) {
  if (request.method !== 'POST') return vazio(405);
  if (request.headers.get('Origin') !== new URL(request.url).origin) return vazio(403);
  if (!(await dentroDoLimite(env.LIMITE_ESCRITA, request, 'clique'))) return vazio(429);
  const texto = await lerAte(request, 100);
  if (texto === null) return vazio(413);
  const [idioma, evento, alvo, sobra] = texto.split('|');
  if (sobra !== undefined || !['pt', 'en'].includes(idioma) || !ACEITOS.has(evento + '|' + alvo)) return vazio(400);
  const bd = env.PIZZARIA_DB;
  if (!bd) return vazio(503);
  const dia = new Date(Date.now() - 3 * 3600 * 1000).toISOString().slice(0, 10); // data de Brasília
  const somar = () => bd.prepare(SOMAR).bind(dia, idioma, evento, alvo, MAX_LINHAS_DIA).run();
  try {
    try { await somar(); } catch (e) {
      if (!/no such table/i.test(String(e))) throw e;
      await bd.prepare(TABELA).run(); // primeiro clique de todos
      await somar();
    }
  } catch (e) {
    console.error('clique', e && e.message);
    return vazio(503);
  }
  return vazio(204);
}
