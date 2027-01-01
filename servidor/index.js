/* Worker do greghi.dev. Os arquivos do site saem direto da Cloudflare; aqui só chega o que não é arquivo:
   o servidor da pizzaria, as assinaturas, o contador de cliques e os endereços que não existem (que continuam respondendo 404). */
import { pizzaria } from './pizzaria.js';
import { clique } from './cliques.js';
import { assinaturas, limpeza } from './assinaturas.js';
import { proteger } from './comum.js';

function rotaDaApi(pathname) {
  if (pathname === '/api/pizzaria' || pathname.startsWith('/api/pizzaria/')) return pizzaria;
  if (pathname === '/api/clique') return clique;
  if (/^\/api\/(assinar|onboarding|webhooks)(\/|$)/.test(pathname)) return assinaturas;
  return null;
}

export default {
  async fetch(request, env) {
    const rota = rotaDaApi(new URL(request.url).pathname);
    if (!rota) {
      const r = await env.ASSETS.fetch(request);
      return r.status === 404 ? proteger(r) : r; // o _headers não põe CSP nos endereços que não existem
    }
    try { return proteger(await rota(request, env)); }
    catch (e) { // nunca devolve o detalhe do erro a quem chamou
      console.error('api', e && e.name);
      return proteger(new Response(null, { status: 500 }));
    }
  },
  async scheduled(_, env) { await limpeza(env); },
};
