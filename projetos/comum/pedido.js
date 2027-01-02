/* Pedido pelo WhatsApp, usado pelos modelos: monta a mensagem, mostra para a pessoa conferir e abre a conversa.
   Nada é guardado nem enviado pelo site: a mensagem só sai quando a pessoa toca em enviar, no WhatsApp dela.
   Num site de verdade, o número da empresa vai na etiqueta: <script src="pedido.js" data-whats="5514900000000"></script>.
   Sem número (as demonstrações), o WhatsApp pede para escolher o contato. */
window.Pedido = (() => {
  'use strict';
  const MAX_VALOR = 300;
  const digitos = (((document.currentScript || {}).dataset || {}).whats || '').replace(/\D/g, '');
  const NUMERO = /^\d{12,13}$/.test(digitos) ? digitos : '';

  // uma linha por dado; o que a pessoa digitou não abre linha nova na mensagem, e dado vazio não aparece
  const limpo = (v) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, MAX_VALOR);
  function texto(saudacao, linhas = []) {
    const partes = linhas.map(([rotulo, valor]) => [rotulo, limpo(valor)]).filter(([, v]) => v);
    return [saudacao, ...partes.map(([r, v]) => (r ? `${r}: ${v}` : `- ${v}`))].join('\n');
  }
  const link = (msg, numero = NUMERO) => `https://wa.me/${numero}?text=${encodeURIComponent(msg)}`;

  const novo = (tag, classe, conteudo) => { const e = document.createElement(tag); if (classe) e.className = classe; if (conteudo) e.textContent = conteudo; return e; };
  const limpar = () => document.querySelectorAll('.pedido').forEach((e) => e.remove());

  /* Mostra a mensagem logo depois de `ancora`. `botao` é a classe do botão principal da página. */
  function mostrar(ancora, msg, { botao = 'btn' } = {}) {
    limpar();
    const caixa = novo('div', 'pedido'), acoes = novo('div', 'pedido-acoes');
    caixa.tabIndex = -1;
    const enviar = novo('a', botao, 'Enviar pelo WhatsApp');
    enviar.href = link(msg); enviar.target = '_blank'; enviar.rel = 'noopener';
    const copiar = novo('button', 'pedido-copiar', 'Copiar mensagem'), aviso = novo('span', 'pedido-aviso');
    copiar.type = 'button'; aviso.setAttribute('role', 'status');
    copiar.addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(msg); aviso.textContent = 'Mensagem copiada.'; }
      catch (e) { aviso.textContent = 'Não foi possível copiar. Selecione o texto acima.'; }
    });
    acoes.append(enviar, copiar, aviso);
    caixa.append(novo('p', 'pedido-titulo', 'Confira a mensagem antes de enviar'), novo('p', 'pedido-msg', msg), acoes);
    if (!NUMERO) caixa.append(novo('p', 'pedido-nota', 'Empresa fictícia: aqui você escolhe para quem mandar. No seu site, a conversa abre direto com a sua empresa.'));
    ancora.after(caixa);
    caixa.focus({ preventScroll: true });
    caixa.scrollIntoView({ block: 'nearest' });
  }

  // mudou alguma escolha: a mensagem antiga sai, para ninguém enviar um pedido desatualizado
  const mudou = (e) => { const c = e.target.closest && e.target.closest('button, input, select, textarea'); if (c && !c.closest('.pedido')) limpar(); };
  ['click', 'input', 'change'].forEach((ev) => document.addEventListener(ev, mudou, true));

  return { texto, link, mostrar, limpar, MAX_VALOR };
})();
