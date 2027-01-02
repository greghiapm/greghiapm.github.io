// Regras das fotos do Morada Serra (projetos/morada-serra/fotos.js), sem navegador. Envio e gravação precisam do navegador.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const carregar = () => {
  const window = {};
  vm.runInNewContext(readFileSync(new URL("../projetos/morada-serra/fotos.js", import.meta.url), "utf8"), { window });
  return window.MoradaFotos;
};
const F = carregar();
const igual = (a, b) => assert.deepEqual(JSON.parse(JSON.stringify(a)), b); // objetos vêm de outro contexto
const fotos = ["a", "b", "c"].map((id) => ({ id, ambiente: "Sala", caption: "", width: 8, height: 6, grande: { size: 10 }, mini: { size: 2 } }));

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

test("mover muda a ordem e ignora posição que não existe", () => {
  igual(F.mover(fotos, "c", 0).map((f) => f.id), ["c", "a", "b"]);
  igual(F.mover(fotos, "a", 3).map((f) => f.id), ["a", "b", "c"]);
  igual(fotos.map((f) => f.id), ["a", "b", "c"]);
});

test("sem a capa escolhida, a primeira foto assume", () => {
  assert.equal(F.capaValida(fotos, "b"), "b");
  assert.equal(F.capaValida(fotos.slice(1), "a"), "b");
  assert.equal(F.capaValida([], "a"), null);
});

test("o registro leva imóvel, ordem e só valores conhecidos", () => {
  const [um, dois] = F.paraGravar("MS-125", [{ ...fotos[0], ambiente: "<b>", caption: "x".repeat(200), src: "blob:1" }, fotos[1]]);
  igual([um.propertyId, um.order, dois.order, um.origem, um.ambiente, um.caption.length, um.bytes], ["MS-125", 0, 1, "corretor", "", 80, 12]);
  assert.ok(!("src" in um));
});

test("o tipo sai do conteúdo; SVG e GIF são recusados", () => {
  const tipo = (...b) => F.tipoDaImagem(new Uint8Array(b));
  assert.equal(tipo(0xff, 0xd8, 0xff, 0xe0), "jpg");
  assert.equal(tipo(0x89, 0x50, 0x4e, 0x47), "png");
  assert.equal(tipo(0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50), "webp");
  assert.equal(F.tipoDaImagem(new TextEncoder().encode("<svg onload=")), null);
  assert.equal(F.tipoDaImagem(new TextEncoder().encode("GIF89a")), null);
});

test("título com HTML sai escapado no texto da imagem", () => {
  assert.ok(!F.foto({ id: "MS-101", area: 78, titulo: '"><img src=x>' }, 0, { rotulo: true }).includes("<img src=x>"));
});
