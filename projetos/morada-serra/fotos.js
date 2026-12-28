/* Morada Serra: fotos dos imóveis de exemplo. Créditos em ../comum/creditos.html */
window.MoradaFotos = (() => {
  function hashStr(s) { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
  const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  // [nome, prefixo do arquivo, quantas fotos existem]
  const AMB = [['Fachada', null, 0], ['Sala de estar', 'sala', 7], ['Cozinha', 'cozinha', 6], ['Quarto', 'quarto', 6], ['Banheiro', 'banheiro', 3], ['Varanda', 'varanda', 4]];
  // imóvel cadastrado pelo painel não tem foto própria: usa a de um imóvel do mesmo tipo
  const POR_TIPO = { apartamento: 'MS-119', casa: 'MS-102', sobrado: 'MS-114', studio: 'MS-115', cobertura: 'MS-116', 'chalé': 'MS-110' };
  function legendas(im) { return AMB.filter((a, i) => !(i === 5 && im.area < 50)).slice(0, 5).map((a) => a[0]); }
  function foto(im, k = 0, comRotulo = false) {
    const nomes = legendas(im);
    const nome = nomes[k % nomes.length];
    const [, pre, total] = AMB.find((a) => a[0] === nome);
    const num = parseInt(String(im.id).replace(/\D/g, ''), 10) || hashStr(im.id);
    const arq = pre ? `${pre}-${num % total + 1}` : (/^MS-1(0[1-9]|1\d|2[0-4])$/.test(im.id) ? im.id : POR_TIPO[im.tipo] || 'MS-102');
    return `<img src="fotos/${arq}.webp" width="720" height="468" loading="lazy" decoding="async" alt="${comRotulo ? esc(`${nome} do imóvel ${im.titulo}`) : ''}">`;
  }
  return { foto, legendas, hashStr };
})();
