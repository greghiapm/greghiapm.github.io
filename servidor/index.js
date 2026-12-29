/* Worker do greghi.dev. Os arquivos do site saem direto da Cloudflare; aqui só chega o que não é arquivo:
   o servidor da pizzaria, o contador de cliques e os endereços que não existem (que continuam respondendo 404). */
import { pizzaria } from './pizzaria.js';
import { clique } from './cliques.js';

export default {
  fetch(request, env) {
    const { pathname } = new URL(request.url);
    if (pathname === '/api/pizzaria' || pathname.startsWith('/api/pizzaria/')) return pizzaria(request, env);
    if (pathname === '/api/clique') return clique(request, env);
    return env.ASSETS.fetch(request);
  },
};
