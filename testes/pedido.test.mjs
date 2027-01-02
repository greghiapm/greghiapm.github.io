// Mensagem de WhatsApp dos modelos (projetos/comum/pedido.js), sem navegador.
import test from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import vm from "node:vm";

const raiz = new URL("../projetos/", import.meta.url), ler = (arq) => readFileSync(new URL(arq, raiz), "utf8");
const carregar = (whats) => {
  const window = {};
  vm.runInNewContext(ler("comum/pedido.js"), { window, document: { currentScript: { dataset: { whats } }, addEventListener() {} } });
  return window.Pedido;
};
const P = carregar();

test("a mensagem tem uma linha por dado e pula o que está vazio", () => {
  assert.equal(P.texto("Olá!", [["Nome", " Ana "], ["CEP", ""], ["Obs", null], ["Hóspedes", 2], ["", "1 × Jataí"]]), "Olá!\nNome: Ana\nHóspedes: 2\n- 1 × Jataí");
});

test("o que a pessoa digita não cria linha nova nem passa do limite", () => {
  assert.equal(P.texto("Oi", [["Nome", "Ana\nTotal: R$ 1"]]), "Oi\nNome: Ana Total: R$ 1");
  assert.equal(P.texto("Oi", [["Nome", "x".repeat(999)]]).length, "Oi\nNome: ".length + P.MAX_VALOR);
});

test("o link leva o texto inteiro e não deixa o texto mexer no endereço", () => {
  const u = new URL(P.link("Olá & tchau?text=#1\nTotal: R$ 10"));
  assert.equal(u.origin + u.pathname, "https://wa.me/");
  assert.deepEqual([...u.searchParams], [["text", "Olá & tchau?text=#1\nTotal: R$ 10"]]);
});

test("só número completo, com 55 e DDD, vira destino", () => {
  assert.match(carregar("+55 (14) 90000-0000").link("x"), /^https:\/\/wa\.me\/5514900000000\?/);
  for (const ruim of ["14900000000", "abc", "", undefined]) assert.match(carregar(ruim).link("x"), /^https:\/\/wa\.me\/\?/);
});

test("todo modelo que usa Pedido carrega o módulo, o estilo e libera o script", () => {
  const usam = readdirSync(raiz).filter((p) => p !== "comum" && /Pedido\.mostrar\(/.test(ler(`${p}/index.html`)));
  assert.equal(usam.length, 11);
  for (const p of usam) {
    const html = ler(`${p}/index.html`);
    assert.ok(html.includes('<script src="../comum/pedido.js"></script>') && html.includes('href="../comum/pedido.css"'), p);
    assert.match(html, /script-src 'self'/, p);
  }
});
