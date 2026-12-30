// Medição: eventos para o GA4 (dataLayer) e o contador de cliques próprio (servidor/cliques.js).
// Nunca envie nome, e-mail, telefone, CPF ou CNPJ em um evento.
(function () {
  const camada = (window.dataLayer = window.dataLayer || []);
  const ga4 = window.GREGHI.ga4;
  function gtag() { camada.push(arguments); }
  if (ga4) {
    // Sem aviso de cookies na página, o Google recebe só dados sem cookie. Com o aviso, chame gtag("consent", "update", ...).
    gtag("consent", "default", { ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied", analytics_storage: "denied" });
    gtag("js", new Date());
    gtag("config", ga4);
    const s = document.createElement("script");
    s.async = true;
    s.src = "https://www.googletagmanager.com/gtag/js?id=" + encodeURIComponent(ga4);
    document.head.append(s);
  }

  // Uso: medir("select_template", { template: "tez", source: "projetos" })
  window.medir = (evento, dados = {}) => {
    if (ga4) gtag("event", evento, dados);
    else camada.push({ event: evento, ...dados }); // formato que o Google Tag Manager lê
  };

  // Totais por dia, sem cookie e sem dado de quem clicou. Só o greghi.dev tem o servidor.
  const idioma = document.documentElement.lang.slice(0, 2);
  window.contar = (evento, alvo) => {
    if (/(^|\.)greghi\.dev$/.test(location.hostname)) navigator.sendBeacon("/api/clique", `${idioma}|${evento}|${alvo}`);
  };

  // Links e botões com data-ev="evento|alvo" são medidos sozinhos.
  const periodo = () => document.querySelector('input[name="periodo"]:checked')?.value || "mensal";
  const NO_GA4 = {
    testar: (alvo, source) => ["preview_template", { template: alvo, source }],
    pedir: (alvo, source) => ["select_template", { template: alvo, source }],
    plano: (alvo, source) => ["click_plan_cta", { plan: alvo, billing: periodo(), source }],
    whatsapp: (alvo, source) => ["click_whatsapp_cta", { label: alvo, source }],
    diagnostico: (alvo, source) => ["click_whatsapp_cta", { label: "diagnostico", source }],
  };
  document.addEventListener("click", (e) => {
    const alvo = e.target.closest("[data-ev]");
    if (!alvo) return;
    const [evento, nome] = alvo.dataset.ev.split("|");
    const source = alvo.closest("[data-origem], section[id], footer, .barra-pedir");
    const origem = !source ? "topo" : source.dataset.origem || source.id || source.className.split(" ")[0];
    if (NO_GA4[evento]) medir(...NO_GA4[evento](nome, origem));
    // Plano ou modelo que abre o WhatsApp (versão em inglês) também conta como clique no WhatsApp.
    if (/^(plano|pedir)$/.test(evento) && /^https:\/\/wa\.me\//.test(alvo.href)) medir("click_whatsapp_cta", { label: nome, source: origem });
    contar(evento, nome);
  }, true);
})();
