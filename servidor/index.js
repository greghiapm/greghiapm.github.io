/* Worker do greghi.dev. Os arquivos do site saem direto da Cloudflare; aqui só chega o que não é arquivo:
   o servidor da pizzaria e os endereços que não existem (que continuam respondendo 404). */
import { pizzaria } from './pizzaria.js';

export default {
  fetch(request, env) {
    const { pathname } = new URL(request.url);
    if (pathname === '/api/pizzaria' || pathname.startsWith('/api/pizzaria/')) return pizzaria(request, env);
    return env.ASSETS.fetch(request);
  },
};
