// Gera o arquivo _headers da Cloudflare Pages: cabeçalhos de segurança em todo o site
// e uma Content-Security-Policy por pasta, liberando só os <script> embutidos que existem
// hoje em cada página (pelo hash SHA-256 de cada um). Script novo ou alterado sem rodar
// este arquivo de novo fica bloqueado pelo navegador.
// Uso: node gerar-cabecalhos.mjs   (rode depois do "node gerar.mjs", antes de enviar)
import { createHash } from "node:crypto";
import { readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join, posix } from "node:path";

const PULAR = new Set([".git", "node_modules"]);

// Vale para todos os arquivos do site.
const GERAIS = [
  "Strict-Transport-Security: max-age=63072000; includeSubDomains",
  "X-Content-Type-Options: nosniff",
  "X-Frame-Options: DENY",
  "Referrer-Policy: strict-origin-when-cross-origin",
  "Cross-Origin-Opener-Policy: same-origin",
  "Cross-Origin-Resource-Policy: same-site",
  "Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(), usb=(), serial=(), bluetooth=(), browsing-topics=()",
];

const csp = (hashes) => [
  "default-src 'self'",
  ["script-src 'self'", ...hashes.map((h) => `'sha256-${h}'`)].join(" "),
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com",
  "img-src 'self' data:",
  "connect-src 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  "base-uri 'self'",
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

// pasta -> hashes de todas as páginas .html daquela pasta
const porPasta = new Map();
function percorrer(pasta) {
  for (const nome of readdirSync(pasta)) {
    if (PULAR.has(nome)) continue;
    const caminho = join(pasta, nome);
    if (statSync(caminho).isDirectory()) { percorrer(caminho); continue; }
    if (!nome.endsWith(".html")) continue;
    const chave = pasta === "." ? "" : pasta.split("\\").join("/");
    const conjunto = porPasta.get(chave) || new Set();
    for (const h of scriptsEmbutidos(readFileSync(caminho, "utf8"))) conjunto.add(h);
    porPasta.set(chave, conjunto);
  }
}
percorrer(".");

const blocos = [["/*", GERAIS]];
for (const [pasta, hashes] of [...porPasta].sort()) {
  const valor = "Content-Security-Policy: " + csp([...hashes].sort());
  if (pasta === "") {
    // Só as páginas da raiz: "/*" pegaria as subpastas também.
    for (const rota of ["/", "/index.html", "/index"]) blocos.push([rota, [valor]]);
  } else {
    blocos.push([posix.join("/", pasta, "*"), [valor]]);
  }
}
if (blocos.length > 100) throw new Error(`A Cloudflare aceita até 100 regras no _headers; ficaram ${blocos.length}.`);

const texto = "# Gerado por gerar-cabecalhos.mjs. Não edite à mão.\n" +
  blocos.map(([rota, linhas]) => rota + "\n" + linhas.map((l) => "  " + l).join("\n")).join("\n\n") + "\n";
for (const linha of texto.split("\n")) if (linha.length > 2000) throw new Error("Linha com mais de 2.000 caracteres no _headers.");
writeFileSync("_headers", texto);
console.log(`_headers gravado: ${blocos.length} regras, ${porPasta.size} pastas com página.`);
