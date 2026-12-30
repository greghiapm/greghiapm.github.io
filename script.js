// Interações da página inicial: tema, menu, vitrine da abertura, filtro dos modelos e planos. A medição fica em lib/medicao.js.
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
  periodo();
  barraPedir();
}

// Botões de nicho: mostram só os modelos daquele nicho. Em "Todos", aparecem os 9 primeiros (style.css) até a pessoa pedir o resto.
function filtro() {
  const lista = $("listaProjetos"), botoes = [...$("filtros").children];
  const filtrar = (nicho) => {
    const todos = nicho === "todos";
    lista.classList.toggle("filtrada", !todos);
    [...lista.children].forEach((c) => c.classList.toggle("fora", !todos && c.dataset.nicho !== nicho));
    botoes.forEach((b) => b.setAttribute("aria-pressed", b.dataset.nicho === nicho));
    $("verTodos").hidden = !todos || lista.classList.contains("todos");
    const visiveis = [...lista.children].filter((c) => c.offsetParent);
    [...lista.children].forEach((c) => c.classList.toggle("principal", c === visiveis[0])); // o primeiro aparece grande
    $("contagem").textContent = $("contagem").dataset.texto.replace("{n}", visiveis.length);
  };
  $("filtros").addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (b) filtrar(b.dataset.nicho);
  });
  $("verTodos").addEventListener("click", () => {
    const antes = [...lista.children].filter((c) => c.offsetParent);
    lista.classList.add("todos");
    filtrar("todos");
    // o botão some: o foco vai para o primeiro modelo que acabou de aparecer
    const novo = [...lista.children].find((c) => !antes.includes(c));
    if (novo) novo.querySelector(".btn").focus({ preventScroll: true });
  });
  filtrar("todos");
  // Link direto para um modelo que está recolhido (ex.: greghi.dev/#p-ponteiro-area-do-cliente).
  const alvo = location.hash.startsWith("#p-") && $(location.hash.slice(1));
  if (alvo) { lista.classList.add("todos"); filtrar("todos"); alvo.scrollIntoView(); }
}

// Mensal ou anual: troca o valor, a linha de risco e o destino dos botões.
function periodo() {
  const planos = $("listaPlanos");
  const mostrar = (qual) => {
    planos.querySelectorAll("[data-periodo]").forEach((x) => { x.hidden = x.dataset.periodo !== qual; });
    planos.querySelectorAll("a[data-mensal]").forEach((a) => { a.href = a.dataset[qual]; });
  };
  $("alternar").addEventListener("change", (e) => {
    mostrar(e.target.value);
    medir("view_pricing_toggle", { billing: e.target.value, source: "planos" });
    contar("periodo", e.target.value);
  });
  // ao voltar para a página, o navegador pode lembrar a escolha anterior
  mostrar($("alternar").querySelector("input:checked").value);
}

// Celular: botão fixo no rodapé depois da abertura; some nos planos e no pedido final, que já têm botão próprio.
function barraPedir() {
  const abertura = document.querySelector(".hero .acoes"), planos = $("planos"), final = $("contato");
  const estado = new Map([abertura, planos, final].map((x) => [x, false]));
  const ver = new IntersectionObserver((lista) => {
    lista.forEach((e) => estado.set(e.target, e.target === abertura ? e.boundingClientRect.top < 0 && !e.isIntersecting
      : e.isIntersecting || (e.target === final && e.boundingClientRect.top < 0)));
    $("barraPedir").hidden = !estado.get(abertura) || estado.get(planos) || estado.get(final);
  });
  estado.forEach((_, alvo) => ver.observe(alvo));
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
    $("palcoAbrir").dataset.ev = aba.dataset.ev;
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

// No endereço das demonstrações, a página inicial leva ao endereço da loja.
if (location.hostname === "modelos.greghi.dev") location.replace("https://greghi.dev" + location.pathname + location.search + location.hash);
else interacoes();
