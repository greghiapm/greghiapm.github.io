// Cada página abre só no seu endereço: loja e checkout em greghi.dev, demonstrações em modelos.greghi.dev.
import assert from "node:assert/strict";
import { test } from "node:test";
import { apiPermitida, destino } from "../servidor/enderecos.js";

const vai = (u) => destino(new URL(u)), api = (u) => apiPermitida(new URL(u));

test("demonstração no endereço da loja vai para o dos modelos, com caminho e parâmetros", () => {
  assert.equal(vai("https://greghi.dev/projetos/cafe/?a=1&b=2"), "https://modelos.greghi.dev/projetos/cafe/?a=1&b=2");
  assert.equal(vai("https://www.greghi.dev/projetos/curso/membros.html"), "https://modelos.greghi.dev/projetos/curso/membros.html");
  assert.equal(vai("https://modelos.greghi.dev/projetos/cafe/"), null);
});
test("index.html de uma demonstração vai direto para a página final, em um salto", () => {
  for (const base of ["https://greghi.dev", "https://www.greghi.dev", "https://modelos.greghi.dev"]) {
    assert.equal(vai(base + "/projetos/piano/index.html?a=1"), "https://modelos.greghi.dev/projetos/piano/?a=1");
  }
  assert.equal(vai("https://modelos.greghi.dev/projetos/piano/"), null);
});
test("loja, checkout e briefing não abrem no endereço dos modelos", () => {
  for (const p of ["/", "/en/", "/assinar/?plano=essencial", "/onboarding/", "/projetos-falsos/"]) {
    assert.equal(vai("https://modelos.greghi.dev" + p), "https://greghi.dev" + p);
    assert.equal(vai("https://greghi.dev" + p), null);
  }
});
test("o destino nunca sai dos dois endereços", () => {
  for (const p of ["//evil.example/x", "/\\evil.example", "/projetos//evil.example/"]) {
    for (const base of ["https://modelos.greghi.dev", "https://greghi.dev"]) {
      const d = destino(Object.assign(new URL(base), { pathname: p }));
      if (d) assert.match(new URL(d).hostname, /^(modelos\.)?greghi\.dev$/);
    }
  }
});
test("a API de cada endereço fica só nele", () => {
  assert.ok(api("https://modelos.greghi.dev/api/pizzaria/pedidos"));
  assert.ok(!api("https://greghi.dev/api/pizzaria/pedidos"));
  for (const p of ["/api/assinar/planos", "/api/onboarding", "/api/webhooks/payments", "/api/clique"]) {
    assert.ok(api("https://greghi.dev" + p));
    assert.ok(!api("https://modelos.greghi.dev" + p));
  }
});
test("fora dos dois endereços nada muda", () => {
  assert.equal(vai("http://localhost:8787/projetos/cafe/"), null);
  assert.ok(api("http://localhost:8787/api/pizzaria/x"));
});
