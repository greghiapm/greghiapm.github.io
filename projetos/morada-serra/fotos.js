/* Morada Serra: fotos dos imóveis.
   - Imóveis de exemplo: fotos da pasta fotos/ (créditos em ../comum/creditos.html).
   - Fotos enviadas pelo corretor: ../comum/midia.js. As duas origens nunca se misturam: com foto própria, as de exemplo saem. */
window.MoradaFotos = (() => {
  'use strict';
  const M = window.Midia;
  const guarda = M.criar({ banco: 'morada-fotos', ambientes: ['Fachada', 'Sala', 'Cozinha', 'Quarto', 'Banheiro', 'Varanda', 'Área externa', 'Garagem', 'Planta'] });
  function hashStr(s) { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
  const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  /* ---------- fotos de exemplo ---------- */
  // [nome, prefixo do arquivo, quantas fotos existem]
  const AMB = [['Fachada', null, 0], ['Sala de estar', 'sala', 7], ['Cozinha', 'cozinha', 6], ['Quarto', 'quarto', 6], ['Banheiro', 'banheiro', 3], ['Varanda', 'varanda', 4]];
  const temExemplo = (im) => /^MS-1(0[1-9]|1\d|2[0-4])$/.test(im.id);
  function exemplos(im) {
    if (!temExemplo(im)) return [];
    const num = parseInt(im.id.slice(3), 10);
    return AMB.filter((a) => a[0] !== 'Varanda' || im.area >= 50).map(([rotulo, pre, total]) => {
      const url = `fotos/${pre ? `${pre}-${num % total + 1}` : im.id}.webp`;
      return { rotulo, url, urlMini: url, width: 720, height: 468 };
    });
  }

  /* ---------- lista e HTML ---------- */
  const rotuloDe = (f) => [f.ambiente, f.caption].filter(Boolean).join(': ') || 'Foto';
  // capa primeiro, depois a ordem escolhida
  function lista(im) {
    const p = guarda.proprias(im.id);
    return p.length ? M.capaPrimeiro(p).map((f) => ({ ...f, rotulo: rotuloDe(f) })) : exemplos(im);
  }
  const SEM_FOTO = '<span class="sem-foto">Sem fotos</span>';
  function foto(im, k = 0, { rotulo = false, grande = false, prioridade = false } = {}) {
    const f = lista(im)[k];
    if (!f) return SEM_FOTO;
    // foto em pé aparece inteira na galeria, sem cortar
    return `<img src="${esc(grande ? f.url : f.urlMini)}" width="${+f.width}" height="${+f.height}"${grande && f.width < f.height ? ' class="em-pe"' : ''} ${prioridade ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async" alt="${rotulo ? esc(`${f.rotulo}, ${im.titulo}`) : ''}">`;
  }

  return { ...M, guarda, foto, lista, temExemplo, hashStr };
})();
