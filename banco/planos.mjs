// Copia os planos e preços do dados.js para o banco. É do banco que sai o valor cobrado.
// Assinaturas já feitas continuam com o preço da compra.
// Uso: DATABASE_URL="postgres://..." npm run banco:planos
import { readFileSync } from "node:fs";
import { conectar } from "./conexao.mjs";

const dados = new Function(readFileSync(new URL("../dados.js", import.meta.url), "utf8") + "\nreturn DADOS;")();
const planos = dados.planos.itens.filter((p) => !p.proposta);
for (const p of planos) for (const campo of ["mensal", "anual"]) {
  if (p[campo] !== null && !(Number.isInteger(p[campo]) && p[campo] > 0)) throw new Error(`${p.nome}: "${campo}" precisa ser em centavos, sem vírgula (R$ 99,00 = 9900), ou null.`);
}

const bd = await conectar();
try {
  await bd.query("BEGIN");
  await bd.query("UPDATE plans SET active = false, updated_at = now() WHERE NOT (slug = ANY($1))", [planos.map((p) => p.id)]);
  for (const p of planos) {
    await bd.query(
      `INSERT INTO plans (slug, name, monthly_price_cents, yearly_price_cents) VALUES ($1, $2, $3, $4)
       ON CONFLICT (slug) DO UPDATE SET name = EXCLUDED.name, monthly_price_cents = EXCLUDED.monthly_price_cents,
         yearly_price_cents = EXCLUDED.yearly_price_cents, active = true, updated_at = now()`,
      [p.id, p.nome, p.mensal, p.anual]);
    console.log(`${p.nome}: mensal ${p.mensal ?? "sem preço"}, anual ${p.anual ?? "sem preço"} (centavos)`);
  }
  await bd.query("COMMIT");
} finally {
  await bd.end();
}
