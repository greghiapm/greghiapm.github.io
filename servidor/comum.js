/* Proteções que todas as rotas do servidor usam: cabeçalhos, limite de tamanho e limite de repetição.
   Rota nova: use lerAte() para ler o corpo e dentroDoLimite() antes de qualquer trabalho caro. */

// Vale para o site inteiro. O gerar-cabecalhos.mjs copia para o _headers, que a Cloudflare aplica só aos arquivos;
// nas respostas feitas pelo servidor quem aplica é o proteger(), abaixo.
export const CABECALHOS = {
  'Strict-Transport-Security': 'max-age=63072000; includeSubDomains',
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'SAMEORIGIN',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Cross-Origin-Opener-Policy': 'same-origin',
  'Cross-Origin-Resource-Policy': 'same-site',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=(), serial=(), bluetooth=(), browsing-topics=()',
};

/* Completa a resposta de uma API. O que a rota já definiu fica como está. */
export function proteger(resposta) {
  const r = new Response(resposta.body, resposta);
  const padrao = { ...CABECALHOS, 'Content-Security-Policy': "default-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'", 'Cache-Control': 'no-store' };
  for (const [nome, valor] of Object.entries(padrao)) if (!r.headers.has(nome)) r.headers.set(nome, valor);
  return r;
}

/* Lê o corpo e para assim que passar de `max` bytes. Devolvem null se passou (responda 413). */
export async function lerBytesAte(request, max) {
  if (Number(request.headers.get('Content-Length')) > max) return null;
  if (!request.body) return new Uint8Array();
  const leitor = request.body.getReader();
  const partes = [];
  let total = 0;
  for (;;) {
    const { done, value } = await leitor.read();
    if (done) break;
    total += value.byteLength;
    if (total > max) { await leitor.cancel().catch(() => {}); return null; }
    partes.push(value);
  }
  return new Uint8Array(await new Blob(partes).arrayBuffer());
}
export async function lerAte(request, max) {
  const bytes = await lerBytesAte(request, max);
  return bytes && new TextDecoder().decode(bytes);
}

/* true se ainda cabe no limite do minuto. `limitador` é uma ligação "ratelimits" do wrangler.jsonc; `peso` conta como
   mais de um pedido. O IP só serve de chave na memória do limitador: não vai para o banco nem para os registros.
   Se o limitador não existir ou falhar, deixa passar. Serve para as demonstrações; rota de pagamento deve recusar
   nesse caso (falhaPassa = false). */
export async function dentroDoLimite(limitador, request, rota, { peso = 1, falhaPassa = true } = {}) {
  if (!limitador) return falhaPassa;
  try {
    const ip = request.headers.get('CF-Connecting-IP') || 'sem-ip';
    return (await limitador.limit({ key: `${rota}:${ip}`, delta: peso })).success;
  } catch (e) {
    console.error('limite', rota, e && e.name);
    return falhaPassa;
  }
}
