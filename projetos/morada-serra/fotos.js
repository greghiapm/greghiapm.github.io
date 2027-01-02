/* Morada Serra: fotos dos imóveis.
   - Imóveis de exemplo: fotos da pasta fotos/ (créditos em ../comum/creditos.html).
   - Fotos enviadas pelo corretor: ficam no IndexedDB deste navegador, uma por registro:
     { id, propertyId, origem: 'corretor', order, ambiente, caption, width, height, bytes, criadaEm, grande, mini }
     A capa fica no imóvel (coverId). As duas origens nunca se misturam: com foto própria, as de exemplo saem. */
window.MoradaFotos = (() => {
  'use strict';
  const MAX_FOTOS = 12, MAX_BYTES = 15 * 1024 * 1024, MAX_PIXELS = 64e6, MAX_LEGENDA = 80;
  const LADO_GRANDE = 1600, LADO_MINI = 480;
  const AMBIENTES = ['Fachada', 'Sala', 'Cozinha', 'Quarto', 'Banheiro', 'Varanda', 'Área externa', 'Garagem', 'Planta'];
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
      const src = `fotos/${pre ? `${pre}-${num % total + 1}` : im.id}.webp`;
      return { origem: 'demo', rotulo, src, srcMini: src, width: 720, height: 468 };
    });
  }

  /* ---------- lista e HTML ---------- */
  const cache = new Map(); // propertyId -> fotos do corretor, em ordem, com os endereços blob:
  const rotuloDe = (f) => [f.ambiente, f.caption].filter(Boolean).join(': ') || 'Foto';
  const proprias = (id) => cache.get(id) || [];
  // capa primeiro, depois a ordem escolhida
  function comCapa(fotos, coverId) {
    const capa = fotos.find((f) => f.id === coverId);
    return capa ? [capa, ...fotos.filter((f) => f !== capa)] : fotos;
  }
  function lista(im) {
    const p = proprias(im.id);
    return p.length ? comCapa(p, im.coverId).map((f) => ({ ...f, rotulo: rotuloDe(f) })) : exemplos(im);
  }
  const SEM_FOTO = '<span class="sem-foto">Sem fotos</span>';
  function foto(im, k = 0, { rotulo = false, grande = false, prioridade = false } = {}) {
    const f = lista(im)[k];
    if (!f) return SEM_FOTO;
    // foto em pé aparece inteira na galeria, sem cortar
    return `<img src="${esc(grande ? f.src : f.srcMini)}" width="${+f.width}" height="${+f.height}"${grande && f.width < f.height ? ' class="em-pe"' : ''} ${prioridade ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async" alt="${rotulo ? esc(`${f.rotulo}, ${im.titulo}`) : ''}">`;
  }

  /* ---------- edição da lista (sem tela e sem banco) ---------- */
  function mover(fotos, id, destino) {
    const de = fotos.findIndex((f) => f.id === id);
    if (de < 0 || destino < 0 || destino >= fotos.length) return fotos;
    const nova = [...fotos]; nova.splice(destino, 0, nova.splice(de, 1)[0]);
    return nova;
  }
  // sem capa válida, a primeira foto assume
  const capaValida = (fotos, coverId) => fotos.some((f) => f.id === coverId) ? coverId : (fotos[0] ? fotos[0].id : null);
  // o que vai para o banco: só os campos conhecidos, na ordem da lista
  const paraGravar = (propertyId, fotos) => fotos.map((f, order) => ({
    id: f.id, propertyId, origem: 'corretor', order, ambiente: AMBIENTES.includes(f.ambiente) ? f.ambiente : '', caption: String(f.caption || '').trim().slice(0, MAX_LEGENDA),
    width: f.width, height: f.height, bytes: f.grande.size + f.mini.size, criadaEm: f.criadaEm, grande: f.grande, mini: f.mini,
  }));

  /* ---------- preparo do arquivo ---------- */
  // tipo pelo conteúdo, não pelo nome
  function tipoDaImagem(b) {
    const em = (i, ...x) => x.every((v, k) => b[i + k] === v);
    if (em(0, 0xff, 0xd8, 0xff)) return 'jpg';
    if (em(0, 0x89, 0x50, 0x4e, 0x47)) return 'png';
    if (em(0, 0x52, 0x49, 0x46, 0x46) && em(8, 0x57, 0x45, 0x42, 0x50)) return 'webp';
    return null;
  }
  function reduzir(bmp, lado) {
    const e = Math.min(1, lado / Math.max(bmp.width, bmp.height));
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(bmp.width * e)); c.height = Math.max(1, Math.round(bmp.height * e));
    const x = c.getContext('2d');
    x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); // PNG transparente não fica preto
    x.imageSmoothingQuality = 'high'; x.drawImage(bmp, 0, 0, c.width, c.height);
    return c;
  }
  const gerarBlob = (c, tipo, q) => new Promise((ok) => c.toBlob(ok, tipo, q));
  async function comprimir(c) {
    let b = await gerarBlob(c, 'image/webp', .8);
    if (!b || b.type !== 'image/webp') b = await gerarBlob(c, 'image/jpeg', .82); // navegador que não gera WebP
    if (!b) throw new Error('não foi possível preparar a imagem.');
    return b;
  }
  /* Arquivo -> foto pronta. Redesenhar também descarta os dados da câmera, inclusive a localização. */
  async function preparar(arquivo) {
    if (arquivo.size > MAX_BYTES) throw new Error('passa de 15 MB.');
    if (!tipoDaImagem(new Uint8Array(await arquivo.slice(0, 12).arrayBuffer()))) throw new Error('use JPG, PNG ou WebP.');
    let bmp;
    try { bmp = await createImageBitmap(arquivo); } catch (e) { throw new Error('o arquivo está danificado.'); }
    try {
      if (bmp.width * bmp.height > MAX_PIXELS) throw new Error('a imagem é grande demais.');
      const c = reduzir(bmp, LADO_GRANDE), grande = await comprimir(c), mini = await comprimir(reduzir(bmp, LADO_MINI));
      return comEnderecos({ id: crypto.randomUUID(), origem: 'corretor', ambiente: '', caption: '', width: c.width, height: c.height, criadaEm: new Date().toISOString(), grande, mini });
    } finally { bmp.close(); }
  }
  const comEnderecos = (f) => ({ ...f, src: URL.createObjectURL(f.grande), srcMini: URL.createObjectURL(f.mini) });
  const soltar = (fotos) => fotos.forEach((f) => { URL.revokeObjectURL(f.src); URL.revokeObjectURL(f.srcMini); });

  /* ---------- banco ---------- */
  let banco = null;
  const abrir = () => banco || (banco = new Promise((ok, falha) => {
    const r = indexedDB.open('morada-fotos', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('fotos', { keyPath: 'id' }).createIndex('propertyId', 'propertyId');
    r.onsuccess = () => { r.result.onversionchange = () => { r.result.close(); banco = null; }; ok(r.result); };
    r.onerror = () => falha(r.error);
  }).catch((e) => { banco = null; throw e; }));

  let disponivel = false;
  async function carregar() {
    try {
      const bd = await abrir();
      const todas = await new Promise((ok, falha) => { const r = bd.transaction('fotos').objectStore('fotos').getAll(); r.onsuccess = () => ok(r.result); r.onerror = () => falha(r.error); });
      for (const fs of cache.values()) soltar(fs);
      cache.clear();
      for (const f of todas.sort((a, b) => a.order - b.order)) cache.set(f.propertyId, [...proprias(f.propertyId), comEnderecos(f)]);
      disponivel = true;
    } catch (e) { disponivel = false; }
    return disponivel;
  }
  /* Troca as fotos de um imóvel de uma vez: ou grava tudo, ou nada muda. */
  async function gravar(propertyId, fotos) {
    const bd = await abrir(), registros = paraGravar(propertyId, fotos);
    await new Promise((ok, falha) => {
      const t = bd.transaction('fotos', 'readwrite'), s = t.objectStore('fotos');
      t.oncomplete = ok; t.onabort = t.onerror = () => falha(t.error || new Error('gravação interrompida'));
      const r = s.index('propertyId').getAllKeys(propertyId);
      r.onsuccess = () => {
        const ficam = new Set(registros.map((f) => f.id));
        try { r.result.filter((id) => !ficam.has(id)).forEach((id) => s.delete(id)); registros.forEach((f) => s.put(f)); }
        catch (e) { falha(e); t.abort(); }
      };
    });
    const antigas = proprias(propertyId);
    if (registros.length) cache.set(propertyId, registros.map(comEnderecos)); else cache.delete(propertyId);
    soltar(antigas);
  }

  return { foto, lista, proprias, temExemplo, hashStr, mover, capaValida, paraGravar, tipoDaImagem, preparar, soltar, carregar, gravar, rotuloDe, AMBIENTES, MAX_FOTOS, MAX_LEGENDA, get disponivel() { return disponivel; } };
})();
