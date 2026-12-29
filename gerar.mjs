// Grava o conteúdo de cada idioma (dados.js e en/dados.js) no index.html e no en/index.html, e atualiza o sitemap.xml.
// Também cria as páginas por tipo de cliente (servicos.js), uma pasta para cada.
// No fim, recalcula a trava de segurança (CSP) das páginas: sem isso, um script alterado deixa de rodar.
// Uso: node gerar.mjs
import { createHash } from "node:crypto";
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";

// Cada idioma tem o seu arquivo de dados e a sua página.
// Partes que a página pode não ter (a versão em inglês não tem os links das páginas de serviço).
const OPCIONAIS = ["servicos", "servicosGerais"];
const SERVICOS = new Function(readFileSync("servicos.js", "utf8") + "\nreturn SERVICOS;")();
// Páginas de público feitas à mão, com visual próprio: entram só nos links e no sitemap.
const PUBLICOS = [...SERVICOS, { pasta: "psicologos", menu: "Psicólogo" }];
const MODELOS = new Function(readFileSync("modelos.js", "utf8") + "\nreturn MODELOS;")();
const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const RAIZ = "https://greghi.dev/";
const IDIOMAS = [
  { idioma: "pt-BR", dados: "dados.js", html: "index.html", pasta: "" },
  { idioma: "en", dados: "en/dados.js", html: "en/index.html", pasta: "en/" },
];

// Ícones dos tipos de site (campo "icone" em "ofertas"): traço único, 24 x 24.
const ICONES = {
  sacola: "M5 8h14l1 12H4L5 8Zm4 0V6.5a3 3 0 0 1 6 0V8",
  conversa: "M4 5h16v11H10l-5 4v-4H4V5Zm4 4h8M8 12h5",
  calendario: "M4 6h16v14H4V6Zm0 4.5h16M8 3.5V7m8-3.5V7m-7 8 2 2 4-4",
  vitrine: "M4 5h16v14H4V5Zm0 4h16M7.5 12.5h4v3.5h-4v-3.5Zm7 0h2.5m-2.5 3.5h2.5",
  megafone: "M4 10v4h3l9 4.5v-13L7 10H4Zm3 4 1.5 5.5H11L9.8 15.400M19 9.500a3.500 3.500 0 0 1 0 5",
  prancheta: "M6 5h12v15H6V5Zm3 0V3.500h6V5m-6.500 7 1.500 1.500 2.500-2.500m1.500.500h2M9 16.500h6",
};
const icone = (nome) => `<svg class="icone" viewBox="0 0 24 24" aria-hidden="true"><path d="${ICONES[nome]}"/></svg>`;

function gerar(arqDados, arqHtml) {
  const d = new Function(readFileSync(arqDados, "utf8") + "\nreturn DADOS;")();
  const b = d.busca;
  const r = d.rotulos;
  const alternativas = IDIOMAS.map((i) => `<link rel="alternate" hreflang="${i.idioma}" href="${RAIZ}${i.pasta}">`).join("\n  ") +
    `\n  <link rel="alternate" hreflang="x-default" href="${RAIZ}">`;
  const externo = 'target="_blank" rel="noopener"';
  // "Nome · tipo de projeto": no card, o título é o "modelo" (o que está à venda) e o nome vai na linha de baixo.
  const nomeDe = (p) => p.titulo.split(" · ")[0];
  const maiuscula = (t) => t[0].toUpperCase() + t.slice(1);
  const ancora = (t) => "p-" + t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  // À venda: todo projeto com "modelo". Cada um precisa de demonstração e de um tipo, e de um só.
  const modelos = d.projetos.filter((p) => p.modelo);
  const comTotal = (t) => t.replace("{total}", modelos.length);
  const tipoDe = (p) => {
    const tipos = d.ofertas.itens.flatMap((o, i) => (o.modelos.includes(nomeDe(p)) ? [i] : []));
    if (tipos.length !== 1 || !p.demo) throw new Error(`"${nomeDe(p)}" precisa de demonstração e de um tipo só em "ofertas" (${arqDados})`);
    return tipos[0];
  };
  d.ofertas.itens.flatMap((o) => o.modelos).forEach((nome) => {
    if (!modelos.some((p) => nomeDe(p) === nome)) throw new Error(`"ofertas" cita "${nome}", que não está à venda em ${arqDados}`);
  });
  // Abas da abertura: modelos com "vitrine", que precisam rodar dentro do próprio site.
  const vitrine = modelos.filter((p) => p.vitrine);

  const pessoa = {
    "@type": "Person",
    "@id": b.endereco + "#pessoa",
    name: d.nome,
    jobTitle: d.cargo,
    description: b.descricao,
    url: b.endereco,
    address: { "@type": "PostalAddress", addressLocality: b.cidade, addressRegion: b.estado, addressCountry: "BR" },
    alumniOf: { "@type": "CollegeOrUniversity", name: "Universidade Tecnológica Federal do Paraná (UTFPR)" },
    knowsAbout: d.ofertas.itens.map((o) => o.tipo),
    sameAs: [d.contato.github],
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
      pessoa,
    ],
  };

  const fone = (d.contato.telefone || "").replace(/\D/g, "");
  const c = d.contato;
  const zap = (texto) => `https://wa.me/55${fone}?text=${encodeURIComponent(texto)}`;
  const pedir = (p) => esc(zap(d.mensagens.modelo.replace("{modelo}", p.modelo).replace("{nome}", nomeDe(p))));
  // data-ev: o que o contador de cliques registra (script.js e servidor/cliques.js): "evento|alvo"
  const ev = (evento, alvo) => `data-ev="${evento}|${alvo}"`;
  const slug = (p) => ancora(nomeDe(p)).slice(2);
  const cartao = (p) => {
    if (!p.ideal) throw new Error(`"${nomeDe(p)}" precisa de "ideal" em ${arqDados}`);
    const nome = `${maiuscula(p.modelo)}, ${r.modeloNome.toLowerCase()} ${nomeDe(p)}`;
    return `<article class="card" id="${ancora(p.titulo)}" data-tipo="${tipoDe(p)}"><a class="card-tela" href="${esc(p.demo)}" ${externo} ${ev("testar", slug(p))} tabindex="-1" aria-hidden="true"><img src="${esc(p.imagem)}" alt="" loading="lazy" width="960" height="600"></a><div class="card-corpo"><h3>${esc(maiuscula(p.modelo))}</h3><p class="card-tipo">${esc(`${r.modeloNome} ${nomeDe(p)}`)}</p><p class="card-texto">${esc(p.descricao)}</p><p class="card-ideal">${esc(`${r.ideal}: ${p.ideal}.`)}</p>${p.aviso ? `<small class="card-aviso">${esc(p.aviso)}</small>` : ""}<div class="card-acoes"><a class="btn btn-sec" href="${esc(p.demo)}" ${externo} ${ev("testar", slug(p))} aria-label="${esc(`${r.testar}: ${nome}`)}">${esc(r.testar)}</a><a class="card-pedir" href="${pedir(p)}" ${externo} ${ev("pedir", slug(p))} aria-label="${esc(`${r.similar}: ${nome}`)}">${esc(r.similar)}</a></div></div></article>`;
  };
  const o = d.ofertas;
  const linksServico = (quais) => PUBLICOS.filter(quais).map((s) => `<li><a href="${s.pasta}/">${esc(s.menu)}</a></li>`).join("");
  const partes = {
    head: `
  <title>${esc(b.titulo)}</title>
  <meta name="description" content="${esc(b.descricao)}">
  <link rel="canonical" href="${b.endereco}">
  <meta property="og:type" content="website">
  <meta property="og:locale" content="${d.idioma === "en" ? "en_US" : "pt_BR"}">
  ${alternativas}
  <meta property="og:url" content="${b.endereco}">
  <meta property="og:title" content="${esc(b.titulo)}">
  <meta property="og:description" content="${esc(b.descricao)}">
  <meta property="og:image" content="${RAIZ}assets/compartilhar.png">
  <meta name="twitter:card" content="summary_large_image">
  <script type="application/ld+json">${JSON.stringify(ld).replace(/</g, "\\u003c")}</script>
  `,
    chamada: esc(d.chamada),
    resumo: esc(comTotal(d.resumo)),
    selo: esc(d.selo),
    acoesAbertura: `<a href="#projetos" class="btn">${esc(r.escolher)}</a><a href="${esc(zap(d.mensagens.geral))}" ${externo} ${ev("whatsapp", "abertura")} class="btn btn-texto">${esc(r.falar)}</a>`,
    barraPedir: `<a class="btn" href="${esc(zap(d.mensagens.orcamento))}" ${externo} ${ev("whatsapp", "barra")}>${esc(r.pedirZap)}</a>`,
    palcoAbas: vitrine.map((p, i) => `<a href="${esc(p.demo)}" data-img="${esc(p.imagem)}" data-pedir="${pedir(p)}" ${ev("testar", slug(p))}${i ? "" : ' aria-current="true"'}>${esc(p.vitrine)}</a>`).join(""),
    palcoPoster: `<img src="${esc(vitrine[0].imagem)}" alt="">`,
    palcoLink: `<a id="palcoAbrir" ${externo} ${ev("testar", slug(vitrine[0]))} href="${esc(vitrine[0].demo)}">${esc(r.telaCheia)}</a><a id="palcoPedir" ${externo} ${ev("pedir", slug(vitrine[0]))} href="${pedir(vitrine[0])}">${esc(r.pedir)}</a>`,
    tipos: `<h2 class="titulo">${esc(o.titulo)}</h2><p class="tipos-intro">${esc(o.intro)}</p><div class="tipos" id="tipos">${o.itens.map((t, i) => `<button type="button" class="tipo" ${ev("filtro", t.icone)} data-tipo="${i}" aria-pressed="false" aria-controls="listaProjetos">${icone(t.icone)}<strong>${esc(t.titulo)}</strong><span class="tipo-qtd" aria-hidden="true">${t.modelos.length}</span></button>`).join("")}</div><div class="resultado" id="resultado"><div id="tipoTextos" aria-live="polite">${o.itens.map((t, i) => `<div class="tipo-texto" data-tipo="${i}"><h3>${esc(t.tipo)}</h3><p>${esc(t.texto)}</p><p>${esc(o.para)}: ${esc(t.para)}.</p></div>`).join("")}<p class="contagem" id="contagem" data-texto="${esc(comTotal(o.contagem))}"></p></div><button type="button" class="btn btn-sec" id="limpar" hidden>${esc(o.limpar)}</button></div>`,
    listaProjetos: modelos.map(cartao).join("\n"),
    verTodos: `<button type="button" class="btn btn-sec ver-todos" id="verTodos">${esc(comTotal(r.verTodos))}</button><div class="oferta-outro"><p>${esc(o.outro)}</p><a class="btn btn-sec" href="${esc(zap(d.mensagens.geral))}" ${externo} ${ev("whatsapp", "do-zero")}>${esc(o.botao)}</a></div><div class="oferta-outro"><p>${esc(o.diagnostico)}</p><a class="btn btn-sec" href="${esc(zap(d.mensagens.diagnostico))}" ${externo} ${ev("diagnostico", "modelos")}>${esc(o.botaoDiagnostico)}</a></div>`,
    comoFunciona: `<h2 class="titulo">${esc(d.comoFunciona.titulo)}</h2><div class="como"><ol class="etapas">${d.comoFunciona.passos.map(([t, x]) => `<li><h3>${esc(t)}</h3><p>${esc(x)}</p></li>`).join("")}</ol><div class="recebe"><h3>${esc(d.comoFunciona.tituloInclui)}</h3><ul class="itens">${d.comoFunciona.inclui.map((t) => `<li>${esc(t)}</li>`).join("")}</ul></div></div><div class="planos-topo" id="planos"><h2 class="titulo">${esc(d.planos.titulo)}</h2><p class="tipos-intro">${esc(d.planos.intro)}</p></div><div class="planos">${d.planos.itens.map((p) => `<div class="plano"><h3>${esc(p.nome)}</h3><p>${esc(p.para)}</p><ul class="itens">${p.inclui.map((t) => `<li>${esc(t)}</li>`).join("")}</ul><a class="btn btn-sec" href="${esc(zap(d.planos.mensagem.replace("{plano}", p.nome)))}" ${externo} ${ev("pedir", "plano-" + ancora(p.nome).slice(2))} aria-label="${esc(`${d.planos.botao}: ${p.nome}`)}">${esc(d.planos.botao)}</a></div>`).join("")}</div><p class="planos-nota">${esc(d.planos.nota)}</p>`,
    duvidas: `<h2 class="titulo">${esc(d.duvidas.titulo)}</h2><div class="sv-perguntas">${d.duvidas.itens.map(([a, z], i) => `<details${i < 2 ? " open" : ""}><summary>${esc(a)}</summary><p>${esc(z)}</p></details>`).join("")}</div>`,
    pedido: `<h2 class="titulo">${esc(d.pedido.titulo)}</h2><p>${esc(d.pedido.texto)}</p>`,
    servicos: `<h2>${esc(d.rodape.negocios)}</h2><ul>${linksServico((s) => !s.geral)}</ul>`,
    servicosGerais: `<h2>${esc(d.rodape.servicos)}</h2><ul>${linksServico((s) => s.geral)}</ul>`,
    rodapeContato: `<h2>${esc(d.rodape.contato)}</h2><ul><li><a href="${esc(zap(d.mensagens.geral))}" ${externo} ${ev("whatsapp", "rodape")}>WhatsApp</a></li><li><a href="tel:+55${fone}" ${ev("telefone", "rodape")}>${esc(c.telefone)}</a></li><li><a href="mailto:${esc(c.email)}" ${ev("email", "rodape")}>${esc(c.email)}</a></li></ul>`,
    listaContato: [
      `<a class="btn" href="${esc(zap(d.mensagens.orcamento))}" ${externo} ${ev("whatsapp", "final")}>${esc(r.pedirZap)}</a>`,
      `<a class="btn btn-sec" href="mailto:${esc(c.email)}" ${ev("email", "final")}>E-mail</a>`,
    ].join("\n"),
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
  const demo = /^https?:/.test(s.demo) ? s.demo : `../${s.demo}`;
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

    <section class="container secao contato">
      <h2 class="titulo">Quer um assim para o seu negócio?</h2>
      <p>${esc(d.nome)}, engenheira de software formada pela UTFPR. Atendimento remoto, a partir de Piraju (SP).</p>
      <div class="acoes centro"><a class="btn" href="${zap}" ${externo}>Pedir orçamento no WhatsApp</a></div>
      <p class="sv-outros">Veja também: ${PUBLICOS.filter((o) => o !== s).map((o) => `<a href="../${o.pasta}/">${esc(o.menu)}</a>`).join("")}<a href="../#projetos">Outros modelos</a></p>
    </section>
  </main>
  <footer class="rodape"><p>© ${new Date().getFullYear()} ${esc(d.nome)}</p></footer>
</body>
</html>
`);
}

// Título de busca, autoria e faixa com link nas demonstrações (modelos.js). Pode rodar quantas vezes quiser.
function marcarModelo(pasta, m, d) {
  const arq = `projetos/${pasta}/index.html`;
  const url = `${RAIZ}projetos/${pasta}/`;
  let html = readFileSync(arq, "utf8").replace(/\s*<!-- gerado:(modelo-\w+) -->[\s\S]*?<!-- \/gerado:\1 -->/g, "");
  const trocar = (de, para) => { if (!de.test(html)) throw new Error(`${de} não encontrado em ${arq}`); html = html.replace(de, para); };
  const descricao = html.match(/<meta name="description" content="([^"]*)"/)[1].replace(/&quot;/g, '"').replace(/&amp;/g, "&");
  const ld = { "@context": "https://schema.org", "@type": "WebPage", "@id": url, url, name: m.titulo, description: descricao, inLanguage: "pt-BR", isPartOf: { "@id": `${RAIZ}#site` }, author: { "@type": "Person", "@id": `${RAIZ}#pessoa`, name: d.nome, url: RAIZ } };
  trocar(/<title>[^<]*<\/title>/, () => `<title>${esc(m.titulo)}</title>`);
  trocar(/(<meta property="og:title" content=")[^"]*/, (_, a) => a + esc(m.titulo));
  // A faixa usa um arquivo de estilo do próprio site: a trava da página precisa aceitar 'self'.
  trocar(/style-src [^;"]*/, (r) => r.includes("'self'") ? r : r.replace("style-src ", "style-src 'self' "));
  trocar(/\s*<\/head>/, () => `\n<!-- gerado:modelo-head --><link rel="stylesheet" href="../comum/autora.css"><script type="application/ld+json">${JSON.stringify(ld).replace(/</g, "\\u003c")}</script><!-- /gerado:modelo-head -->\n</head>`);
  trocar(/\s*<\/body>/, () => `\n<!-- gerado:modelo-faixa --><p class="autora-modelo">Este é um modelo de site, com negócio fictício, criado por Ana Paula Greghi. <a href="../../${m.ver[0]}/" target="_top">${esc(m.ver[1])}</a> <a href="../../#projetos" target="_top">Ver todos os modelos</a></p><!-- /gerado:modelo-faixa -->\n</body>`);
  writeFileSync(arq, html);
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

const gerados = IDIOMAS.map((i) => gerar(i.dados, i.html));
SERVICOS.forEach((s) => gerarServico(s, gerados[0]));
Object.entries(MODELOS).forEach(([pasta, m]) => marcarModelo(pasta, m, gerados[0]));
["", "en/", ...PUBLICOS.map((p) => `${p.pasta}/`), ...readdirSync("projetos", { withFileTypes: true }).filter((p) => p.isDirectory()).map((p) => `projetos/${p.name}/`)]
  .flatMap((p) => readdirSync(p || ".").filter((a) => a.endsWith(".html")).map((a) => p + a)).forEach(atualizarCsp);
const hoje = new Date().toISOString().slice(0, 10);
const paginas = [...IDIOMAS.map((i) => i.pasta), ...PUBLICOS.map((s) => `${s.pasta}/`), ...Object.keys(MODELOS).map((m) => `projetos/${m}/`)];
writeFileSync("sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${paginas.map((p) => `  <url><loc>${RAIZ}${p}</loc><lastmod>${hoje}</lastmod></url>`).join("\n")}
</urlset>
`);
console.log(`index.html e sitemap.xml atualizados (${gerados[0].projetos.filter((p) => p.modelo).length} modelos, ${paginas.length} página(s)).`);
