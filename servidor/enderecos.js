/* Dois endereços, um servidor. O navegador isola um endereço do outro: uma falha em um modelo de demonstração
   (em modelos.greghi.dev) não alcança o checkout, o briefing nem os cookies do greghi.dev.
   Só passam por aqui as páginas de /projetos/ ("run_worker_first", no wrangler.jsonc) e o que não é arquivo. As páginas da loja saem
   direto da Cloudflare nos dois endereços; em modelos.greghi.dev elas não têm API, e o checkout leva ao greghi.dev (lib/pagamentos.js). */

export const LOJA = 'https://greghi.dev';
export const MODELOS = 'https://modelos.greghi.dev';
const HOSTS_DA_LOJA = new Set(['greghi.dev', 'www.greghi.dev']);
const eModelo = (caminho) => /^\/projetos(\/|$)/.test(caminho);

/* Endereço para onde o pedido deve ir, ou null se ele já está no lugar certo.
   O index.html sai aqui mesmo, para a página final abrir em um salto só (as páginas da loja fazem isso no _redirects).
   Em outros endereços (computador, prévia da Cloudflare) nada é separado. */
export function destino(url) {
  const { hostname, pathname, search } = url;
  const noDosModelos = hostname === new URL(MODELOS).hostname;
  if (eModelo(pathname)) {
    const limpo = pathname.replace(/\/index\.html$/, '/');
    if (HOSTS_DA_LOJA.has(hostname) || (noDosModelos && limpo !== pathname)) return MODELOS + limpo + search;
  } else if (noDosModelos) return LOJA + pathname + search;
  return null;
}

/* Em modelos.greghi.dev só existe a API da pizzaria; no greghi.dev, todas menos ela. */
export function apiPermitida(url) {
  const pizzaria = /^\/api\/pizzaria(\/|$)/.test(url.pathname);
  if (url.hostname === new URL(MODELOS).hostname) return pizzaria;
  if (HOSTS_DA_LOJA.has(url.hostname)) return !pizzaria;
  return true;
}
