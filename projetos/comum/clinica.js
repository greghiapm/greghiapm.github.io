/* Agenda das demonstrações de clínica (Tez e Prumo). Tudo roda no navegador e nada é enviado:
   - horários ocupados inventados, sempre os mesmos para o mesmo dia;
   - link que abre o Google Agenda com o evento preenchido e arquivo .ics;
   - link que abre o WhatsApp com o lembrete pronto (sem número: a pessoa escolhe para quem mandar);
   - tela da clínica, com o lembrete manual e a simulação do automático.
   Num site de verdade, a ocupação e o envio automático dependem de um servidor. */
(function (g) {
  'use strict';
  const SEMANA = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
  const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  const NOMES = ['Aline Prado', 'Bruno Teles', 'Carla Muniz', 'Denise Rocha', 'Edson Vieira', 'Fábio Leal', 'Gisele Porto', 'Heitor Lins', 'Inês Barreto', 'Jonas Freire', 'Karen Dias', 'Lívia Motta', 'Mauro Pires', 'Neide Couto', 'Otávio Reis', 'Paula Senna'];

  const d2 = (n) => String(n).padStart(2, '0');
  const iso = (d) => `${d.getFullYear()}-${d2(d.getMonth() + 1)}-${d2(d.getDate())}`;
  const deIso = (s) => { const [a, m, d] = s.split('-').map(Number); return new Date(a, m - 1, d); };
  const somar = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
  const hora = (min) => `${Math.floor(min / 60)}h${min % 60 ? d2(min % 60) : ''}`;
  const duracao = (min) => (min < 60 ? `${min} min` : hora(min));
  const diaCurto = (s) => { const d = deIso(s); return `${d2(d.getDate())}/${d2(d.getMonth() + 1)}`; };
  const diaLongo = (s) => { const d = deIso(s); return `${SEMANA[d.getDay()]}, ${d.getDate()} de ${MESES[d.getMonth()]}`; };
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const hash = (t) => { let h = 2166136261; for (const c of t) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; h ^= h >>> 15; h = Math.imul(h, 2246822507) >>> 0; return (h ^ (h >>> 13)) >>> 0; };

  // Feriados nacionais, com os móveis calculados a partir da Páscoa.
  const cacheFeriados = {};
  function feriados(ano) {
    if (cacheFeriados[ano]) return cacheFeriados[ano];
    const a = ano % 19, b = Math.floor(ano / 100), c = ano % 100, k = (19 * a + b - Math.floor(b / 4) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30;
    const l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - k - (c % 4)) % 7, m = Math.floor((a + 11 * k + 22 * l) / 451), s = k + l - 7 * m + 114;
    const pascoa = new Date(ano, Math.floor(s / 31) - 1, (s % 31) + 1);
    const lista = ['01-01', '04-21', '05-01', '09-07', '10-12', '11-02', '11-15', '11-20', '12-25'].map((x) => `${ano}-${x}`);
    [-48, -47, -2, 60].forEach((n) => lista.push(iso(somar(pascoa, n))));
    return (cacheFeriados[ano] = new Set(lista));
  }
  const ehFeriado = (s) => feriados(Number(s.slice(0, 4))).has(s);

  /* c: { nome, endereco, equipe: [{ id, nome }], expediente: { diaDaSemana: [[inicio, fim], ...] em minutos },
         exemplos: [{ titulo, min }], antecedencia (min), dias, passo (min), ocupacao (%), lembrete(consulta) } */
  function criar(c) {
    const reservas = [];
    const cache = {};
    let seq = 0;

    const janelas = (s) => (ehFeriado(s) ? [] : c.expediente[deIso(s).getDay()] || []);

    // Consultas inventadas de um profissional num dia.
    function inventadas(prof, s) {
      const chave = prof + s;
      if (cache[chave]) return cache[chave];
      const lista = [], bloco = c.passo || 30, primeiro = hash(s) + c.equipe.findIndex((p) => p.id === prof) * 8;
      for (const [ini, fim] of janelas(s)) {
        for (let t = ini; t < fim;) {
          const h = hash(`${prof}|${s}|${t}`);
          const ex = c.exemplos[(h >>> 8) % c.exemplos.length];
          if (h % 100 < (c.ocupacao || 34) && t + ex.min <= fim) {
            lista.push({ id: `${chave}-${t}`, prof, data: s, inicio: t, min: ex.min, titulo: ex.titulo, preparo: ex.preparo || '', paciente: NOMES[(primeiro + lista.length) % NOMES.length] });
            t += Math.ceil(ex.min / bloco) * bloco;
          } else t += bloco;
        }
      }
      return (cache[chave] = lista);
    }
    const doDia = (s) => c.equipe.flatMap((p) => inventadas(p.id, s)).concat(reservas.filter((r) => r.data === s)).sort((a, b) => a.inicio - b.inicio);
    const livre = (prof, s, t, min) => janelas(s).some(([a, b]) => t >= a && t + min <= b) && !doDia(s).some((r) => r.prof === prof && t < r.inicio + r.min && r.inicio < t + min);

    function horarios(prof, s, min) {
      const agora = new Date(), limite = agora.getTime() + c.antecedencia * 60e3, lista = [];
      for (const [a, b] of janelas(s)) for (let t = a; t + min <= b; t += c.passo || 30) {
        if (deIso(s).getTime() + t * 60e3 >= limite && livre(prof, s, t, min)) lista.push(t);
      }
      return lista;
    }
    const dias = () => { const h = new Date(), l = []; for (let i = 0; i <= c.dias; i++) { const s = iso(somar(h, i)); if (janelas(s).length) l.push(s); } return l; };

    function reservar(r) {
      if (!livre(r.prof, r.data, r.inicio, r.min)) return null;
      const nova = { ...r, id: `nova-${++seq}`, nova: true };
      reservas.push(nova);
      return nova;
    }
    const equipe = (id) => c.equipe.find((p) => p.id === id);

    const carimbo = (r, t) => `${r.data.replace(/-/g, '')}T${d2(Math.floor(t / 60))}${d2(t % 60)}00`;
    // "titulo" muda conforme quem salva: para o paciente, o nome da clínica; para a clínica, o nome do paciente.
    function google(r, titulo) {
      const q = new URLSearchParams({ action: 'TEMPLATE', text: titulo || `${r.titulo} na ${c.nome}`, dates: `${carimbo(r, r.inicio)}/${carimbo(r, r.inicio + r.min)}`, ctz: 'America/Sao_Paulo', location: c.endereco, details: `${r.preparo ? r.preparo + '\n\n' : ''}Demonstração: ${c.nome} é uma clínica fictícia.` });
      return `https://calendar.google.com/calendar/render?${q}`;
    }
    const zap = (texto) => `https://wa.me/?text=${encodeURIComponent(texto)}`;
    function ics(lista) {
      const e = (t) => t.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/([,;])/g, '\\$1');
      // 75 bytes por linha, como pede o formato
      const dobrar = (l) => { const p = []; let atual = '', n = 0; for (const ch of l) { const b = new TextEncoder().encode(ch).length; if (n + b > 73) { p.push(atual); atual = ' '; n = 1; } atual += ch; n += b; } p.push(atual); return p.join('\r\n'); };
      const agora = new Date().toISOString().replace(/[-:]|\.\d+/g, '');
      const linhas = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//greghi.dev//Demonstracao//PT', 'BEGIN:VTIMEZONE', 'TZID:America/Sao_Paulo', 'BEGIN:STANDARD', 'DTSTART:19700101T000000', 'TZOFFSETFROM:-0300', 'TZOFFSETTO:-0300', 'END:STANDARD', 'END:VTIMEZONE'];
      lista.forEach((r) => linhas.push('BEGIN:VEVENT', `UID:${r.id}-${r.data}-${r.inicio}@demonstracao.greghi.dev`, `DTSTAMP:${agora}`, `DTSTART;TZID=America/Sao_Paulo:${carimbo(r, r.inicio)}`, `DTEND;TZID=America/Sao_Paulo:${carimbo(r, r.inicio + r.min)}`, `SUMMARY:${e(`${r.titulo} na ${c.nome}`)}`, `LOCATION:${e(c.endereco)}`, `DESCRIPTION:${e('Demonstração: clínica fictícia.')}`, 'END:VEVENT'));
      linhas.push('END:VCALENDAR');
      return linhas.map(dobrar).join('\r\n') + '\r\n';
    }
    function baixarIcs(lista, nome) {
      const url = URL.createObjectURL(new Blob([ics(lista)], { type: 'text/calendar' }));
      const a = document.createElement('a');
      a.href = url; a.download = nome; a.click();
      setTimeout(() => URL.revokeObjectURL(url), 5000);
    }

    /* ---------- tela da clínica ---------- */
    function tela(raiz) {
      let dia = dias().find((s) => doDia(s).length) || dias()[0], aberta = null, modo = 'manual';
      const estado = {}; // id -> 'aberto' (link do WhatsApp aberto) ou 'confirmado' (simulação do automático)
      const uteis = (s, n) => { let d = deIso(s); do d = somar(d, n); while (!janelas(iso(d)).length); return iso(d); };
      const situacao = (r) => {
        if (estado[r.id] === 'confirmado') return 'Presença confirmada';
        if (estado[r.id] === 'aberto') return 'Lembrete aberto no WhatsApp';
        return modo === 'auto' ? `Sai sozinho em ${diaCurto(iso(somar(deIso(r.data), -1)))}, às 9h` : 'Lembrete a enviar';
      };

      function desenhar(foco) {
        const lista = doDia(dia);
        if (!lista.some((r) => r.id === aberta)) aberta = (lista.find((r) => r.nova) || lista[0] || {}).id;
        const r = lista.find((x) => x.id === aberta);
        const primeiro = dias()[0], ultimo = dias().at(-1);
        raiz.innerHTML = `
          <h1 class="cl-titulo" tabindex="-1">Agenda da ${esc(c.nome)}</h1>
          <p class="cl-intro">É o que a sua equipe veria. Os nomes são inventados, e o horário que você marcar no site aparece aqui.</p>
          <fieldset class="cl-modo"><legend>Lembrete de consulta pelo WhatsApp</legend>
            <label><input type="radio" name="cl-modo" value="manual"${modo === 'manual' ? ' checked' : ''}><span><b>A equipe envia</b> O botão abre o WhatsApp com a mensagem pronta.</span></label>
            <label><input type="radio" name="cl-modo" value="auto"${modo === 'auto' ? ' checked' : ''}><span><b>Sai sozinho na véspera</b> É um adicional: usa o serviço oficial do WhatsApp para empresas, que cobra por mensagem. Aqui o envio é simulado.</span></label>
          </fieldset>
          <div class="cl-dia"><button type="button" data-ir="-1" aria-label="Dia anterior"${dia <= primeiro ? ' disabled' : ''}>‹</button><h2 aria-live="polite">${esc(diaLongo(dia))}</h2><button type="button" data-ir="1" aria-label="Próximo dia"${dia >= ultimo ? ' disabled' : ''}>›</button></div>
          <div class="cl-colunas">
            <ul class="cl-lista">${lista.map((x) => `<li><button type="button" data-id="${x.id}" aria-pressed="${x.id === aberta}"><span class="cl-hora">${hora(x.inicio)}</span><span><b>${esc(x.paciente)}</b>${x.nova ? ' <em>marcado por você</em>' : ''}<br>${esc(x.titulo)}, com ${esc(equipe(x.prof).nome.split(' ')[0])}</span><span class="cl-sit" data-ok="${estado[x.id] === 'confirmado'}">${esc(situacao(x))}</span></button></li>`).join('') || '<li class="cl-vazio">Nenhum horário marcado neste dia.</li>'}</ul>
            ${r ? `<section class="cl-ficha" aria-label="Horário de ${esc(r.paciente)}">
              <h3>${esc(r.paciente)}</h3>
              <p>${esc(r.titulo)}, ${hora(r.inicio)} às ${hora(r.inicio + r.min)}, com ${esc(equipe(r.prof).nome)}</p>
              ${r.alerta ? `<p class="cl-alerta">${esc(r.alerta)}</p>` : ''}
              <label for="cl-msg">Mensagem do lembrete</label>
              <textarea id="cl-msg" rows="9">${esc(c.lembrete(r))}</textarea>
              <div class="cl-acoes">${modo === 'manual'
                ? '<a class="cl-btn" id="cl-zap" target="_blank" rel="noopener">Abrir no WhatsApp</a>'
                : `<button type="button" class="cl-btn" id="cl-simular"${estado[r.id] === 'confirmado' ? ' disabled' : ''}>${estado[r.id] === 'confirmado' ? 'Lembrete enviado' : 'Simular o envio'}</button>`}
              <a class="cl-btn cl-btn2" id="cl-google" target="_blank" rel="noopener" href="${esc(google(r, `${r.paciente}: ${r.titulo}`))}">Pôr no Google Agenda</a></div>
              <p class="cl-nota">${modo === 'manual' ? 'Na demonstração você escolhe para quem mandar. No seu site, a conversa abre direto com a pessoa.' : estado[r.id] === 'confirmado' ? `Simulação: ${esc(r.paciente.split(' ')[0])} recebeu o lembrete e respondeu SIM.` : 'A pessoa responde SIM e a presença aparece confirmada na agenda.'}</p>
            </section>` : ''}
          </div>`;
        const msg = raiz.querySelector('#cl-msg'), link = raiz.querySelector('#cl-zap');
        if (link) {
          const atualizar = () => { link.href = zap(msg.value); };
          atualizar();
          msg.addEventListener('input', atualizar);
          link.addEventListener('click', () => { estado[r.id] = 'aberto'; raiz.querySelector(`[data-id="${r.id}"] .cl-sit`).textContent = situacao(r); });
        }
        const sim = raiz.querySelector('#cl-simular');
        if (sim) sim.addEventListener('click', () => { estado[r.id] = 'confirmado'; desenhar(`[data-id="${r.id}"]`); });
        if (foco) (raiz.querySelector(foco + ':not([disabled])') || raiz.querySelector('.cl-titulo')).focus({ preventScroll: true });
      }
      raiz.addEventListener('click', (e) => {
        const ir = e.target.closest('[data-ir]'), id = e.target.closest('[data-id]');
        if (ir) { dia = uteis(dia, Number(ir.dataset.ir)); aberta = null; desenhar(`[data-ir="${ir.dataset.ir}"]`); }
        else if (id) {
          aberta = id.dataset.id; desenhar(`[data-id="${aberta}"]`);
          if (matchMedia('(max-width: 860px)').matches) raiz.querySelector('.cl-ficha').scrollIntoView({ block: 'start' });
        }
      });
      raiz.addEventListener('change', (e) => { if (e.target.name === 'cl-modo') { modo = e.target.value; desenhar(`[value="${modo}"]`); } });
      return { abrir(r) { if (r) { dia = r.data; aberta = r.id; } desenhar(); } };
    }

    // Faixa do topo: alterna entre o site e a tela da clínica (#clinica no endereço).
    function alternar(site, clinica) {
      const t = tela(clinica);
      let ultima = null;
      const aplicar = () => {
        const c2 = location.hash === '#clinica';
        site.hidden = c2; clinica.hidden = !c2;
        document.querySelectorAll('.modo a').forEach((a) => (a.hash === '#clinica') === c2 ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));
        if (c2) { t.abrir(ultima); ultima = null; scrollTo(0, 0); }
      };
      addEventListener('hashchange', aplicar);
      aplicar();
      return { mostrar(r) { ultima = r; } };
    }

    return { dias, horarios, reservar, equipe, google, zap, baixarIcs, ics, alternar, livre, janelas };
  }

  g.Clinica = { criar, iso, deIso, somar, hora, duracao, diaCurto, diaLongo, ehFeriado, esc, SEMANA, MESES };
})(window);
