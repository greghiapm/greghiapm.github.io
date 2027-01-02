// Grava o conteúdo de cada idioma (dados.js e en/dados.js) no index.html e no en/index.html, e atualiza o sitemap.xml.
// Também cria as páginas por tipo de cliente (servicos.js), uma pasta para cada.
// No fim, recalcula a trava de segurança (CSP) das páginas: sem isso, um script alterado deixa de rodar.
// Uso: node gerar.mjs
import { createHash } from "node:crypto";
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { MODELOS as MODELOS_EM } from "./servidor/enderecos.js";

// Cada idioma tem o seu arquivo de dados e a sua página.
// Partes que a página pode não ter (a versão em inglês não tem os links das páginas de serviço).
const OPCIONAIS = ["servicos", "servicosGerais"];
const SERVICOS = new Function(readFileSync("servicos.js", "utf8") + "\nreturn SERVICOS;")();
// Páginas de público feitas à mão, com visual próprio: entram só nos links e no sitemap.
const PUBLICOS = [...SERVICOS, { pasta: "psicologos", menu: "Psicólogo" }];
const MODELOS = new Function(readFileSync("modelos.js", "utf8") + "\nreturn MODELOS;")();
const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const RAIZ = "https://greghi.dev/";
const RAIZ_MODELOS = MODELOS_EM + "/"; // as demonstrações ficam em outro endereço (servidor/enderecos.js)
// "projetos/cafe/index.html", como está no dados.js, vira o endereço completo da demonstração.
const noAr = (demo) => demo.replace(/^(\.\.\/)?projetos\/(.*?)(index\.html)?$/, `${RAIZ_MODELOS}projetos/$2`);
const IDIOMAS = [
  { idioma: "pt-BR", dados: "dados.js", html: "index.html", pasta: "" },
  { idioma: "en", dados: "en/dados.js", html: "en/index.html", pasta: "en/" },
];

// Preços em centavos, só no dados.js: a versão em inglês usa os mesmos.
const PRECOS = new Function(readFileSync("dados.js", "utf8") + "\nreturn DADOS;")().planos.itens;
const reais = (centavos) => (centavos / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL", minimumFractionDigits: centavos % 100 ? 2 : 0 });
const nomeDe = (p) => p.titulo.split(" · ")[0];
const maiuscula = (t) => t[0].toUpperCase() + t.slice(1);
const ancora = (t) => "p-" + t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const slug = (p) => ancora(nomeDe(p)).slice(2);

function gerar(arqDados, arqHtml) {
  const d = new Function(readFileSync(arqDados, "utf8") + "\nreturn DADOS;")();
  const b = d.busca, r = d.rotulos, g = d.galeria, pl = d.planos, c = d.contato;
  const raiz = arqHtml.includes("/") ? "../" : "";
  const alternativas = IDIOMAS.map((i) => `<link rel="alternate" hreflang="${i.idioma}" href="${RAIZ}${i.pasta}">`).join("\n  ") +
    `\n  <link rel="alternate" hreflang="x-default" href="${RAIZ}">`;
  const externo = 'target="_blank" rel="noopener"';
  // À venda: todo projeto com "modelo". Cada um precisa de demonstração, de um plano e de um nicho que exista (ou vazio).
  const modelos = d.projetos.filter((p) => p.modelo).map((p) => ({ ...p, demo: noAr(p.demo || "") }));
  const comTotal = (t) => t.replace("{total}", modelos.length);
  const nomePlano = (id) => pl.itens.find((x) => x.id === id)?.nome;
  modelos.forEach((p) => {
    if (!p.demo || !nomePlano(p.plano) || (p.nicho && !g.nichos.some((n) => n.id === p.nicho)))
      throw new Error(`"${nomeDe(p)}" precisa de "demo", "plano" e "nicho" válidos em ${arqDados}`);
  });
  const modeloDe = (nome) => modelos.find((p) => nomeDe(p) === nome) || (() => { throw new Error(`"${nome}" não está à venda em ${arqDados}`); })();
  // Abas da abertura: modelos com "vitrine", que precisam rodar dentro do próprio site.
  const vitrine = modelos.filter((p) => p.vitrine);
  if (modelos[0] === vitrine[0]) modelos.splice(0, 2, modelos[1], modelos[0]); // o destaque da lista não repete o modelo que já está na abertura

  const pessoa = {
    "@type": "Person",
    "@id": b.endereco + "#pessoa",
    name: d.nome,
    jobTitle: d.cargo,
    description: b.descricao,
    url: b.endereco,
    address: { "@type": "PostalAddress", addressLocality: b.cidade, addressRegion: b.estado, addressCountry: "BR" },
    alumniOf: { "@type": "CollegeOrUniversity", name: "Universidade Tecnológica Federal do Paraná (UTFPR)" },
    knowsAbout: b.assuntos,
    sameAs: [c.github],
  };
  const ld = {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "WebSite", "@id": b.endereco + "#site", url: b.endereco, name: "greghi.dev", inLanguage: d.idioma },
      {
        "@type": "CollectionPage", "@id": b.endereco + "#pagina", url: b.endereco, name: b.titulo, description: b.descricao, inLanguage: d.idioma,
        isPartOf: { "@id": b.endereco + "#site" }, author: { "@id": pessoa["@id"] },
        mainEntity: { "@type": "ItemList", numberOfItems: modelos.length, itemListElement: modelos.map((p, i) => ({ "@type": "ListItem", position: i + 1, name: `${maiuscula(p.modelo)}: ${nomeDe(p)}`, url: new URL(p.demo.replace(/index\.html$/, ""), b.endereco).href })) },
      },
      // Planos e preços para buscadores e assistentes: os mesmos valores que a página mostra.
      {
        "@type": "Service", "@id": b.endereco + "#assinatura", name: b.titulo.split(" | ")[0], serviceType: b.assuntos[0], provider: { "@id": pessoa["@id"] }, areaServed: "BR", url: b.endereco + "#planos",
        offers: d.planos.itens.flatMap((p) => ["mensal", "anual"].map((x) => [p, x, PRECOS.find((q) => q.id === p.id)?.[x]])).filter(([, , v]) => v).map(([p, x, v]) => ({
          "@type": "Offer", name: `${p.nome} (${d.planos[x].toLowerCase()})`, description: p.para, url: b.endereco + "#planos",
          priceSpecification: { "@type": "UnitPriceSpecification", price: (v / 100).toFixed(2), priceCurrency: "BRL", billingDuration: 1, unitCode: x === "anual" ? "ANN" : "MON" },
        })),
      },
      pessoa,
    ],
  };

  const fone = (c.telefone || "").replace(/\D/g, "");
  const zap = (texto) => `https://wa.me/55${fone}?text=${encodeURIComponent(texto)}`;
  // data-ev: o que a medição registra (lib/medicao.js e servidor/cliques.js): "evento|alvo"
  const ev = (evento, alvo) => `data-ev="${evento}|${alvo}"`;
  // O checkout pede CPF ou CNPJ e fala português: na versão em inglês, os planos e modelos levam ao WhatsApp.
  const ingles = d.idioma === "en";
  const usar = (p) => ingles
    ? `href="${esc(zap(d.mensagens.modelo.replace("{modelo}", p.modelo).replace("{nome}", nomeDe(p))))}" ${externo}`
    : `href="assinar/?modelo=${slug(p)}"`;
  const comprar = ingles ? "#planos" : "assinar/"; // o plano é escolhido no próprio checkout
  const cartao = (p, i) => {
    const nome = `${maiuscula(p.modelo)}, ${r.modeloNome.toLowerCase()} ${nomeDe(p)}`;
    const nicho = g.nichos.find((n) => n.id === p.nicho);
    return `<article class="card${i ? "" : " principal"}" id="${ancora(p.titulo)}" data-nicho="${p.nicho}"><a class="card-tela" href="${esc(p.demo)}" ${externo} ${ev("testar", slug(p))} tabindex="-1" aria-hidden="true"><img src="${esc(p.imagem)}" alt="" loading="lazy" decoding="async" width="960" height="600"></a><div class="card-corpo"><p class="card-tag">${nicho ? `<span>${esc(nicho.nome)}</span>` : ""}<span>${esc(r.plano.replace("{plano}", nomePlano(p.plano)))}</span></p><h3>${esc(maiuscula(p.modelo))}</h3><p class="card-texto">${esc(p.descricao)}</p>${p.aviso ? `<small class="card-aviso">${esc(p.aviso)}</small>` : ""}<div class="card-acoes"><a class="btn btn-sec" ${usar(p)} ${ev("pedir", slug(p))} aria-label="${esc(`${r.usar}: ${nome}`)}">${esc(r.usar)}</a><a class="card-demo" href="${esc(p.demo)}" ${externo} ${ev("testar", slug(p))} aria-label="${esc(`${r.testar}: ${nome}`)}">${esc(r.testar)}</a></div></div></article>`;
  };

  // Planos: valor por periodicidade; sem preço em dados.js, "Peça um orçamento".
  const precoDe = (id) => PRECOS.find((x) => x.id === id);
  const economias = PRECOS.filter((x) => x.mensal && x.anual).map((x) => Math.round((1 - x.anual / (x.mensal * 12)) * 100));
  const economia = economias.length ? pl.economia.replace("{p}", Math.min(...economias)) : pl.economiaSemPreco;
  const valor = (p, periodo) => {
    if (p.proposta) return `<strong>${esc(p.proposta)}</strong>`;
    const v = precoDe(p.id)[periodo];
    if (!v) return `<strong>${esc(pl.semPreco)}</strong>`;
    return `<strong class="cifra">${esc(reais(v))}</strong> <span>${esc(periodo === "anual" ? pl.porAno : pl.porMes)}</span>${periodo === "anual" ? `<small>${esc(pl.equivale.replace("{v}", reais(Math.round(v / 12))))}</small>` : ""}`;
  };
  const plano = (p) => {
    const porPeriodo = (f) => ["mensal", "anual"].map((x) => `<span data-periodo="${x}"${x === "anual" ? " hidden" : ""}>${f(x)}</span>`).join("");
    const destino = (periodo) => ingles
      ? zap(pl.mensagem.replace("{plano}", p.nome).replace("{periodo}", pl[periodo].toLowerCase()))
      : `assinar/?plano=${p.id}&periodo=${periodo}`;
    return `<div class="plano${p.destaque ? " destaque" : ""}">${p.destaque ? `<p class="plano-selo">${esc(pl.selo)}</p>` : ""}<h3>${esc(p.nome)}</h3><p class="plano-para">${esc(p.para)}</p><p class="plano-preco">${porPeriodo((x) => valor(p, x))}</p><a class="btn${p.destaque ? "" : " btn-sec"}" href="${esc(destino("mensal"))}" data-mensal="${esc(destino("mensal"))}" data-anual="${esc(destino("anual"))}" ${ingles ? externo + " " : ""}${ev("plano", p.id)}>${esc(p.botao)}</a><p class="plano-risco">${p.risco ? esc(p.risco) : porPeriodo((x) => esc(x === "anual" ? pl.riscoAnual : pl.riscoMensal))}</p><ul class="itens">${p.inclui.map((t) => `<li>${esc(t)}</li>`).join("")}</ul></div>`;
  };

  const selo = d.confirmado ? "" : ` <small class="a-confirmar">${esc(d.aConfirmar)}</small>`;
  const cp = d.comparar, cb = d.combinados;
  // A tabela mostra só o que diferencia os planos; o que é igual nos dois primeiros vira uma lista curta.
  const iguais = pl.limites.filter((l) => l[1] === l[2]), mudam = pl.limites.filter((l) => l[1] !== l[2]);
  if (pl.limites.some((l) => l.length !== pl.itens.length + 1)) throw new Error(`"limites" precisa de um valor por plano em ${arqDados}`);
  const linhaComparar = ([tema, antes, depois, prova]) => {
    const m = prova && modeloDe(prova[0]);
    return `<tr><th scope="row">${esc(tema)}</th><td data-coluna="${esc(cp.antes)}">${esc(antes)}</td><td data-coluna="${esc(cp.depois)}">${esc(depois)}${m ? ` <a href="${esc(m.demo)}" ${externo} ${ev("testar", slug(m))}>${esc(prova[1])}</a>` : ""}</td></tr>`;
  };
  const at = d.atendimento;
  const linksServico = (quais) => PUBLICOS.filter(quais).map((s) => `<li><a href="${s.pasta}/">${esc(s.menu)}</a></li>`).join("");
  const partes = {
    head: `
  <title>${esc(b.titulo)}</title>
  <meta name="description" content="${esc(b.descricao)}">
  <link rel="canonical" href="${b.endereco}">
  <meta property="og:type" content="website">
  <meta property="og:locale" content="${ingles ? "en_US" : "pt_BR"}">
  ${alternativas}
  <meta property="og:url" content="${b.endereco}">
  <meta property="og:title" content="${esc(b.titulo)}">
  <meta property="og:description" content="${esc(b.descricao)}">
  <meta property="og:image" content="${RAIZ}assets/compartilhar.png">
  <meta name="twitter:card" content="summary_large_image">
  <script type="application/ld+json">${JSON.stringify(ld).replace(/</g, "\\u003c")}</script>
  `,
    abertura: `<p class="olho">${esc(d.olho)}</p><h1>${esc(d.chamada)}</h1><div class="hero-apoio"><p class="resumo">${esc(d.resumo)}</p><div class="acoes"><a href="${comprar}" class="btn" ${ev("plano", "nao-escolhido")}>${esc(r.assinar)}</a><a href="#projetos" class="btn btn-texto">${esc(r.nichos)}</a></div></div>`,
    palcoAbas: vitrine.map((p, i) => `<a href="${esc(p.demo)}" data-img="${esc(p.imagem)}" ${ev("testar", slug(p))}${i ? "" : ' aria-current="true"'}>${esc(p.vitrine)}</a>`).join(""),
    palcoPoster: `<img src="${esc(vitrine[0].imagem)}" alt="" width="960" height="600" decoding="async">`,
    palcoLink: `<a id="palcoAbrir" ${externo} ${ev("testar", slug(vitrine[0]))} href="${esc(vitrine[0].demo)}">${esc(r.telaCheia)}</a>`,
    beneficios: `<h2 class="titulo">${esc(d.beneficios.titulo)}</h2><div class="beneficios">${d.beneficios.itens.map(([t, x]) => `<div><h3>${esc(t)}</h3><p>${esc(x)}</p></div>`).join("")}</div>`,
    comparar: `<h2 class="titulo">${esc(cp.titulo)}</h2><p class="intro">${esc(cp.intro)}</p><table class="comparar"><thead><tr><td></td><th scope="col">${esc(cp.antes)}</th><th scope="col">${esc(cp.depois)}</th></tr></thead><tbody>${cp.linhas.map(linhaComparar).join("")}</tbody></table><p class="nota">${esc(cp.nota)}</p><div class="entrega"><h3>${esc(cp.entregaTitulo)}</h3><ul class="itens">${cp.entrega.map((t) => `<li>${esc(t)}</li>`).join("")}</ul></div>`,
    combinados: `<h2 class="titulo">${esc(cb.titulo)}${selo}</h2><div class="combinados">${cb.colunas.map(([t, itens]) => `<div><h3>${esc(t)}</h3><ul>${itens.map((x) => `<li>${esc(x)}</li>`).join("")}</ul></div>`).join("")}</div><p class="nota">${esc(cb.nota)}</p>`,
    filtros: `<h2 class="titulo">${esc(g.titulo)}</h2><p class="intro">${esc(g.intro)}</p><div class="filtros" id="filtros" role="group" aria-label="${esc(r.nichos)}">${[{ id: "todos", nome: g.todos }, ...g.nichos].map((n, i) => `<button type="button" data-nicho="${n.id}" ${ev("filtro", n.id)} aria-pressed="${!i}" aria-controls="listaProjetos">${esc(n.nome)}</button>`).join("")}</div><p class="contagem" id="contagem" aria-live="polite" data-texto="${esc(comTotal(g.contagem))}"></p>`,
    listaProjetos: modelos.map(cartao).join("\n"),
    verTodos: `<button type="button" class="btn btn-sec ver-todos" id="verTodos">${esc(comTotal(r.verTodos))}</button><div class="outros"><p>${esc(g.outro)} <a href="${esc(zap(d.mensagens.geral))}" ${externo} ${ev("whatsapp", "do-zero")}>${esc(g.botao)}</a></p><p>${esc(g.diagnostico)} <a href="${esc(zap(d.mensagens.diagnostico))}" ${externo} ${ev("diagnostico", "modelos")}>${esc(g.botaoDiagnostico)}</a></p></div>`,
    planos: `<div class="planos-topo"><div><h2 class="titulo">${esc(pl.titulo)}</h2><p class="intro">${esc(pl.intro)}</p></div><fieldset class="alternar" id="alternar"><legend class="so-leitor">${esc(pl.periodo)}</legend>${["mensal", "anual"].map((x, i) => `<label><input type="radio" name="periodo" value="${x}"${i ? "" : " checked"}><span>${esc(pl[x])}${i ? ` <small>${esc(economia)}</small>` : ""}</span></label>`).join("")}</fieldset></div><div class="planos" id="listaPlanos">${pl.itens.map(plano).join("")}</div><h3 class="limites-titulo">${esc(pl.limitesTitulo)}${selo}</h3><table class="limites"><thead><tr><td></td>${pl.itens.map((p) => `<th scope="col">${esc(p.nome)}</th>`).join("")}</tr></thead><tbody>${mudam.map(([nome, ...v]) => `<tr><th scope="row">${esc(nome)}</th>${v.map((x) => `<td>${esc(x)}</td>`).join("")}</tr>`).join("")}</tbody></table><div class="iguais"><h3>${esc(pl.iguaisTitulo)}</h3><dl>${iguais.map(([nome, v]) => `<div><dt>${esc(nome)}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl><p class="nota">${esc(pl.iguaisNota)}</p></div>`,
    processo: `<div class="lado"><h2 class="titulo">${esc(d.processo.titulo)}</h2><ol class="etapas">${d.processo.passos.map(([p, t, x]) => `<li><h3>${esc(t)}</h3><p>${esc(x)}</p><p class="etapa-prazo">${esc(p)}</p></li>`).join("")}</ol></div>`,
    atendimento: `<div class="atendimento"><div><h2 class="titulo">${esc(at.titulo)}</h2><p>${esc(at.texto)}</p><ul class="itens">${at.pontos.map((t) => `<li>${esc(t)}</li>`).join("")}</ul></div><figure><div class="provas">${at.provas.map(modeloDe).map((p) => `<img src="${esc(p.imagem)}" alt="${esc(`${r.modeloNome} ${nomeDe(p)}: ${p.modelo}`)}" loading="lazy" decoding="async" width="960" height="600">`).join("")}</div><figcaption>${esc(at.legenda)}</figcaption></figure></div>${at.casos.length ? `<h3 class="casos-titulo">${esc(at.tituloCasos)}</h3><div class="casos">${at.casos.map((x) => `<article>${x.imagem ? `<img src="${raiz}${esc(x.imagem)}" alt="" loading="lazy" width="960" height="600">` : ""}<h4>${esc(x.cliente)}</h4><p>${esc(x.resultado)}</p>${x.link ? `<a href="${esc(x.link)}" ${externo}>${esc(at.verCaso)}</a>` : ""}</article>`).join("")}</div>` : ""}`,
    duvidas: `<h2 class="titulo">${esc(d.duvidas.titulo)}</h2><div class="sv-perguntas">${d.duvidas.itens.map(([a, z], i) => `<details${i < 2 ? " open" : ""}><summary>${esc(a)}</summary><p>${esc(z)}</p></details>`).join("")}</div>`,
    pedido: `<h2 class="titulo">${esc(d.pedido.titulo)}</h2><p>${esc(d.pedido.texto)}</p><div class="acoes"><a class="btn" href="${comprar}" ${ev("plano", "nao-escolhido")}>${esc(r.assinar)}</a><a class="btn btn-sec" href="${esc(zap(d.mensagens.geral))}" ${externo} ${ev("whatsapp", "final")}>${esc(r.falar)}</a></div>`,
    barraPedir: `<a class="btn" href="${comprar}" ${ev("plano", "nao-escolhido")}>${esc(r.assinar)}</a>`,
    servicos: `<h2>${esc(d.rodape.negocios)}</h2><ul>${linksServico((s) => !s.geral)}</ul>`,
    servicosGerais: `<h2>${esc(d.rodape.servicos)}</h2><ul>${linksServico((s) => s.geral)}</ul>`,
    rodapeContato: `<h2>${esc(d.rodape.contato)}</h2><ul><li><a href="${esc(zap(d.mensagens.geral))}" ${externo} ${ev("whatsapp", "rodape")}>WhatsApp</a></li><li><a href="tel:+55${fone}" ${ev("telefone", "rodape")}>${esc(c.telefone)}</a></li><li><a href="mailto:${esc(c.email)}" ${ev("email", "rodape")}>${esc(c.email)}</a></li></ul>`,
    ano: new Date().getFullYear(),
    nomeRodape: esc(d.nome),
  };

  let html = readFileSync(arqHtml, "utf8");
  for (const [id, valor] of Object.entries(partes)) {
    const alvo = new RegExp(`(<!-- gerado:${id} -->)[\\s\\S]*?(<!-- /gerado:${id} -->)`);
    if (!alvo.test(html) && OPCIONAIS.includes(id)) continue; // seção removida da página
    if (!alvo.test(html)) throw new Error(`Marca "${id}" não encontrada no index.html`);
    html = html.replace(alvo, (_, a, z) => a + valor + z);
  }
  writeFileSync(arqHtml, html);
  return d;
}

// Página por tipo de cliente: mesmo visual da página inicial, sem depender do script.js.
function gerarServico(s, d) {
  const url = `${RAIZ}${s.pasta}/`;
  const demo = noAr(s.demo);
  const zap = esc(`https://wa.me/55${d.contato.telefone.replace(/\D/g, "")}?text=${encodeURIComponent(s.mensagem)}`);
  const externo = 'target="_blank" rel="noopener"';
  const ld = {
    "@context": "https://schema.org", "@type": "Service", name: s.chamada, serviceType: s.menu, description: s.descricao, url,
    areaServed: { "@type": "Country", name: "Brasil" },
    provider: { "@type": "Person", "@id": `${RAIZ}#pessoa`, name: d.nome, url: RAIZ },
  };
  mkdirSync(s.pasta, { recursive: true });
  writeFileSync(`${s.pasta}/index.html`, `<!DOCTYPE html>
<!-- Gerado por gerar.mjs a partir de servicos.js. Não edite aqui. -->
<html lang="pt-BR">
<head>
  <meta charset="UTF-8">
  <meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'sha256-' https://static.cloudflareinsights.com; style-src 'self'; font-src 'self'; img-src 'self' data:; connect-src 'self'; object-src 'none'; base-uri 'none'; form-action 'none'">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${esc(s.titulo)}</title>
  <meta name="description" content="${esc(s.descricao)}">
  <link rel="canonical" href="${url}">
  <meta property="og:type" content="website">
  <meta property="og:locale" content="pt_BR">
  <meta property="og:url" content="${url}">
  <meta property="og:title" content="${esc(s.titulo)}">
  <meta property="og:description" content="${esc(s.descricao)}">
  <meta property="og:image" content="${RAIZ}${s.previa}">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta name="twitter:card" content="summary_large_image">
  <script type="application/ld+json">${JSON.stringify(ld).replace(/</g, "\\u003c")}</script>
  <link rel="icon" href="data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><text y='.9em' font-size='90'>💻</text></svg>">
  <link rel="preload" href="../assets/fontes/manrope.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="preload" href="../assets/fontes/dm-sans.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="stylesheet" href="../style.css">
  <script>
    (function () {
      var t = null;
      try { t = localStorage.getItem("tema"); } catch (e) {}
      document.documentElement.dataset.tema = t || (matchMedia("(prefers-color-scheme: dark)").matches ? "escuro" : "claro");
    })();
  </script>
</head>
<body class="pagina-servico">
  <header class="topo">
    <nav class="container nav" aria-label="Principal">
      <a href="../" class="logo">greghi.dev</a>
      <a href="../#projetos" class="volta">Todos os modelos</a>
    </nav>
  </header>
  <main>
    <section class="container sv-topo">
      <div>
        <h1>${esc(s.chamada)}</h1>
        <p class="resumo">${esc(s.resumo)}</p>
        <div class="acoes">
          <a class="btn" href="${zap}" ${externo}>Pedir orçamento no WhatsApp</a>
          <a class="btn btn-sec" href="${demo}" ${externo}>Testar o modelo</a>
        </div>
      </div>
      <figure>
        <a href="${demo}" ${externo}><img src="../${s.imagem}" alt="${esc(s.alt)}" width="1200" height="${s.altura || 800}"></a>
        <figcaption>${esc(s.nomeDemo)} é um negócio fictício, criado para você testar.</figcaption>
      </figure>
    </section>

    <section class="container secao">
      <h2 class="titulo">${esc(s.tituloItens)}</h2>
      <dl class="sv-itens">${s.itens.map(([a, b]) => `<div><dt>${esc(a)}</dt><dd>${esc(b)}</dd></div>`).join("")}</dl>
    </section>

    <section class="container secao sv-duas">
      <div>
        <h2 class="titulo">Como funciona</h2>
        <ol class="sv-passos">
          <li>Você me conta pelo WhatsApp como o seu negócio atende hoje.</li>
          <li>Eu mando a proposta por escrito, com o que está incluído, o prazo e o valor.</li>
          <li>Você acompanha o site em um link de teste e pede os ajustes.</li>
          <li>Com a sua aprovação, o site vai ao ar.</li>
        </ol>
      </div>
      <div>
        <h2 class="titulo">O que eu preciso de você</h2>
        <ul class="sv-lista">${s.preciso.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>
        <p class="sv-nota">Não tem tudo? Começamos com o que houver.</p>
      </div>
    </section>

    <section class="container secao">
      <h2 class="titulo">Dúvidas comuns</h2>
      <div class="sv-perguntas">${s.perguntas.map(([a, b]) => `<details><summary>${esc(a)}</summary><p>${esc(b)}</p></details>`).join("")}</div>
    </section>

    <section class="faixa escura contato"><div class="container">
      <h2 class="titulo">Quer um assim para o seu negócio?</h2>
      <p>${esc(d.nome)}, engenheira de software formada pela UTFPR. Atendimento remoto, a partir de Piraju (SP).</p>
      <div class="acoes"><a class="btn" href="${zap}" ${externo}>Pedir orçamento no WhatsApp</a></div>
      <p class="sv-outros">Veja também: ${PUBLICOS.filter((o) => o !== s).map((o) => `<a href="../${o.pasta}/">${esc(o.menu)}</a>`).join("")}<a href="../#projetos">Outros modelos</a></p>
    </div></section>
  </main>
  <footer class="rodape escura"><p class="container">© ${new Date().getFullYear()} ${esc(d.nome)}</p></footer>
</body>
</html>
`);
}

// Título de busca, autoria e faixa com link nas demonstrações (modelos.js). Pode rodar quantas vezes quiser.
function marcarModelo(pasta, m, d) {
  const arq = `projetos/${pasta}/index.html`;
  const url = `${RAIZ_MODELOS}projetos/${pasta}/`;
  let html = readFileSync(arq, "utf8").replace(/\s*<!-- gerado:(modelo-\w+) -->[\s\S]*?<!-- \/gerado:\1 -->/g, "");
  const trocar = (de, para) => { if (!de.test(html)) throw new Error(`${de} não encontrado em ${arq}`); html = html.replace(de, para); };
  const descricao = html.match(/<meta name="description" content="([^"]*)"/)[1].replace(/&quot;/g, '"').replace(/&amp;/g, "&");
  const ld = { "@context": "https://schema.org", "@type": "WebPage", "@id": url, url, name: m.titulo, description: descricao, inLanguage: "pt-BR", isPartOf: { "@id": `${RAIZ}#site` }, author: { "@type": "Person", "@id": `${RAIZ}#pessoa`, name: d.nome, url: RAIZ } };
  trocar(/<title>[^<]*<\/title>/, () => `<title>${esc(m.titulo)}</title>`);
  trocar(/(<meta property="og:title" content=")[^"]*/, (_, a) => a + esc(m.titulo));
  trocar(/(<link rel="canonical" href=")[^"]*/, (_, a) => a + url);
  trocar(/(<meta property="og:url" content=")[^"]*/, (_, a) => a + url);
  // A faixa usa um arquivo de estilo do próprio site: a trava da página precisa aceitar 'self'.
  trocar(/style-src [^;"]*/, (r) => r.includes("'self'") ? r : r.replace("style-src ", "style-src 'self' "));
  trocar(/\s*<\/head>/, () => `\n<!-- gerado:modelo-head --><link rel="stylesheet" href="../comum/autora.css"><script type="application/ld+json">${JSON.stringify(ld).replace(/</g, "\\u003c")}</script><!-- /gerado:modelo-head -->\n</head>`);
  trocar(/\s*<\/body>/, () => `\n<!-- gerado:modelo-faixa --><p class="autora-modelo">Este é um modelo de site, com negócio fictício, criado por Ana Paula Greghi. <a href="${RAIZ}${m.ver[0]}/" target="_top">${esc(m.ver[1])}</a> <a href="${RAIZ}#projetos" target="_top">Ver todos os modelos</a></p><!-- /gerado:modelo-faixa -->\n</body>`);
  writeFileSync(arq, html);
}

// Libera o Google na trava da página só quando lib/config.js tem um ID de GA4; sem ID, tira de novo.
function liberarGa4(arq) {
  const ligado = /^\s*ga4: "G-[A-Z0-9]+"/m.test(readFileSync("lib/config.js", "utf8"));
  const HOSTS = {
    "script-src": "https://www.googletagmanager.com",
    "connect-src": "https://*.google-analytics.com https://*.analytics.google.com https://*.googletagmanager.com",
    "img-src": "https://*.google-analytics.com https://*.googletagmanager.com",
  };
  const html = readFileSync(arq, "utf8");
  const novo = html.replace(/(<meta http-equiv="Content-Security-Policy" content=")([^"]*)/, (_, a, csp) => a + Object.entries(HOSTS).reduce(
    (t, [regra, hosts]) => t.replace(` ${hosts}`, "").replace(new RegExp(`${regra} [^;]*`), (r) => (ligado ? `${r} ${hosts}` : r)), csp));
  if (novo !== html) writeFileSync(arq, novo);
}

// Troca os códigos sha256 da CSP pelos dos scripts e estilos que estão na página agora.
function atualizarCsp(arq) {
  const html = readFileSync(arq, "utf8");
  const codigos = (tag) => [...html.matchAll(new RegExp(`<${tag}(?![^>]*(?:\\ssrc=|ld\\+json))[^>]*>([\\s\\S]*?)</${tag}>`, "g"))]
    .map((m) => `'sha256-${createHash("sha256").update(m[1]).digest("base64")}'`).join(" ");
  const novo = html.replace(/(<meta http-equiv="Content-Security-Policy" content=")([^"]*)/, (_, a, csp) => a + ["script", "style"].reduce(
    (c, tag) => c.replace(new RegExp(`(${tag}-src [^;]*?)'sha256-[^']*'(?: 'sha256-[^']*')*`), (_, b) => b + codigos(tag)), csp));
  if (novo !== html) writeFileSync(arq, novo);
}

// Catálogo do checkout, lido pelo navegador e pelo servidor: só nomes e regras. O valor cobrado sai do banco.
function gravarCatalogo(d) {
  const planos = d.planos.itens.map((p, i) => ({ id: p.id, nome: p.nome, inclui: p.inclui, limites: d.planos.limites.map((l) => [l[0], l[i + 1]]), compra: !p.proposta, mensal: p.mensal || null, anual: p.anual || null }));
  const modelos = d.projetos.filter((p) => p.modelo).map((p) => ({ id: slug(p), nome: nomeDe(p), tipo: maiuscula(p.modelo), plano: p.plano, imagem: p.imagem }));
  if (new Set(modelos.map((m) => m.id)).size !== modelos.length) throw new Error("Dois modelos com o mesmo nome curto.");
  writeFileSync("lib/catalogo.js", `// Gerado por gerar.mjs a partir do dados.js e do lib/config.js. Não edite aqui.
export const PRIVACIDADE = ${JSON.stringify(readFileSync("lib/config.js", "utf8").match(/^\s*privacidade: "([^"]*)"/m)[1])}; // vazio: o servidor recusa pedidos
export const WHATSAPP = "55${d.contato.telefone.replace(/\D/g, "")}";
export const PLANOS = ${JSON.stringify(planos, null, 1)};
export const MODELOS = [
${modelos.map((m) => "  " + JSON.stringify(m)).join(",\n")},
];
`);
}

const gerados = IDIOMAS.map((i) => gerar(i.dados, i.html));
gravarCatalogo(gerados[0]);
SERVICOS.forEach((s) => gerarServico(s, gerados[0]));
Object.entries(MODELOS).forEach(([pasta, m]) => marcarModelo(pasta, m, gerados[0]));
["", "en/", "assinar/", "onboarding/", ...PUBLICOS.map((p) => `${p.pasta}/`), ...readdirSync("projetos", { withFileTypes: true }).filter((p) => p.isDirectory()).map((p) => `projetos/${p.name}/`)]
  .flatMap((p) => readdirSync(p || ".").filter((a) => a.endsWith(".html")).map((a) => p + a)).forEach(atualizarCsp);
["index.html", "en/index.html", "assinar/index.html", "onboarding/index.html"].forEach(liberarGa4);
const hoje = new Date().toISOString().slice(0, 10);
const paginas = [...IDIOMAS.map((i) => i.pasta), ...PUBLICOS.map((s) => `${s.pasta}/`)].map((p) => RAIZ + p);
const paginasModelos = Object.keys(MODELOS).map((m) => `${RAIZ_MODELOS}projetos/${m}/`);
const mapa = (urls) => `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => `  <url><loc>${u}</loc><lastmod>${hoje}</lastmod></url>`).join("\n")}
</urlset>
`;
writeFileSync("sitemap.xml", mapa(paginas));
writeFileSync("sitemap-modelos.xml", mapa(paginasModelos)); // o robots.txt, igual nos dois endereços, aponta os dois
console.log(`index.html e sitemap.xml atualizados (${gerados[0].projetos.filter((p) => p.modelo).length} modelos, ${paginas.length + paginasModelos.length} página(s)).`);
