// Cria o usuário com que o site entra no banco e dá a ele só o que o site usa: não cria nem apaga tabela, não muda
// preço e não apaga o histórico de avisos. O dono do banco fica só para os comandos banco:*.
// Uso: DATABASE_URL="postgres://dono..." npm run banco:usuario
//      ... npm run banco:usuario -- --nova-senha   (troca a senha; atualize o Hyperdrive em seguida, a antiga para na hora)
// Rode de novo depois de cada migration: tabela nova entra na lista abaixo. Quem já existe continua com a mesma senha.
import { randomBytes } from "node:crypto";
import { conectar } from "./conexao.mjs";

const PERMISSOES = {
  plans: "SELECT",
  customers: "SELECT, INSERT, UPDATE, DELETE",
  subscriptions: "SELECT, INSERT, UPDATE, DELETE",
  payments: "SELECT, INSERT, UPDATE, DELETE",
  onboarding_briefings: "SELECT, INSERT, UPDATE, DELETE",
  briefing_sessions: "SELECT, INSERT, UPDATE, DELETE",
  webhook_events: "SELECT, INSERT, UPDATE (result, detail)",
};

const bd = await conectar();
try {
  const existe = (await bd.query("SELECT 1 FROM pg_roles WHERE rolname = 'greghi_site'")).rowCount > 0;
  const senha = !existe || process.argv.includes("--nova-senha") ? randomBytes(32).toString("base64url") : null; // só letras, números, - e _
  await bd.query("BEGIN");
  if (!existe) await bd.query("CREATE ROLE greghi_site LOGIN");
  if (senha) await bd.query(`ALTER ROLE greghi_site PASSWORD '${senha}'`);
  await bd.query("REVOKE CREATE ON SCHEMA public FROM PUBLIC");
  await bd.query("REVOKE ALL ON ALL TABLES IN SCHEMA public FROM greghi_site");
  await bd.query("GRANT USAGE ON SCHEMA public TO greghi_site");
  for (const [tabela, pode] of Object.entries(PERMISSOES)) await bd.query(`GRANT ${pode} ON ${tabela} TO greghi_site`);
  await bd.query("COMMIT");
  console.log("Permissões do usuário greghi_site em dia.");
  if (senha) {
    const url = new URL(process.env.DATABASE_URL);
    url.username = "greghi_site";
    url.password = senha;
    console.log(`Endereço para o Hyperdrive (aparece só agora, não cole em conversa nem em arquivo do site):\n${url}`);
  }
} finally {
  await bd.end();
}
