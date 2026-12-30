// Aplica as migrations que faltam, em ordem e cada uma na sua transação.
// Uso: DATABASE_URL="postgres://..." npm run banco:migrar
import { readdirSync, readFileSync } from "node:fs";
import { conectar } from "./conexao.mjs";

const pasta = new URL("./migrations/", import.meta.url);
const bd = await conectar();
try {
  await bd.query("SELECT pg_advisory_lock(728110)"); // duas execuções ao mesmo tempo não se atropelam
  await bd.query("CREATE TABLE IF NOT EXISTS schema_migrations (name text PRIMARY KEY, applied_at timestamptz NOT NULL DEFAULT now())");
  const feitas = new Set((await bd.query("SELECT name FROM schema_migrations")).rows.map((l) => l.name));
  const faltam = readdirSync(pasta).filter((a) => a.endsWith(".sql") && !feitas.has(a)).sort();
  for (const nome of faltam) {
    await bd.query("BEGIN");
    try {
      await bd.query(readFileSync(new URL(nome, pasta), "utf8"));
      await bd.query("INSERT INTO schema_migrations (name) VALUES ($1)", [nome]);
      await bd.query("COMMIT");
    } catch (e) {
      await bd.query("ROLLBACK");
      throw e;
    }
    console.log("aplicada:", nome);
  }
  if (!faltam.length) console.log("Nada a aplicar.");
} finally {
  await bd.end();
}
