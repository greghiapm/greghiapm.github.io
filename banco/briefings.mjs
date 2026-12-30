// Mostra as assinaturas pagas, o link do briefing de cada uma e o que o cliente respondeu.
// Uso: DATABASE_URL="postgres://..." ONBOARDING_SECRET="..." npm run banco:briefings
//      ... npm run banco:briefings -- --renovar ID      (novo link, válido por 30 dias; o antigo deixa de funcionar)
// Os links dão acesso ao briefing: mande só para o próprio cliente. A saída tem dados pessoais: não cole em lugar público.
import { createHash, randomBytes } from "node:crypto";
import { conectar } from "./conexao.mjs";
import { tokenOnboarding } from "../servidor/assinaturas.js";

const segredo = process.env.ONBOARDING_SECRET;
if (!segredo || segredo.length < 32) { console.error("Falta ONBOARDING_SECRET, o mesmo que está no servidor."); process.exit(1); }
const bd = await conectar();
try {
  const i = process.argv.indexOf("--renovar");
  if (i > 0) {
    const id = process.argv[i + 1], sorteio = randomBytes(32).toString("base64url");
    const hash = createHash("sha256").update(await tokenOnboarding(segredo, id, sorteio)).digest("base64url");
    const r = await bd.query("UPDATE onboarding_briefings SET token_nonce = $2, token_hash = $3, token_expires_at = now() + interval '30 days', updated_at = now() WHERE id = $1", [id, sorteio, hash]);
    if (!r.rowCount) throw new Error("Briefing não encontrado.");
  }
  const { rows } = await bd.query(
    `SELECT b.id, b.token_nonce, b.token_expires_at, b.project_status, b.data, s.status, s.template_slug, s.billing_cycle, pl.name AS plano, c.company_name, c.name, c.whatsapp
       FROM onboarding_briefings b JOIN subscriptions s ON s.id = b.subscription_id JOIN plans pl ON pl.id = s.plan_id JOIN customers c ON c.id = s.customer_id
      ORDER BY b.created_at DESC`);
  for (const l of rows) {
    console.log(`\n${l.company_name} (${l.name}, ${l.whatsapp})\n  ${l.plano} ${l.billing_cycle === "yearly" ? "anual" : "mensal"}, modelo: ${l.template_slug || "a combinar"}, assinatura: ${l.status}, projeto: ${l.project_status}\n  briefing: ${l.id}`);
    if (l.data) console.log("  respostas:", JSON.stringify(l.data, null, 2).replace(/\n/g, "\n  "));
    else console.log(`  link (até ${l.token_expires_at.toLocaleDateString("pt-BR")}): https://greghi.dev/onboarding/#t=${await tokenOnboarding(segredo, l.id, l.token_nonce)}`);
  }
  if (!rows.length) console.log("Nenhuma assinatura paga ainda.");
  // Quem pagou depois de o pedido ser cancelado precisa de devolução ou de reativação à mão.
  const soltos = (await bd.query(
    `SELECT c.company_name, c.whatsapp, p.gateway_payment_id, p.amount_cents FROM payments p JOIN subscriptions s ON s.id = p.subscription_id JOIN customers c ON c.id = s.customer_id
      WHERE p.status = 'paid' AND s.status = 'canceled' AND p.paid_at > s.canceled_at`)).rows;
  if (soltos.length) console.log("\nATENÇÃO, pagamento em assinatura já cancelada:", soltos);
  const contestados = (await bd.query(
    `SELECT DISTINCT c.company_name, c.whatsapp, s.status AS assinatura, p.gateway_payment_id, p.amount_cents, e.event_type, e.received_at FROM webhook_events e JOIN payments p ON p.gateway = e.gateway AND p.gateway_payment_id = e.gateway_object_id
       JOIN subscriptions s ON s.id = p.subscription_id JOIN customers c ON c.id = s.customer_id WHERE e.event_type LIKE '%CHARGEBACK%' ORDER BY e.received_at DESC`)).rows;
  if (contestados.length) console.log("\nATENÇÃO, cliente contestou a cobrança do cartão. Responda no painel do Asaas; o acesso continua até você cancelar a assinatura lá:", contestados);
  const mudos = (await bd.query(
    `SELECT c.company_name, c.whatsapp, c.gateway_customer_id FROM customers c JOIN subscriptions s ON s.customer_id = c.id
      WHERE s.status IN ('active', 'past_due') AND s.activated_at < now() - interval '3 hours' AND NOT c.notifications_enabled`)).rows;
  if (mudos.length) console.log("\nATENÇÃO, cliente pagante sem os avisos de cobrança do Asaas. Ligue as notificações dele no painel:", mudos);
} finally {
  await bd.end();
}
