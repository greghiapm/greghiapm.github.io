/* Fotos enviadas por quem cuida do site, em modo de demonstração: tudo fica no IndexedDB deste navegador.
   Cada foto é um registro com o mesmo contrato do modo cliente:
     { id, propertyId, key, order, isCover, caption, ambiente, width, height, bytes, criadaEm }
     key: onde o arquivo está guardado ("<propertyId>/<id>"). Aqui os arquivos vão no próprio registro (grande e mini);
          no modo cliente, a mesma key aponta para o armazenamento daquele cliente.
     url e urlMini: endereços para mostrar na tela, criados ao carregar. Nunca são gravados.
   Cada item com fotos tem exatamente uma capa (isCover), e order começa em 0, sem buracos.
   Uso: const M = Midia.criar({ banco: 'nome-do-banco', ambientes: [...] }); */
window.Midia = (() => {
  'use strict';
  const MAX_BYTES = 15 * 1024 * 1024, MAX_PIXELS = 64e6, MAX_LEGENDA = 80;
  const LADO_GRANDE = 1600, LADO_MINI = 480;

  /* ---------- edição da lista (sem tela e sem banco) ---------- */
  function mover(fotos, id, destino) {
    const de = fotos.findIndex((f) => f.id === id);
    if (de < 0 || destino < 0 || destino >= fotos.length) return fotos;
    const nova = [...fotos]; nova.splice(destino, 0, nova.splice(de, 1)[0]);
    return nova;
  }
  const capaDe = (fotos) => (fotos.find((f) => f.isCover) || fotos[0] || {}).id || null;
  // deixa exatamente uma capa: a pedida, se existir; senão a atual; senão a primeira
  function comCapa(fotos, id) {
    const capa = fotos.some((f) => f.id === id) ? id : capaDe(fotos);
    return fotos.map((f) => ({ ...f, isCover: f.id === capa }));
  }
  const capaPrimeiro = (fotos) => [...fotos.filter((f) => f.isCover), ...fotos.filter((f) => !f.isCover)];
  // o que vai para o banco: só os campos conhecidos, na ordem da lista
  const paraGravar = (propertyId, fotos, ambientes = []) => comCapa(fotos).map((f, order) => ({
    id: f.id, propertyId, key: `${propertyId}/${f.id}`, order, isCover: f.isCover,
    caption: String(f.caption || '').trim().slice(0, MAX_LEGENDA), ambiente: ambientes.includes(f.ambiente) ? f.ambiente : '',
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
      return comEnderecos({ id: crypto.randomUUID(), ambiente: '', caption: '', width: c.width, height: c.height, criadaEm: new Date().toISOString(), grande, mini });
    } finally { bmp.close(); }
  }
  const comEnderecos = (f) => ({ ...f, url: URL.createObjectURL(f.grande), urlMini: URL.createObjectURL(f.mini) });
  const soltar = (fotos) => fotos.forEach((f) => { URL.revokeObjectURL(f.url); URL.revokeObjectURL(f.urlMini); });

  /* ---------- banco ---------- */
  function criar({ banco: nome, ambientes = [], maxFotos = 12 }) {
    const cache = new Map(); // propertyId -> fotos em ordem, com os endereços blob:
    const proprias = (id) => cache.get(id) || [];
    let banco = null, disponivel = false;
    const abrir = () => banco || (banco = new Promise((ok, falha) => {
      const r = indexedDB.open(nome, 1);
      r.onupgradeneeded = () => r.result.createObjectStore('fotos', { keyPath: 'id' }).createIndex('propertyId', 'propertyId');
      r.onsuccess = () => { r.result.onversionchange = () => { r.result.close(); banco = null; }; ok(r.result); };
      r.onerror = () => falha(r.error);
    }).catch((e) => { banco = null; throw e; }));

    // capasAntigas: { propertyId: id da foto }, de quando a capa ficava no cadastro do imóvel (coverId)
    async function carregar(capasAntigas = {}) {
      try {
        const bd = await abrir();
        const todas = await new Promise((ok, falha) => { const r = bd.transaction('fotos').objectStore('fotos').getAll(); r.onsuccess = () => ok(r.result); r.onerror = () => falha(r.error); });
        for (const fs of cache.values()) soltar(fs);
        cache.clear();
        for (const f of todas.sort((a, b) => a.order - b.order)) cache.set(f.propertyId, [...proprias(f.propertyId), comEnderecos(f)]);
        for (const [id, fs] of cache) cache.set(id, comCapa(fs, fs.some((f) => f.isCover) ? null : capasAntigas[id]));
        disponivel = true;
      } catch (e) { disponivel = false; }
      return disponivel;
    }
    /* Troca as fotos de um item de uma vez: ou grava tudo, ou nada muda. */
    async function gravar(propertyId, fotos) {
      const bd = await abrir(), registros = paraGravar(propertyId, fotos, ambientes);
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
    return { proprias, carregar, gravar, ambientes, maxFotos, get disponivel() { return disponivel; } };
  }

  return { criar, mover, capaDe, comCapa, capaPrimeiro, paraGravar, tipoDaImagem, preparar, soltar, MAX_LEGENDA };
})();
