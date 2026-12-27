// Passa o site para um domínio próprio no GitHub Pages.
// Uso: node trocar-dominio.mjs seudominio.com.br
// O que faz:
//  troca "https://greghiapm.github.io" pelo endereço novo em todos os arquivos de texto
//     (canonical, hreflang, sitemap, robots, dados de busca, links internos).
// Links para o código no GitHub (github.com/greghiapm/greghiapm.github.io/...) não mudam, nem os
// sites que continuam no GitHub Pages (FICAM_NO_GITHUB), como os da clínica com login.
// Depois rode "node gerar.mjs" e "node gerar-cabecalhos.mjs" e confira com "git diff" antes de enviar.
import { readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { extname, join } from "node:path";

const dominio = (process.argv[2] || "").trim().toLowerCase().replace(/^https?:\/\//, "").replace(/\/+$/, "");
if (!/^(?!-)[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(dominio) || dominio.endsWith("github.io")) {
  console.error("Informe o domínio, por exemplo: node trocar-dominio.mjs anagreghi.com.br");
  process.exit(1);
}
const NOVO = "https://" + dominio;
const FICAM_NO_GITHUB = ["clinica-psicologia", "clinic-site"];
const PADRAO = new RegExp("https://greghiapm\\.github\\.io(?!/(" + FICAM_NO_GITHUB.join("|") + ")(?=[/\"'?#\\s]|$))", "g");
const TEXTO = new Set([".html", ".js", ".mjs", ".css", ".xml", ".txt", ".json", ".md", ".webmanifest"]);
const PULAR = new Set([".git", "node_modules"]);

let arquivos = 0, trocas = 0;
function percorrer(pasta) {
  for (const nome of readdirSync(pasta)) {
    if (PULAR.has(nome)) continue;
    const caminho = join(pasta, nome);
    if (statSync(caminho).isDirectory()) { percorrer(caminho); continue; }
    if (!TEXTO.has(extname(nome)) || nome === "trocar-dominio.mjs") continue;
    const antes = readFileSync(caminho, "utf8");
    let n = 0;
    const depois = antes.replace(PADRAO, () => (n++, NOVO));
    if (!n) continue;
    writeFileSync(caminho, depois);
    arquivos++; trocas += n;
  }
}
percorrer(".");
console.log(`${dominio}: ${trocas} endereços trocados em ${arquivos} arquivos.`);
console.log('Agora rode "node gerar.mjs" e "node gerar-cabecalhos.mjs" e confira com "git diff".');
