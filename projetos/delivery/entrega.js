/* Brasa & Massa: entrega ao vivo (demonstração).
   1. mapa com entregador simulado; 2. avisos de WhatsApp simulados; 3. ligação entre dois aparelhos.
   Sem o servidor (servidor/pizzaria.js), 1 e 2 funcionam igual e o botão da ligação não aparece. */
window.BrasaEntrega = (() => {
  'use strict';
  const $ = (s) => document.querySelector(s);
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const STATUS = ['recebido', 'preparo', 'saiu', 'entregue'];
  let app = null; // funções do brasa.js

  /* ---------- mapa ---------- */
  const TRAJETO_MS = 90000; // o trajeto inteiro cabe em 1 min 30 s para dar para ver na demonstração
  const LOJA = [120, 180];
  // caminho pelas ruas do mapa, da loja até cada bairro
  const ROTAS = {
    centro: [[200, 180], [200, 250]],
    aurora: [[120, 110], [200, 110], [200, 40]],
    operaria: [[40, 180], [40, 250]],
    palmeiras: [[200, 180], [200, 110], [360, 110]],
    lago: [[280, 180], [280, 250], [440, 250]],
    belavista: [[200, 180], [200, 110], [280, 110], [280, 40], [360, 40]],
    serra: [[280, 180], [280, 110], [440, 110], [440, 40]],
  };
  const rotaDe = (p) => [LOJA, ...(ROTAS[app.bairroId(p)] || ROTAS.centro)];
  const dist = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
  const comprimento = (r) => r.slice(1).reduce((s, q, i) => s + dist(r[i], q), 0);
  // ponto e trecho já percorrido, para f de 0 a 1
  function andar(rota, f) {
    let falta = comprimento(rota) * f;
    const feito = [rota[0]];
    for (let i = 1; i < rota.length; i++) {
      const d = dist(rota[i - 1], rota[i]);
      if (falta <= d) {
        const k = falta / d;
        const x = [0, 1].map((e) => +(rota[i - 1][e] + (rota[i][e] - rota[i - 1][e]) * k).toFixed(1));
        return { em: x, feito: [...feito, x] };
      }
      falta -= d; feito.push(rota[i]);
    }
    return { em: rota.at(-1), feito };
  }
  const pts = (r) => r.map((x) => x.join(',')).join(' ');
  function progresso(p) {
    const h = p.historico.find((x) => x.status === 'saiu');
    return h ? Math.min(1, Math.max(0, (app.agora() - new Date(h.em)) / TRAJETO_MS)) : 0;
  }
  function textoMapa(rota, f) {
    if (f >= 1) return 'O entregador chegou ao endereço.';
    const km = comprimento(rota) / 100 * (1 - f);
    const min = Math.max(1, Math.ceil(km * 3));
    return `A caminho: ${km.toFixed(1).replace('.', ',')} km, cerca de ${min} min`;
  }
  function htmlMapa(p) {
    const rota = rotaDe(p); const f = progresso(p); const { em, feito } = andar(rota, f);
    const casa = rota.at(-1);
    const direita = casa[0] > 240;
    const ruas = [40, 120, 200, 280, 360, 440].map((x) => `M${x} -10V310`).join('') + [40, 110, 180, 250].map((y) => `M-10 ${y}H490`).join('');
    return `<section class="cartao-info mapa" aria-labelledby="hMapa"><h2 id="hMapa">Entregador a caminho</h2>
      <svg viewBox="0 0 480 290" role="img" aria-label="Mapa ilustrativo com o trajeto da Brasa &amp; Massa até ${esc(p.entrega.bairro)}">
        <rect class="mapa-parque" x="128" y="118" width="64" height="54" rx="8"/><rect class="mapa-lago" x="368" y="188" width="64" height="54" rx="24"/><rect class="mapa-parque" x="48" y="48" width="64" height="54" rx="8"/>
        <path class="mapa-rua" d="${ruas}"/>
        <polyline class="mapa-rota" points="${pts(rota)}"/><polyline class="mapa-feito" id="mapaFeito" points="${pts(feito)}"/>
        <circle class="mapa-ponto" cx="${LOJA[0]}" cy="${LOJA[1]}" r="9"/><text class="mapa-txt" x="${LOJA[0]}" y="${LOJA[1] + 30}" text-anchor="middle">Restaurante</text>
        <circle class="mapa-casa" cx="${casa[0]}" cy="${casa[1]}" r="11"/><text class="mapa-txt" x="${direita ? casa[0] + 20 : Math.max(10, casa[0] - 20)}" y="${casa[1] < 60 ? casa[1] - 18 : casa[1] + 32}" text-anchor="${direita ? 'end' : 'start'}">${esc(p.entrega.bairro)}</text>
        <g class="mapa-moto" id="mapaMoto" transform="translate(${em.join(' ')})"><circle r="16"/><path d="M-8 5a3 3 0 1 0 .1 0M8 5a3 3 0 1 0 .1 0M-5 6h7l4-9h-4M6-3l2 7M-9 1h7l2 5"/></g>
      </svg>
      <p class="mapa-status" id="mapaStatus">${textoMapa(rota, f)}</p>
      <p class="simulado">Simulação: mapa ilustrativo, sem GPS, e trajeto acelerado para caber em 1 minuto e meio.</p></section>`;
  }
  function moverMapa() {
    const moto = $('#mapaMoto'); if (!moto || document.hidden) return;
    const p = app.pedidoAtual(); if (!p) return;
    const rota = rotaDe(p); const f = progresso(p); const { em, feito } = andar(rota, f);
    moto.style.transform = `translate(${em[0]}px, ${em[1]}px)`;
    $('#mapaFeito').setAttribute('points', pts(feito));
    const t = textoMapa(rota, f); if ($('#mapaStatus').textContent !== t) $('#mapaStatus').textContent = t;
  }

  /* ---------- avisos de WhatsApp (simulados) ---------- */
  function aviso(p, status) {
    const ret = p.entrega.tipo === 'retirada';
    const nome = p.meu ? p.cliente.nome.split(/\s+/)[0] : '';
    const h = (v) => app.hora(new Date(v));
    return {
      recebido: `Olá${nome ? ', ' + nome : ''}! Recebemos o pedido ${p.id}. Previsão: entre ${h(p.previsaoMin)} e ${h(p.previsaoMax)}.`,
      preparo: `Seu pedido ${p.id} entrou em preparo.`,
      saiu: ret ? `Seu pedido ${p.id} está pronto! Retire no balcão: Rua das Brasas, 120, Centro.` : `Seu pedido ${p.id} saiu para entrega. Acompanhe o entregador no mapa.`,
      entregue: ret ? 'Pedido retirado. Bom apetite!' : 'Pedido entregue. Bom apetite!',
    }[status];
  }
  function htmlAvisos(p) {
    return `<section class="cartao-info" aria-labelledby="hAvisos"><h2 id="hAvisos">Avisos no WhatsApp</h2>
      <ol class="zap">${p.historico.map((x) => `<li>${esc(aviso(p, x.status))}<time datetime="${esc(x.em)}">${app.hora(new Date(x.em))}</time></li>`).join('')}</ol>
      <p class="simulado">Simulação: nenhuma mensagem é enviada. É assim que o cliente seria avisado a cada etapa.</p></section>`;
  }
  function htmlAcomp(p) {
    const mapa = p.status === 'saiu' && p.entrega.tipo === 'entrega';
    return `<div class="acomp-extra${mapa ? '' : ' so-avisos'}">${mapa ? htmlMapa(p) : ''}${htmlAvisos(p)}</div>`;
  }

  /* ---------- ligação entre aparelhos ---------- */
  const API = '/api/pizzaria';
  const RE_SALA = /^[A-HJ-NP-Z2-9]{8}$/;
  const ESPERA = 3000; const ESPERA_MAX = 30000;
  let servidor = false; let falha = false; let espera = ESPERA; let relogio = null; let ocupado = false; let denovo = false;
  const sala = () => { const s = app.ler('sala', null); return s && RE_SALA.test(s.codigo) && s.expiraEm > Date.now() ? s : null; };
  // id de 5 dígitos: não coincide com os pedidos de exemplo nem, na prática, com os do outro aparelho
  const novoId = () => 'BM-' + (10000 + crypto.getRandomValues(new Uint32Array(1))[0] % 90000);

  async function chamar(caminho, metodo = 'GET', corpo) {
    const r = await fetch(API + caminho, {
      method: metodo, cache: 'no-store', keepalive: metodo !== 'GET', signal: AbortSignal.timeout(8000),
      headers: corpo ? { 'Content-Type': 'application/json' } : undefined, body: corpo ? JSON.stringify(corpo) : undefined,
    });
    if (!r.ok) { const e = new Error('http ' + r.status); e.status = r.status; throw e; }
    return r.json();
  }
  // só códigos do cardápio, valores e horários; nome, telefone, endereço e observação ficam no aparelho
  function paraServidor(p) {
    return {
      itens: p.itens.map((i) => ({ itemId: i.itemId, qtd: i.qtd, tam: i.esc.tam || '', metade: i.esc.metade || '', sel: i.esc.sel || {} })),
      tipo: p.entrega.tipo, bairro: p.entrega.tipo === 'entrega' ? app.bairroId(p) : '', cupom: p.cupom || '',
      pag: p.pagamento.forma, troco: p.pagamento.troco ?? null,
      criadoEm: Date.parse(p.criadoEm), agenda: p.agendadoPara ? Date.parse(p.agendadoPara) : null,
      etapa: STATUS.indexOf(p.status), em: p.historico.map((h) => Date.parse(h.em)),
    };
  }
  const historicoDe = (em) => em.map((t, i) => ({ status: STATUS[i], em: new Date(t).toISOString() }));

  function agendar() {
    clearTimeout(relogio); relogio = null;
    if (sala() && !document.hidden) relogio = setTimeout(sincronizar, espera);
  }
  async function sincronizar() {
    const s = sala();
    if (!s) { if (app.ler('sala', null)) desligar('A ligação entre os aparelhos expirou.'); return; }
    if (ocupado) { denovo = true; return; }
    ocupado = true; denovo = false;
    try {
      // primeiro envia o que é novo aqui, para o pedido sair mesmo se o WhatsApp abrir por cima
      const enviados = app.ler('salaEnviados', {});
      for (const p of app.pedidos().filter((x) => x.sala === s.codigo)) {
        const etapa = STATUS.indexOf(p.status);
        if ((enviados[p.id] ?? -1) >= etapa) continue;
        try { await chamar(`/salas/${s.codigo}/pedidos/${p.id}`, 'PUT', paraServidor(p)); }
        catch (e) { if (e.status !== 400 && e.status !== 413) throw e; } // recusado de vez: não insiste
        enviados[p.id] = etapa;
        if (sala()?.codigo === s.codigo) app.gravar('salaEnviados', enviados);
      }
      const r = await chamar(`/salas/${s.codigo}`);
      if (sala()?.codigo !== s.codigo) return;
      receber(r.pedidos, s.codigo);
      espera = ESPERA; situacao(false);
    } catch (e) {
      if (e.status === 404 && sala()?.codigo === s.codigo) { desligar('A ligação entre os aparelhos expirou.'); return; }
      espera = Math.min(ESPERA_MAX, espera * 2); situacao(true);
    } finally {
      ocupado = false;
      if (denovo) sincronizar(); else agendar();
    }
  }
  function receber(remotos, codigo) {
    const lista = app.pedidos(); let mudou = false;
    for (const r of remotos) {
      const p = lista.find((x) => x.id === r.id);
      if (!p) {
        const novo = app.reconstruir(r.id, r.dados);
        if (!novo) continue;
        lista.push({ ...novo, sala: codigo, remoto: true, status: STATUS[r.etapa], historico: historicoDe(r.em) }); mudou = true;
      } else if (p.sala === codigo && r.etapa > STATUS.indexOf(p.status)) {
        p.status = STATUS[r.etapa]; p.historico = historicoDe(r.em); mudou = true;
      }
    }
    if (mudou && app.salvarPedidos(lista)) app.atualizarTela();
  }

  function situacao(f) { if (f !== falha) { falha = f; mostrarFaixa(); } }
  function mostrarFaixa() {
    const s = sala(); const el = $('#avisoSala');
    el.hidden = !s;
    el.classList.toggle('falha', falha);
    $('#salaTexto').textContent = falha ? 'Sem conexão com o outro aparelho. Tudo segue salvo aqui e tentamos de novo.' : 'Pedidos ligados a outro aparelho.';
    document.querySelectorAll('[data-ligar]').forEach((b) => { b.hidden = !servidor && !s; });
  }
  function entrar(codigo, expiraEm) {
    app.gravar('sala', { codigo, expiraEm }); app.gravar('salaEnviados', {});
    // pedidos em andamento feitos aqui também aparecem no outro aparelho
    const lista = app.pedidos();
    for (const p of lista) if (p.meu && p.status !== 'entregue' && /^BM-\d{5}$/.test(p.id)) p.sala = codigo;
    app.salvarPedidos(lista);
    falha = false; espera = ESPERA; mostrarFaixa(); sincronizar();
  }
  function desligar(msg) {
    clearTimeout(relogio);
    for (const k of ['sala', 'salaEnviados']) app.apagar(k);
    falha = false; mostrarFaixa(); if (msg) app.toast(msg);
  }
  async function abrirLigacao(destino) {
    try {
      if (!sala()) { const r = await chamar('/salas', 'POST'); entrar(r.codigo, r.expiraEm); }
    } catch (e) { app.toast('A ligação entre aparelhos está fora do ar agora. O modelo continua funcionando neste navegador.'); return; }
    const u = new URL(location.pathname, location.origin);
    u.searchParams.set('sala', sala().codigo);
    if (destino === 'painel') u.searchParams.set('abrir', 'painel');
    $('#salaInstrucao').textContent = destino === 'painel'
      ? 'Leia o código com a câmera de outro aparelho para abrir o painel do restaurante nele. Avance a etapa por lá e veja mudar aqui.'
      : 'Leia o código com a câmera do celular e faça um pedido por lá. Ele aparece aqui no painel em poucos segundos.';
    $('#salaLink').textContent = u.href; $('#salaLink').href = u.href;
    $('#salaQr').innerHTML = '';
    $('#dlgSala').showModal();
    try {
      const { default: qrcode } = await import('./qrcode.mjs');
      const q = qrcode(0, 'M'); q.addData(u.href); q.make();
      const n = q.getModuleCount(); let d = '';
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) d += `M${x + 4} ${y + 4}h1v1h-1z`;
      $('#salaQr').innerHTML = `<svg viewBox="0 0 ${n + 8} ${n + 8}" role="img" aria-label="QR code com o endereço abaixo" shape-rendering="crispEdges"><path d="${d}" fill="#000"/></svg>`;
    } catch (e) { /* sem QR: o endereço continua visível */ }
  }

  function iniciar(a) {
    app = a;
    setInterval(moverMapa, 1000);
    document.addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.ligar) abrirLigacao(b.dataset.ligar);
      else if (b.id === 'btnDesligar') desligar('Aparelhos desligados.');
      else if (b.id === 'btnCopiarSala' && navigator.clipboard) navigator.clipboard.writeText($('#salaLink').href).then(() => app.toast('Endereço copiado.'), () => app.toast('Não foi possível copiar o endereço.'));
    });
    document.addEventListener('visibilitychange', () => { if (!document.hidden) sincronizar(); else clearTimeout(relogio); });
    window.addEventListener('storage', (e) => { if (e.key === 'brasa-sala') { mostrarFaixa(); agendar(); } });
    // veio pelo QR code
    const q = new URLSearchParams(location.search); const c = q.get('sala'); const abrir = q.get('abrir');
    if (c) {
      q.delete('sala'); q.delete('abrir');
      history.replaceState(null, '', location.pathname + (q.size ? '?' + q : '') + location.hash);
      if (RE_SALA.test(c)) chamar(`/salas/${c}`).then((r) => { entrar(c, r.expiraEm); app.toast('Aparelhos ligados.'); if (abrir === 'painel') app.mostrar('vPainel'); },
        (e) => app.toast(e.status === 404 ? 'Este código expirou. Gere outro no primeiro aparelho.' : 'Não foi possível ligar os aparelhos agora.'));
    } else if (sala()) sincronizar();
    mostrarFaixa();
    chamar('').then((r) => { servidor = r.ok === true; mostrarFaixa(); }, () => { /* sem servidor: botão não aparece */ });
  }
  return { iniciar, htmlAcomp, moverMapa, aviso, novoId, salaAtual: () => sala()?.codigo, enviar: () => { if (sala()) sincronizar(); }, faixa: mostrarFaixa };
})();
