// Gera o arquivo _headers da Cloudflare Pages: cabeçalhos de segurança em todo o site
// e uma Content-Security-Policy por pasta, liberando só os <script> embutidos que existem
// hoje em cada página (pelo hash SHA-256 de cada um). Script novo ou alterado sem rodar
// este arquivo de novo fica bloqueado pelo navegador.
// Também grava servidor/alvos.js: os cliques (data-ev) que existem nas páginas e que o contador aceita.
// Uso: node gerar-cabecalhos.mjs              (rode depois do "node gerar.mjs", antes de enviar)
//      node gerar-cabecalhos.mjs --conferir   (não grava; dá erro se algo estiver desatualizado ou se uma página
//                                              estiver sem CSP. O wrangler.jsonc roda isto antes de publicar.)
import { createHash } from "node:crypto";
import { readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join, posix } from "node:path";
import { CABECALHOS } from "./servidor/comum.js";
import { LOJA } from "./servidor/enderecos.js";

const PULAR = new Set([".git", "node_modules"]);

// Vale para todos os arquivos do site.
const GERAIS = Object.entries(CABECALHOS).map(([nome, valor]) => `${nome}: ${valor}`);

const ESTILO_PADRAO = ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"];
const csp = (hashes, conexoes, estilos, moldura, google, quadros, blob) => [
  "default-src 'self'",
  // cloudflareinsights: contador de visitas (Web Analytics) que a própria Cloudflare põe na página; ele envia para /cdn-cgi/rum, no site
  ["script-src 'self' https://static.cloudflareinsights.com", ...google.script, ...hashes.map((h) => `'sha256-${h}'`)].join(" "),
  "style-src " + estilos.join(" "),
  "font-src 'self' https://fonts.gstatic.com",
  ["img-src 'self' data:", ...(blob ? ["blob:"] : []), ...google.imagem].join(" "),
  ["connect-src 'self'", ...conexoes].join(" "),
  ...(quadros.length ? ["frame-src " + quadros.join(" ")] : []),
  "form-action 'self'",
  `frame-ancestors ${moldura}`,
  "base-uri 'none'",
  "object-src 'none'",
  "upgrade-insecure-requests",
].join("; ");

// Conteúdo de cada <script> embutido que o navegador executa (ignora src= e tipos de dados, como ld+json).
function scriptsEmbutidos(html) {
  const lista = [];
  for (const m of html.matchAll(/<script(\s[^>]*)?>([\s\S]*?)<\/script>/gi)) {
    const attrs = m[1] || "";
    if (/\ssrc\s*=/i.test(attrs)) continue;
    const tipo = (attrs.match(/\stype\s*=\s*["']?([^"'\s>]+)/i) || [])[1];
    if (tipo && !/^(text\/javascript|module|application\/javascript)$/i.test(tipo)) continue;
    lista.push(createHash("sha256").update(m[2], "utf8").digest("base64"));
  }
  return lista;
}

// Endereços https que a própria página libera no connect-src da CSP em <meta> (ex.: a consulta de senha
// vazada das demos com login). O cabeçalho precisa liberar os mesmos, senão o navegador bloqueia.
const metaCsp = (html) => (html.match(/<meta\s+http-equiv="Content-Security-Policy"\s+content="([^"]*)"/i) || [])[1] || "";
const regraCsp = (html, nome) => ((metaCsp(html).match(new RegExp("(?:^|;)\\s*" + nome + "\\s+([^;]*)", "i")) || [])[1] || "").split(/\s+/).filter(Boolean);
// GA4: a <meta> só traz os endereços do Google quando lib/config.js tem um ID (gerar.mjs).
const googleDaPagina = (html) => ({ script: regraCsp(html, "script-src").filter((o) => o === "https://www.googletagmanager.com"), imagem: regraCsp(html, "img-src").filter((o) => /^https:\/\/\*\.google/.test(o)) });
const conexoesDaPagina = (html) => regraCsp(html, "connect-src").filter((o) => /^https:\/\/(\*\.)?[a-z0-9.-]+$/i.test(o));

// blob: em imagem só na pasta da página que pede na <meta> (fotos que a própria pessoa escolheu, como no Morada Serra).
const usaBlob = (html) => regraCsp(html, "img-src").includes("blob:");

// O cabeçalho fica tão rígido quanto a <meta>: só libera estilo embutido na pasta em que alguma página precisa dele.
function estilosDaPasta(listas) {
  if (listas.some((l) => !l.length || l.includes("'unsafe-inline'"))) return ESTILO_PADRAO;
  return [...new Set(listas.flat())].sort();
}

// pasta -> hashes e conexões de todas as páginas .html daquela pasta
const porPasta = new Map();
// Cliques e etapas que saem de script (script.js, assinar/ e onboarding/), sem data-ev no HTML.
const DE_SCRIPT = ["mensal", "anual"].map((x) => `periodo|${x}`).concat(["checkout", "assinatura", "briefing"].flatMap((e) => ["essencial", "profissional"].map((p) => `${e}|${p}`)));
const semCsp = [], soltas = [], alvos = new Set(DE_SCRIPT);
function percorrer(pasta) {
  for (const nome of readdirSync(pasta)) {
    if (PULAR.has(nome)) continue;
    const caminho = join(pasta, nome);
    if (statSync(caminho).isDirectory()) { percorrer(caminho); continue; }
    if (!nome.endsWith(".html")) continue;
    const chave = pasta === "." ? "" : pasta.split("\\").join("/");
    const html = readFileSync(caminho, "utf8");
    if (/^\s*(google-site-verification:|$)/.test(html)) continue; // arquivos de verificação do Google: não são páginas
    if (!metaCsp(html)) semCsp.push(caminho);
    if (nome !== "index.html") soltas.push("/" + caminho.split("\\").join("/").replace(/\.html$/, ""));
    for (const m of html.matchAll(/data-ev="([a-z]+\|[a-z0-9-]{1,40})"/g)) alvos.add(m[1]);
    const conjunto = porPasta.get(chave) || { hashes: new Set(), conexoes: new Set(), estilos: [], quadros: new Set(), google: { script: [], imagem: [] } };
    const google = googleDaPagina(html);
    if (google.script.length) conjunto.google = google;
    conjunto.blob ||= usaBlob(html);
    conjunto.estilos.push(regraCsp(html, "style-src"));
    for (const q of regraCsp(html, "frame-src")) conjunto.quadros.add(q);
    for (const h of scriptsEmbutidos(html)) conjunto.hashes.add(h);
    for (const c of conexoesDaPagina(html)) conjunto.conexoes.add(c);
    porPasta.set(chave, conjunto);
  }
}
percorrer(".");

// Páginas em que a pessoa informa dados: nada em cache e nenhum endereço delas vaza para outro site.
// "! Nome" retira o valor geral antes de pôr o novo; sem isso a Cloudflare junta os dois.
const COM_DADOS = new Set(["assinar", "onboarding"]);
const RESERVADO = ["! Referrer-Policy", "Referrer-Policy: no-referrer", "! Cache-Control", "Cache-Control: no-store"];

// A Cloudflare não informa a codificação sozinha. As páginas terminam em "/", menos as soltas (ex.: /projetos/curso/membros).
const tipo = (t) => ["! Content-Type", `Content-Type: ${t}; charset=utf-8`];
const TIPOS = [["/*.js", tipo("text/javascript")], ["/*.css", tipo("text/css")], ["/", tipo("text/html")], ["/*/", tipo("text/html")], ...soltas.sort().map((rota) => [rota, tipo("text/html")])];

// Quem pode abrir uma demonstração em um quadro: a página inicial, no endereço principal e na cópia do GitHub Pages.
const EMBUTEM = `'self' ${LOJA} ${LOJA.replace("//", "//www.")} https://greghiapm.github.io`;

const blocos = [["/*", GERAIS]];
for (const [pasta, { hashes, conexoes, estilos, google, quadros, blob }] of [...porPasta].sort()) {
  const valor = "Content-Security-Policy: " + csp([...hashes].sort(), [...conexoes].sort(), estilosDaPasta(estilos),
    // A vitrine da página inicial abre as demonstrações em um quadro; as outras páginas ninguém pode embutir.
    pasta.startsWith("projetos/") ? EMBUTEM : "'none'", google, [...quadros], blob);
  if (pasta === "") {
    // Só as páginas da raiz: "/*" pegaria as subpastas também.
    for (const rota of ["/", "/index.html", "/index"]) blocos.push([rota, [valor]]);
  } else {
    blocos.push([posix.join("/", pasta, "*"), [valor, ...(COM_DADOS.has(pasta) ? RESERVADO : []), ...(pasta.startsWith("projetos/") ? ["! X-Frame-Options"] : [])]]);
  }
}
// Uma regra só por endereço: a raiz já tem a dela
for (const [rota, linhas] of TIPOS) { const igual = blocos.find((b) => b[0] === rota); igual ? igual[1].push(...linhas) : blocos.push([rota, linhas]); }
if (blocos.length > 100) throw new Error(`A Cloudflare aceita até 100 regras no _headers; ficaram ${blocos.length}.`);

const texto = "# Gerado por gerar-cabecalhos.mjs. Não edite à mão.\n" +
  blocos.map(([rota, linhas]) => rota + "\n" + linhas.map((l) => "  " + l).join("\n")).join("\n\n") + "\n";
for (const linha of texto.split("\n")) if (linha.length > 2000) throw new Error("Linha com mais de 2.000 caracteres no _headers.");

const textoAlvos = "// Gerado por gerar-cabecalhos.mjs a partir dos data-ev das páginas. Não edite à mão.\n" +
  "export const ALVOS = " + JSON.stringify([...alvos].sort(), null, 2) + ";\n";
const SAIDAS = [["_headers", texto], ["servidor/alvos.js", textoAlvos]];
if (semCsp.length) console.warn("Sem Content-Security-Policy em <meta> (a cópia do GitHub Pages fica sem proteção): " + semCsp.join(", "));

if (process.argv.includes("--conferir")) {
  if (readFileSync("index.html", "utf8").includes('class="a-confirmar"')) {
    console.error('Os prazos, limites e condições ainda são proposta. Confirme com a Ana, troque "confirmado" para true em dados.js e en/dados.js e rode "npm run gerar".');
    process.exit(1);
  }
  const ler = (arq) => { try { return readFileSync(arq, "utf8").replaceAll("\r\n", "\n"); } catch { return null; } };
  const velhos = SAIDAS.filter(([arq, novo]) => ler(arq) !== novo).map(([arq]) => arq);
  if (velhos.length) {
    console.error(`Desatualizado: ${velhos.join(", ")}. Rode "node gerar-cabecalhos.mjs" e envie de novo.`);
    process.exit(1);
  }
  console.log("Cabeçalhos e contador em dia.");
} else {
  for (const [arq, novo] of SAIDAS) writeFileSync(arq, novo);
  console.log(`_headers gravado: ${blocos.length} regras, ${porPasta.size} pastas com página. Contador: ${alvos.size} cliques.`);
}
