// Contrato das fotos (projetos/comum/midia.js), sem navegador. Envio e gravação precisam do navegador.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const window = {};
vm.runInNewContext(readFileSync(new URL("../projetos/comum/midia.js", import.meta.url), "utf8"), { window });
const M = window.Midia;
const igual = (a, b) => assert.deepEqual(JSON.parse(JSON.stringify(a)), b); // objetos vêm de outro contexto
const fotos = ["a", "b", "c"].map((id) => ({ id, ambiente: "Sala", caption: "", width: 8, height: 6, grande: { size: 10 }, mini: { size: 2 } }));
const ids = (l) => l.map((f) => f.id), capas = (l) => ids(l.filter((f) => f.isCover));

test("mover muda a ordem e ignora posição que não existe", () => {
  igual(ids(M.mover(fotos, "c", 0)), ["c", "a", "b"]);
  igual(ids(M.mover(fotos, "a", 3)), ["a", "b", "c"]);
  igual(ids(fotos), ["a", "b", "c"]);
});

test("há sempre uma capa só: a pedida, a atual ou a primeira", () => {
  const comB = M.comCapa(fotos, "b");
  igual(capas(M.comCapa(fotos)), ["a"]);
  igual(capas(comB), ["b"]);
  igual(capas(M.comCapa(comB, "c")), ["c"]);
  igual(capas(M.comCapa(comB, "não existe")), ["b"]);
  igual(capas(M.comCapa(comB.filter((f) => f.id !== "b"))), ["a"]);
  igual(capas(M.comCapa(fotos.map((f) => ({ ...f, isCover: true })))), ["a"]);
  igual(M.comCapa([]), []);
  assert.equal(M.capaDe([]), null);
  igual(ids(M.capaPrimeiro(comB)), ["b", "a", "c"]);
});

test("o registro segue o contrato e leva só valores conhecidos", () => {
  const [um, dois] = M.paraGravar("MS-125", [{ ...fotos[0], ambiente: "<b>", caption: "x".repeat(200), url: "blob:1" }, { ...fotos[1], isCover: true }], ["Sala"]);
  igual([um.propertyId, um.key, um.order, um.isCover, um.ambiente, um.caption.length, um.bytes], ["MS-125", "MS-125/a", 0, false, "", 80, 12]);
  igual([dois.key, dois.order, dois.isCover, dois.ambiente], ["MS-125/b", 1, true, "Sala"]);
  assert.ok(!("url" in um));
});

test("o tipo sai do conteúdo; SVG e GIF são recusados", () => {
  const tipo = (...b) => M.tipoDaImagem(new Uint8Array(b));
  assert.equal(tipo(0xff, 0xd8, 0xff, 0xe0), "jpg");
  assert.equal(tipo(0x89, 0x50, 0x4e, 0x47), "png");
  assert.equal(tipo(0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50), "webp");
  assert.equal(M.tipoDaImagem(new TextEncoder().encode("<svg onload=")), null);
  assert.equal(M.tipoDaImagem(new TextEncoder().encode("GIF89a")), null);
});
