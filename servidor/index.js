/* Worker do greghi.dev. Quase todos os arquivos saem direto da Cloudflare; aqui chegam as páginas dos modelos (enderecos.js) e o que não é arquivo:
   o servidor da pizzaria, as assinaturas, o contador de cliques e os endereços que não existem (que continuam respondendo 404). */
import { pizzaria } from './pizzaria.js';
import { clique } from './cliques.js';
import { assinaturas, limpeza } from './assinaturas.js';
import { apiPermitida, destino } from './enderecos.js';
import { proteger } from './comum.js';

function rotaDaApi(pathname) {
  if (pathname === '/api/pizzaria' || pathname.startsWith('/api/pizzaria/')) return pizzaria;
  if (pathname === '/api/clique') return clique;
  if (/^\/api\/(assinar|onboarding|webhooks)(\/|$)/.test(pathname)) return assinaturas;
  return null;
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const rota = rotaDaApi(url.pathname);
    if (rota && !apiPermitida(url)) return proteger(new Response(null, { status: 404 }));
    if (!rota) {
      const outro = destino(url);
      // 301: o Google passa a conhecer o endereço novo. Uma hora de cache, para poder voltar atrás.
      if (outro) return proteger(new Response(null, { status: 301, headers: { Location: outro, 'Cache-Control': 'public, max-age=3600' } }));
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
