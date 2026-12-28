/* Grão Norte — topo, vitrine, produto e carrinho */
(function () {
  'use strict';
  const G = window.GN, D = window.GN_DADOS, esc = G.esc, $ = G.$, $$ = G.$$;

  /* ---------- fotos e marca ---------- */
  G.estrela = (x, y, r, cor) => { let d = ''; for (let i = 0; i < 10; i++) { const a = (Math.PI / 5) * i - Math.PI / 2; const rr = i % 2 ? r * 0.42 : r; d += (i ? 'L' : 'M') + (x + rr * Math.cos(a)).toFixed(1) + ' ' + (y + rr * Math.sin(a)).toFixed(1); } return `<path d="${d}Z" fill="${cor}"/>`; };
  // créditos das fotos em ../comum/creditos.html
  G.fotoProduto = (p, rotulo) => `<img src="fotos/${p.foto || (p.id === 'balanca' ? 'moka' : p.id)}.webp" width="560" height="609" loading="lazy" decoding="async" alt="${esc(rotulo ?? p.nome)}">`;
  G.svgLogo = () => `<svg viewBox="0 0 40 40" aria-hidden="true" width="34" height="34"><circle cx="20" cy="20" r="19" fill="var(--cafe)"/><ellipse cx="20" cy="21" rx="9" ry="12.5" fill="var(--creme)" transform="rotate(20 20 21)"/><path d="M17 10q7 11 0 22" stroke="var(--cafe)" stroke-width="2.4" fill="none" transform="rotate(20 20 21)"/>${G.estrela(31, 9, 5, 'var(--cobre)')}</svg>`;
  G.estrelas = (n) => { const r = Math.round(n * 2) / 2; let s = ''; for (let i = 1; i <= 5; i++) s += i <= r ? '★' : i - 0.5 === r ? '⯪' : '☆'; return `<span class="estrelas" role="img" aria-label="${String(n.toFixed(1)).replace('.', ',')} de 5 estrelas">${s.replace(/⯪/g, '★')}</span>`; };
  G.media = (p) => (p.avaliacoes.length ? p.avaliacoes.reduce((s, a) => s + a.nota, 0) / p.avaliacoes.length : 0);
  const TORRA = { clara: 'Torra clara', media: 'Torra média', escura: 'Torra escura' };
  G.TORRA = TORRA;
  G.rotMoagem = (id) => (D.moagens.find((m) => m.id === id) || { rotulo: '' }).rotulo;

  /* ---------- topo ---------- */
  G.atualizarTopo = () => {
    const u = G.usuario();
    const rota = G.rotaAtual();
    const ativo = (pref) => (pref === '/' ? (rota === '/' || rota.startsWith('/produto')) : rota.startsWith(pref)) ? ' aria-current="page"' : '';
    let h = `<a href="#/"${ativo('/')}>Loja</a><a href="#/clube"${ativo('/clube')}>Clube</a>`;
    if (u) {
      h += `<a href="#/conta"${ativo('/conta')}>${u.admin ? 'Conta' : 'Olá, ' + esc(u.nome.split(' ')[0])}</a>`;
      if (u.admin) h += `<a href="#/admin"${ativo('/admin')}>Painel</a>`;
      h += `<button type="button" class="lnk" data-acao="sair">Sair</button>`;
    } else h += `<a href="#/entrar"${ativo('/entrar')}>Entrar</a>`;
    $('#nav').innerHTML = h;
    G.atualizarContador();
  };
  G.atualizarContador = () => {
    const n = G.carrinho().itens.reduce((s, i) => s + i.qtd, 0);
    const b = $('#contador'); if (b) b.textContent = n;
    const btn = $('#carrinhoBtn'); if (btn) btn.setAttribute('aria-label', `Carrinho, ${n} ${n === 1 ? 'item' : 'itens'}`);
    if ($('#carrinho') && $('#carrinho').open) G.renderCarrinho();
  };

  /* ---------- vitrine ---------- */
  const filtro = (G.filtro = { busca: '', tipos: [], torras: [], regioes: [], disponiveis: false, ordem: 'relevancia' });
  G.estoqueTotal = (p) => p.variantes.reduce((s, v) => s + v.estoque, 0);
  G.filtrar = () => {
    const termo = G.norm(filtro.busca);
    let l = G.produtos().filter((p) => p.ativo);
    if (termo) { const partes = termo.split(/\s+/); l = l.filter((p) => { const alvo = G.norm([p.nome, p.origem, p.processo, p.variedade, p.categoria, (p.notas || []).join(' '), p.descricao, p.tipo === 'cafe' ? 'cafe' : 'acessorio'].join(' ')); return partes.every((t) => alvo.includes(t)); }); }
    if (filtro.tipos.length) l = l.filter((p) => filtro.tipos.includes(p.tipo));
    if (filtro.torras.length) l = l.filter((p) => filtro.torras.includes(p.torra));
    if (filtro.regioes.length) l = l.filter((p) => filtro.regioes.includes(p.regiao));
    if (filtro.disponiveis) l = l.filter((p) => G.estoqueTotal(p) > 0);
    const menor = (p) => Math.min(...p.variantes.map((v) => v.preco));
    const ord = { menor: (a, b) => menor(a) - menor(b), maior: (a, b) => menor(b) - menor(a), pontos: (a, b) => (b.pontos || 0) - (a.pontos || 0), nome: (a, b) => a.nome.localeCompare(b.nome, 'pt-BR') }[filtro.ordem];
    if (ord) l = l.slice().sort(ord);
    return l;
  };
  const chk = (grupo, valor, rotulo, lista) => `<label class="chk"><input type="checkbox" name="${grupo}" value="${valor}" ${lista.includes(valor) ? 'checked' : ''}> ${rotulo}</label>`;
  function vitrine(app) {
    const membro = G.ehMembro();
    app.innerHTML = `
    <section class="hero band"><div class="in">
      <div><h1>Café de origem, torrado toda segunda.</h1>
      <p class="lead">Microlotes de produtores brasileiros, torrados em pequenas levas e enviados em até 48 horas. Escolha o peso, a moagem e receba fresco.</p>
      <div class="acoes"><button class="btn claro" type="button" data-rolar="vitrine">Ver os cafés</button><a href="#/clube">Receber todo mês pelo clube</a></div></div>
      <img class="hero-foto" src="fotos/duas-xicaras.webp" width="1024" height="759" alt="Duas xícaras de café preto sobre uma mesa de madeira" fetchpriority="high">
    </div></section>
    <section class="band" id="vitrine" aria-labelledby="vt"><div class="in">
      <div class="cab-vitrine"><h2 id="vt">Nossos cafés e acessórios</h2>${membro ? '<p class="selo-membro">Você é assinante: preço de membro (−10%) já aplicado nos cafés.</p>' : '<p class="dica">Assinantes do clube pagam 10% a menos em todos os cafés.</p>'}</div>
      <div class="loja">
        <form class="filtros" id="filtros" aria-label="Filtros">
          <div class="campo"><label for="busca">Buscar</label><input id="busca" type="search" placeholder="ex.: chocolate, café lavado, moedor" value="${esc(filtro.busca)}" autocomplete="off"></div>
          <fieldset><legend>Tipo</legend>${chk('tipo', 'cafe', 'Cafés', filtro.tipos)}${chk('tipo', 'acessorio', 'Acessórios', filtro.tipos)}</fieldset>
          <fieldset><legend>Torra</legend>${chk('torra', 'clara', 'Clara', filtro.torras)}${chk('torra', 'media', 'Média', filtro.torras)}${chk('torra', 'escura', 'Escura', filtro.torras)}</fieldset>
          <fieldset><legend>Região</legend>${chk('regiao', 'Sudeste', 'Sudeste', filtro.regioes)}${chk('regiao', 'Nordeste', 'Nordeste', filtro.regioes)}${chk('regiao', 'Norte', 'Norte', filtro.regioes)}</fieldset>
          <label class="chk"><input type="checkbox" id="disp" ${filtro.disponiveis ? 'checked' : ''}> Só com estoque</label>
          <button type="button" class="btn ghost peq" data-acao="limpar-filtros">Limpar filtros</button>
        </form>
        <div>
          <div class="barra"><p id="contagem" aria-live="polite"></p>
            <div class="campo inline"><label for="ordem">Ordenar por</label><select id="ordem">
              ${[['relevancia', 'Destaques'], ['menor', 'Menor preço'], ['maior', 'Maior preço'], ['pontos', 'Pontuação SCA'], ['nome', 'Nome (A–Z)']].map(([v, t]) => `<option value="${v}" ${filtro.ordem === v ? 'selected' : ''}>${t}</option>`).join('')}
            </select></div></div>
          <ul class="grade" id="grade"></ul>
        </div>
      </div>
    </div></section>
    <section class="band faixa-info"><div class="in rotina">
      <h2>Torramos às segundas e despachamos até quarta.</h2>
      <div><p>A data de torra vai impressa no pacote. Pagamos acima do mercado e contamos quem plantou cada lote.</p><p>Escolha a moagem para o seu método ou leve em grão para moer em casa.</p></div>
    </div></section>`;
    const f = $('#filtros');
    $('#filtros').addEventListener('submit', (e) => e.preventDefault());
    $('#busca').addEventListener('input', (e) => { filtro.busca = e.target.value; grade(); });
    f.addEventListener('change', (e) => {
      const t = e.target;
      if (t.id === 'disp') filtro.disponiveis = t.checked;
      else if (t.name) { const mapa = { tipo: 'tipos', torra: 'torras', regiao: 'regioes' }; filtro[mapa[t.name]] = $$(`input[name=${t.name}]:checked`, f).map((i) => i.value); }
      grade();
    });
    $('#ordem').addEventListener('change', (e) => { filtro.ordem = e.target.value; grade(); });
    grade();
  }
  function cartao(p, membro) {
    const menor = Math.min(...p.variantes.map((v) => v.preco));
    const esg = G.estoqueTotal(p) === 0;
    const precoLinha = p.tipo === 'cafe' && membro
      ? `<span class="pr"><s>${G.dinheiro(menor)}</s> ${G.dinheiro(G.precoMembro(menor))}</span><small class="membro">preço de membro</small>`
      : p.tipo === 'cafe'
        ? `<span class="pr-clube"><small>Assinante paga${p.variantes.length > 1 ? ' a partir de' : ''}</small><span class="pr">${G.dinheiro(G.precoMembro(menor))}</span></span><span class="pr-avulso">${G.dinheiro(menor)} sem assinatura</span>`
        : `<span class="pr">${p.variantes.length > 1 ? '<small>a partir de</small> ' : ''}${G.dinheiro(menor)}</span>`;
    return `<li class="card${esg ? ' esgotado' : ''}" data-id="${p.id}"><a href="#/produto/${p.id}" class="card-link">
      <div class="pic">${G.fotoProduto(p, '')}${esg ? '<span class="tag">Esgotado</span>' : ''}</div>
      <span class="meta">${p.tipo === 'cafe' ? esc(p.origem) + ', ' + TORRA[p.torra].toLowerCase() : esc(p.categoria)}</span>
      <b class="nome">${esc(p.nome)}</b>
      ${p.notas ? `<span class="notas">${p.notas.map(esc).join(', ')}</span>` : ''}
      ${precoLinha}</a></li>`;
  }
  function grade() {
    const l = G.filtrar();
    const membro = G.ehMembro();
    $('#contagem').textContent = l.length === 1 ? '1 produto encontrado' : `${l.length} produtos encontrados`;
    $('#grade').innerHTML = l.length ? l.map((p) => cartao(p, membro)).join('') : `<li class="vazio-li"><p><b>Nenhum produto com esses filtros.</b></p><p>Tente outra palavra ou limpe os filtros.</p><button type="button" class="btn ghost peq" data-acao="limpar-filtros">Limpar filtros</button></li>`;
  }
  G.rota(/^\/$/, vitrine);
  G.rota(/^\/loja$/, vitrine);

  /* ---------- página de produto ---------- */
  function paginaProduto(app, m) {
    const p = G.produto(m[1]);
    if (!p || !p.ativo) { app.innerHTML = `<section class="vazio band"><h1>Produto indisponível</h1><p>Este produto não está à venda no momento.</p><a class="btn" href="#/">Ver outros cafés</a></section>`; return; }
    const u = G.usuario();
    const fav = !!(u && u.favoritos.includes(p.id));
    const primeira = p.variantes.find((v) => v.estoque > 0) || p.variantes[0];
    const med = G.media(p);
    app.innerHTML = `<section class="band"><div class="in">
      <nav class="trilha" aria-label="Trilha"><a href="#/">Loja</a> <span aria-hidden="true">›</span> <span aria-current="page">${esc(p.nome)}</span></nav>
      <div class="produto">
        <div class="pic grande">${G.fotoProduto(p)}</div>
        <div class="info">
          <p class="sobre">${p.tipo === 'cafe' ? esc(p.origem) + ', processo ' + esc(p.processo).toLowerCase() : esc(p.categoria)}</p>
          <h1>${esc(p.nome)}</h1>
          <p class="aval">${G.estrelas(med)} <button type="button" class="lnk" data-rolar="avaliacoes">${p.avaliacoes.length} avaliações de exemplo</button></p>
          ${p.notas ? `<ul class="chips" aria-label="Notas sensoriais">${p.notas.map((n) => `<li>${esc(n)}</li>`).join('')}</ul>` : ''}
          <p>${esc(p.descricao)}</p>
          <form id="form-produto" class="compra" novalidate>
            <fieldset><legend>${p.tipo === 'cafe' ? 'Peso' : 'Opção'}</legend><div class="opcoes">
              ${p.variantes.map((v) => `<label class="opcao${v.estoque === 0 ? ' off' : ''}"><input type="radio" name="variante" value="${v.id}" ${v.id === primeira.id ? 'checked' : ''} ${v.estoque === 0 ? 'disabled' : ''}><span><b>${esc(v.rotulo)}</b><small>${v.estoque === 0 ? 'esgotado' : G.dinheiro(G.precoUnit(p, v))}</small></span></label>`).join('')}
            </div></fieldset>
            ${p.tipo === 'cafe' ? G.campo({ id: 'moagem', rotulo: 'Moagem', type: 'select', opcoes: D.moagens.map((mo) => `<option value="${mo.id}">${mo.rotulo}</option>`).join('') }) : ''}
            <div class="linha-compra">
              <div class="qtd" role="group" aria-label="Quantidade"><button type="button" class="qb" data-q="-1" aria-label="Diminuir quantidade">−</button><label class="sr" for="qtd">Quantidade</label><input id="qtd" type="number" inputmode="numeric" min="1" value="1"><button type="button" class="qb" data-q="1" aria-label="Aumentar quantidade">+</button></div>
              <p class="preco-atual" id="preco-atual" aria-live="polite"></p>
            </div>
            <p id="preco-clube" class="preco-clube" aria-live="polite"></p>
            <p id="estoque" class="estoque" aria-live="polite"></p>
            <div class="acoes"><button class="btn" type="submit" id="add">Adicionar ao carrinho</button>
            <button class="btn ghost" type="button" id="fav" aria-pressed="${fav}">${fav ? '♥ Nos favoritos' : '♡ Favoritar'}</button></div>
            <p class="erro" id="produto-msg" role="alert"></p>
          </form>
          ${p.tipo === 'cafe' ? `<dl class="ficha"><div><dt>Variedade</dt><dd>${esc(p.variedade)}</dd></div><div><dt>Altitude</dt><dd>${esc(p.altitude)}</dd></div><div><dt>Torra</dt><dd>${TORRA[p.torra]}</dd></div><div><dt>Pontuação SCA</dt><dd>${p.pontos} pontos</dd></div></dl>` : ''}
        </div>
      </div>
      <section id="avaliacoes" class="avaliacoes" aria-labelledby="av-t"><h2 id="av-t">Avaliações de exemplo <small>${String(med.toFixed(1)).replace('.', ',')} de 5</small></h2>
        <ul>${p.avaliacoes.map((a) => `<li><p>${G.estrelas(a.nota)} <b>${esc(a.autor)}</b> <small>${G.data(a.data)}</small></p><p>${esc(a.texto)}</p></li>`).join('')}</ul></section>
    </div></section>`;
    const form = $('#form-produto');
    const qtd = $('#qtd');
    const variante = () => { const r = $('input[name=variante]:checked', form); return p.variantes.find((v) => v.id === (r ? r.value : '')); };
    const atualizar = () => {
      const va = variante();
      const est = $('#estoque'); const add = $('#add');
      if (!va || va.estoque === 0) { est.textContent = 'Esgotado nesta opção.'; est.className = 'estoque fora'; add.disabled = true; $('#preco-atual').textContent = ''; $('#preco-clube').textContent = ''; return; }
      const cabe = Math.max(0, va.estoque - G.noCarrinho(G.carrinho(), p.id, va.id));
      qtd.max = Math.max(1, cabe);
      if (+qtd.value > cabe && cabe > 0) qtd.value = cabe;
      if (!(+qtd.value >= 1)) qtd.value = 1;
      add.disabled = cabe === 0;
      est.className = 'estoque' + (va.estoque <= 5 ? ' pouco' : '');
      est.textContent = cabe === 0 ? `Todo o estoque desta opção (${va.estoque}) já está no seu carrinho.` : va.estoque <= 5 ? `Últimas ${va.estoque} unidades em estoque.` : `${va.estoque} unidades em estoque.`;
      const pu = G.precoUnit(p, va);
      $('#preco-atual').innerHTML = `${G.dinheiro(pu * +qtd.value)}${pu !== va.preco ? ` <small><s>${G.dinheiro(va.preco * +qtd.value)}</s> preço de membro</small>` : ''}`;
      // quem ainda não assina vê aqui o preço de assinante que a vitrine destaca
      $('#preco-clube').innerHTML = p.tipo === 'cafe' && pu === va.preco ? `Assinante paga <b>${G.dinheiro(G.precoMembro(va.preco) * +qtd.value)}</b>. <a href="#/clube">Conhecer o clube</a>` : '';
    };
    form.addEventListener('change', atualizar);
    qtd.addEventListener('input', atualizar);
    $$('.qb', form).forEach((b) => b.addEventListener('click', () => { const n = (+qtd.value || 1) + +b.dataset.q; qtd.value = Math.min(Math.max(1, n), +qtd.max || 1); atualizar(); }));
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const va = variante(); const n = Math.floor(+qtd.value);
      const msg = $('#produto-msg');
      if (!va) { msg.textContent = 'Escolha uma opção.'; return; }
      if (!(n >= 1)) { msg.textContent = 'Informe uma quantidade válida.'; qtd.focus(); return; }
      const r = G.adicionar(p.id, va.id, $('#moagem') ? $('#moagem').value : '', n);
      msg.textContent = r.ok ? '' : r.msg;
      if (r.ok) { G.avisar(r.msg); qtd.value = 1; atualizar(); G.abrirCarrinho(); }
    });
    $('#fav').addEventListener('click', () => {
      const us = G.usuario();
      if (!us) { G.avisar('Entre na sua conta para salvar favoritos.'); G.ir('/entrar?volta=' + encodeURIComponent('/produto/' + p.id)); return; }
      const nu = G.atualizarUsuario(us.id, (x) => { const i = x.favoritos.indexOf(p.id); if (i >= 0) x.favoritos.splice(i, 1); else x.favoritos.push(p.id); });
      const on = nu.favoritos.includes(p.id);
      const b = $('#fav'); b.setAttribute('aria-pressed', on); b.textContent = on ? '♥ Nos favoritos' : '♡ Favoritar';
      G.avisar(on ? 'Adicionado aos favoritos.' : 'Removido dos favoritos.');
    });
    atualizar();
  }
  G.rota(/^\/produto\/([\w-]+)$/, paginaProduto);

  /* ---------- carrinho lateral ---------- */
  G.abrirCarrinho = () => { const d = $('#carrinho'); G.renderCarrinho(); if (!d.open) d.showModal(); };
  G.renderCarrinho = () => {
    const c = G.carrinho();
    const r = G.calcular(c);
    const corpo = $('#carrinho-corpo');
    if (!r.linhas.length) {
      corpo.innerHTML = `<div class="vazio"><p><b>Seu carrinho está vazio.</b></p><p>Os cafés desta semana estão na vitrine.</p><button class="btn" type="button" data-acao="ver-loja">Ver os cafés</button></div>`;
      return;
    }
    const pct = Math.min(100, Math.round(((G.FRETE_GRATIS - r.falta) / G.FRETE_GRATIS) * 100));
    corpo.innerHTML = `
      <div class="progresso-frete"><p>${r.falta > 0 ? `Faltam <b>${G.dinheiro(r.falta)}</b> para o frete grátis (entrega econômica).` : '<b>Você ganhou frete grátis</b> na entrega econômica!'}</p>
        <div class="barra-prog" role="progressbar" aria-label="Progresso até o frete grátis" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}"><span></span></div></div>
      <ul class="itens">${r.linhas.map((l, i) => {
        const outros = G.noCarrinho(c, l.p.id, l.va.id) - l.it.qtd;
        const max = Math.max(1, l.va.estoque - outros);
        return `<li data-i="${c.itens.indexOf(l.it)}"><div class="mini">${G.fotoProduto(l.p, '')}</div><div class="dados"><b>${esc(l.p.nome)}</b><small>${esc(l.va.rotulo)}${l.it.moagem ? ' · ' + G.rotMoagem(l.it.moagem) : ''}</small><small>${G.dinheiro(l.preco)} cada${r.membro && l.p.tipo === 'cafe' ? ' (membro)' : ''}</small>
          <div class="qtd peq" role="group" aria-label="Quantidade de ${esc(l.p.nome)}"><button type="button" data-acao="qtd" data-d="-1" aria-label="Diminuir">−</button><label class="sr" for="cq${i}">Quantidade de ${esc(l.p.nome)}</label><input id="cq${i}" class="cq" type="number" min="1" max="${max}" value="${l.it.qtd}"><button type="button" data-acao="qtd" data-d="1" aria-label="Aumentar" ${l.it.qtd >= max ? 'disabled' : ''}>+</button></div>
          ${l.it.qtd >= max ? `<small class="aviso-est">Máximo em estoque: ${max}</small>` : ''}</div>
          <div class="dir"><b>${G.dinheiro(l.total)}</b><button type="button" class="lnk" data-acao="remover">Remover</button></div></li>`;
      }).join('')}</ul>
      <form id="form-cupom" class="mini-form" novalidate><label for="cupom">Cupom de desconto</label><div class="lado"><input id="cupom" autocomplete="off" value="${esc(c.cupom)}" placeholder="ex.: BEMVINDO10" aria-describedby="cupom-msg"><button class="btn ghost peq" type="submit">Aplicar</button></div>
        <p id="cupom-msg" class="${c.cupom ? (r.cupom.ok ? 'ok' : 'erro') : 'dica'}" aria-live="polite">${c.cupom ? esc(r.cupom.msg) : 'Cupons da demonstração: BEMVINDO10, FRETEGRATIS e ASSINANTE15 (só assinantes).'}</p>
        ${c.cupom ? '<button type="button" class="lnk" data-acao="tirar-cupom">Remover cupom</button>' : ''}</form>
      <form id="form-cep" class="mini-form" novalidate><label for="cep-carrinho">Calcular frete</label><div class="lado"><input id="cep-carrinho" inputmode="numeric" data-mascara="cep" value="${G.mascara.cep(c.cep)}" placeholder="00000-000" aria-describedby="cep-carrinho-erro"><button class="btn ghost peq" type="submit">Calcular</button></div><p class="erro" id="cep-carrinho-erro" aria-live="polite"></p>
        ${r.opcoes.length ? `<fieldset class="fretes"><legend class="sr">Opções de entrega</legend>${r.opcoes.map((o) => `<label class="chk"><input type="radio" name="frete-c" value="${o.id}" ${r.freteOpcao && r.freteOpcao.id === o.id ? 'checked' : ''}> ${o.nome} · até ${o.prazo} dias úteis <b>${o.valor === 0 ? 'Grátis' : G.dinheiro(o.valor)}</b></label>`).join('')}</fieldset>` : ''}</form>
      <dl class="totais"><div><dt>Subtotal</dt><dd id="c-subtotal">${G.dinheiro(r.subtotal)}</dd></div>
        ${r.desconto ? `<div class="desc"><dt>Desconto (${esc(r.cupom.cod)})</dt><dd id="c-desconto">−${G.dinheiro(r.desconto)}</dd></div>` : ''}
        <div><dt>Frete</dt><dd id="c-frete">${r.freteOpcao ? (r.frete === 0 ? 'Grátis' : G.dinheiro(r.frete)) : 'informe o CEP'}</dd></div>
        <div class="total"><dt>Total</dt><dd id="c-total">${G.dinheiro(r.total)}</dd></div></dl>
      <button class="btn largo" type="button" data-acao="finalizar">Finalizar compra</button>
      <p class="demo">Demonstração: nenhum pagamento é cobrado.</p>`;
    corpo.querySelector('.barra-prog span').style.width = pct + '%'; // via CSSOM: a CSP não permite style="" no HTML
    G.aplicarMascaras(corpo);
    $('#form-cupom').addEventListener('submit', (e) => {
      e.preventDefault();
      const cod = $('#cupom').value.trim().toUpperCase();
      const cc = G.carrinho();
      if (!cod) { $('#cupom-msg').textContent = 'Digite um código.'; $('#cupom-msg').className = 'erro'; return; }
      const v = G.validarCupom(cod, G.calcular(cc).subtotal);
      if (!v.ok) { $('#cupom-msg').textContent = v.msg; $('#cupom-msg').className = 'erro'; $('#cupom').setAttribute('aria-invalid', 'true'); return; }
      cc.cupom = cod; G.salvarCarrinho(cc); G.renderCarrinho(); G.avisar(v.msg);
    });
    $('#form-cep').addEventListener('submit', (e) => {
      e.preventDefault();
      const cep = G.digitos($('#cep-carrinho').value);
      if (cep.length !== 8) { $('#cep-carrinho-erro').textContent = 'Digite um CEP com 8 números.'; $('#cep-carrinho').setAttribute('aria-invalid', 'true'); return; }
      const cc = G.carrinho(); cc.cep = cep; G.salvarCarrinho(cc); G.renderCarrinho();
    });
    $('#form-cep').addEventListener('change', (e) => { if (e.target.name === 'frete-c') { const cc = G.carrinho(); cc.frete = e.target.value; G.salvarCarrinho(cc); G.renderCarrinho(); } });
    $$('.cq', corpo).forEach((inp) => inp.addEventListener('change', () => mudarQtd(+inp.closest('li').dataset.i, Math.floor(+inp.value || 1), true)));
  };
  function mudarQtd(i, valor, absoluto) {
    const c = G.carrinho(); const it = c.itens[i]; if (!it) return;
    const p = G.produto(it.pid); const va = p.variantes.find((v) => v.id === it.vid);
    const outros = G.noCarrinho(c, it.pid, it.vid) - it.qtd;
    const max = Math.max(0, va.estoque - outros);
    let n = absoluto ? valor : it.qtd + valor;
    if (n > max) { n = max; G.avisar(`Só temos ${va.estoque} em estoque desta opção.`, 'erro'); }
    if (n < 1) n = 1;
    it.qtd = n; G.salvarCarrinho(c); G.renderCarrinho();
  }
  document.addEventListener('click', (e) => {
    const r = e.target.closest('[data-rolar]');
    if (r) { const alvo = document.getElementById(r.dataset.rolar); if (alvo) { alvo.scrollIntoView({ behavior: 'smooth' }); alvo.setAttribute('tabindex', '-1'); alvo.focus({ preventScroll: true }); } return; }
    const b = e.target.closest('[data-acao]'); if (!b) return;
    const a = b.dataset.acao;
    const li = b.closest('#carrinho li[data-i]');
    if (a === 'qtd' && li) mudarQtd(+li.dataset.i, +b.dataset.d);
    else if (a === 'remover' && li) { const c = G.carrinho(); const [it] = c.itens.splice(+li.dataset.i, 1); G.salvarCarrinho(c); G.renderCarrinho(); G.avisar(`${G.produto(it.pid).nome} removido do carrinho.`); }
    else if (a === 'tirar-cupom') { const c = G.carrinho(); c.cupom = ''; G.salvarCarrinho(c); G.renderCarrinho(); }
    else if (a === 'finalizar') { $('#carrinho').close(); G.ir('/checkout'); }
    else if (a === 'ver-loja') { $('#carrinho').close(); G.ir('/'); }
    else if (a === 'limpar-filtros') { Object.assign(filtro, { busca: '', tipos: [], torras: [], regioes: [], disponiveis: false, ordem: 'relevancia' }); vitrine(document.getElementById('app')); }
    else if (a === 'sair' || a === 'sair-admin') { G.sair(); G.avisar('Você saiu da sua conta.'); G.ir(a === 'sair-admin' ? '/entrar' : '/'); }
  });
})();
