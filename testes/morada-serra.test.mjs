// Regras das fotos do Morada Serra (projetos/morada-serra/fotos.js), sem navegador. Envio e gravação precisam do navegador.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const carregar = () => {
  const window = {}, contexto = vm.createContext({ window });
  for (const arq of ["comum/midia.js", "morada-serra/fotos.js"]) vm.runInContext(readFileSync(new URL(`../projetos/${arq}`, import.meta.url), "utf8"), contexto);
  return window.MoradaFotos;
};
const F = carregar();
const igual = (a, b) => assert.deepEqual(JSON.parse(JSON.stringify(a)), b); // objetos vêm de outro contexto

test("imóvel de exemplo mostra a varanda só a partir de 50 m²", () => {
  const nomes = (area) => F.lista({ id: "MS-101", area }).map((f) => f.rotulo);
  assert.ok(nomes(78).includes("Varanda"));
  assert.ok(!nomes(48).includes("Varanda"));
});

test("imóvel novo não pega a foto de outro", () => {
  const im = { id: "MS-125", tipo: "casa", area: 90, titulo: "Casa" };
  igual(F.lista(im), []);
  assert.match(F.foto(im), /Sem fotos/);
});

test("título com HTML sai escapado no texto da imagem", () => {
  assert.ok(!F.foto({ id: "MS-101", area: 78, titulo: '"><img src=x>' }, 0, { rotulo: true }).includes("<img src=x>"));
});
