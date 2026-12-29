// Interações da página inicial: tema, menu, vitrine da abertura e filtro dos modelos.
// O conteúdo já vem pronto no HTML, gravado pelo gerar.mjs a partir do dados.js.

const $ = (id) => document.getElementById(id);

function interacoes() {
  // tema
  const marcarTema = () => $("temaBtn").setAttribute("aria-pressed", document.documentElement.dataset.tema === "escuro");
  marcarTema();
  $("temaBtn").addEventListener("click", () => {
    const novo = document.documentElement.dataset.tema === "escuro" ? "claro" : "escuro";
    document.documentElement.dataset.tema = novo;
    try { localStorage.setItem("tema", novo); } catch (e) {}
    marcarTema();
  });

  // menu mobile
  const links = $("links");
  $("menuBtn").addEventListener("click", () => {
    const aberto = links.classList.toggle("aberto");
    $("menuBtn").setAttribute("aria-expanded", aberto);
  });
  const fecharMenu = () => {
    links.classList.remove("aberto");
    $("menuBtn").setAttribute("aria-expanded", "false");
  };
  links.addEventListener("click", (e) => {
    if (e.target.closest("a")) fecharMenu();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && links.classList.contains("aberto")) { fecharMenu(); $("menuBtn").focus(); }
  });

  palco();
  filtro();
  barraPedir();
  contarCliques();
}

// Botões de tipo: mostram só os modelos daquele tipo; clicar de novo volta para todos.
// Sem filtro, aparecem os 9 primeiros (style.css) até a pessoa pedir todos.
function filtro() {
  const lista = $("listaProjetos"), botoes = [...$("tipos").children], textos = [...document.querySelectorAll(".tipo-texto")];
  const filtrar = (tipo) => {
    lista.classList.toggle("filtrada", tipo !== null);
    [...lista.children].forEach((c) => c.classList.toggle("fora", tipo !== null && c.dataset.tipo !== tipo));
    botoes.forEach((b) => b.setAttribute("aria-pressed", b.dataset.tipo === tipo));
    textos.forEach((t) => t.classList.toggle("ativo", t.dataset.tipo === tipo));
    $("verTodos").hidden = tipo === null && lista.classList.contains("todos");
    $("limpar").hidden = tipo === null;
    const visiveis = [...lista.children].filter((c) => c.offsetParent).length;
    $("contagem").textContent = $("contagem").dataset.texto.replace("{n}", visiveis);
  };
  // Depois de filtrar, os modelos precisam estar à vista. Se couber, a tela para no título, com os botões
  // e os modelos juntos; no celular, vai direto para o resultado.
  const mostrar = () => {
    const topo = $("tipos").parentElement.querySelector(".titulo"), altura = innerHeight - 88;
    const cabe = lista.getBoundingClientRect().top - topo.getBoundingClientRect().top < altura * 0.7;
    (cabe ? topo : $("resultado")).scrollIntoView();
  };
  $("tipos").addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    const desfazer = b.getAttribute("aria-pressed") === "true";
    filtrar(desfazer ? null : b.dataset.tipo);
    if (!desfazer) mostrar();
  });
  $("limpar").addEventListener("click", () => {
    const b = botoes.find((x) => x.getAttribute("aria-pressed") === "true");
    filtrar(null);
    b.focus(); // o botão de limpar some: o foco volta para o tipo que estava escolhido
  });
  $("verTodos").addEventListener("click", () => {
    const antes = [...lista.children].filter((c) => c.offsetParent);
    lista.classList.add("todos");
    filtrar(null);
    // o botão some: o foco vai para o primeiro modelo que acabou de aparecer
    const novo = [...lista.children].find((c) => !antes.includes(c));
    if (novo) novo.querySelector("a").focus({ preventScroll: true });
  });
  filtrar(null);
  // Link direto para um modelo que está recolhido (ex.: greghi.dev/#p-ponteiro-area-do-cliente).
  const alvo = location.hash.startsWith("#p-") && $(location.hash.slice(1));
  if (alvo) { lista.classList.add("todos"); filtrar(null); alvo.scrollIntoView(); }
}

// Celular: botão fixo no rodapé, entre a abertura e o pedido final (que já têm o próprio botão).
function barraPedir() {
  const abertura = document.querySelector(".hero .acoes"), final = $("contato");
  const passou = new Map([[abertura, false], [final, false]]);
  const ver = new IntersectionObserver((lista) => {
    lista.forEach((e) => passou.set(e.target, e.boundingClientRect.top < 0 || (e.target === final && e.isIntersecting)));
    $("barraPedir").hidden = !passou.get(abertura) || passou.get(final);
  });
  passou.forEach((_, alvo) => ver.observe(alvo));
}

// Conta os cliques por botão e por modelo, sem cookie e sem dado de quem clicou (servidor/cliques.js).
function contarCliques() {
  if (!/(^|\.)greghi\.dev$/.test(location.hostname)) return; // só o greghi.dev tem o servidor
  const idioma = document.documentElement.lang.slice(0, 2);
  document.addEventListener("click", (e) => {
    const alvo = e.target.closest("[data-ev]");
    if (alvo) navigator.sendBeacon("/api/clique", idioma + "|" + alvo.dataset.ev);
  }, true);
}

// Palco da abertura: carrega a demonstração de verdade num quadro, em tamanho de computador ou de celular.
function palco() {
  const tela = $("palcoTela"), abas = $("palcoAbas");
  const quadro = document.createElement("iframe");
  quadro.title = tela.dataset.titulo;
  quadro.addEventListener("load", () => { if (quadro.getAttribute("src")) quadro.classList.add("pronto"); });
  tela.append(quadro);

  let modo = matchMedia("(max-width: 640px)").matches ? "celular" : "computador";
  const ajustar = () => {
    const w = tela.clientWidth, h = tela.clientHeight;
    if (!w || !h) return;
    const base = modo === "celular" ? 390 : 1280;
    const escala = modo === "celular" ? Math.min(1, w / base) : w / base;
    quadro.style.width = base + "px";
    quadro.style.height = Math.ceil(h / escala) + "px";
    quadro.style.transform = "translateX(" + Math.max(0, (w - base * escala) / 2) + "px) scale(" + escala + ")";
  };
  const marcarModo = () => {
    tela.classList.toggle("celular", modo === "celular");
    $("modoPc").setAttribute("aria-pressed", modo === "computador");
    $("modoCel").setAttribute("aria-pressed", modo === "celular");
    ajustar();
  };
  $("modoPc").addEventListener("click", () => { modo = "computador"; marcarModo(); });
  $("modoCel").addEventListener("click", () => { modo = "celular"; marcarModo(); });
  if (window.ResizeObserver) new ResizeObserver(ajustar).observe(tela); else addEventListener("resize", ajustar);
  marcarModo();

  const abrir = (aba) => {
    [...abas.children].forEach((a) => (a === aba ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current")));
    const capa = tela.querySelector("img");
    if (capa && aba.dataset.img) capa.src = aba.dataset.img;
    $("palcoAbrir").href = aba.href;
    $("palcoPedir").href = aba.dataset.pedir;
    $("palcoAbrir").dataset.ev = aba.dataset.ev;
    $("palcoPedir").dataset.ev = aba.dataset.ev.replace("testar", "pedir");
    quadro.classList.remove("pronto");
    quadro.src = aba.href;
  };
  abas.addEventListener("click", (e) => {
    const aba = e.target.closest("a");
    if (!aba) return;
    e.preventDefault();
    abrir(aba);
  });
  // A primeira demonstração entra sozinha depois que a página termina de carregar (não em modo de economia de dados).
  const economia = navigator.connection && navigator.connection.saveData;
  const iniciar = () => { if (!economia) abrir(abas.children[0]); };
  if (document.readyState === "complete") iniciar(); else addEventListener("load", iniciar);
}

interacoes();
