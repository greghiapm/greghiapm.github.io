// Sobe o site inteiro no computador, com um Asaas falso: http://localhost:8787/assinar/
// Precisa de um PostgreSQL local com um banco de teste (endereço em testes/wrangler.teste.jsonc).
// Para "pagar" a última cobrança: curl -X POST http://127.0.0.1:8898  (com /semaviso no fim, o aviso não chega)
import { spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import { createServer } from "node:http";
import { asaasFalso } from "./apoio.mjs";

const loja = await asaasFalso(8899);
createServer(async (req, res) => {
  const p = [...loja.pagamentos.values()].pop();
  if (p) p.status = "RECEIVED";
  if (p && req.url === "/semaviso") return res.end("pago, sem o aviso chegar\n");
  const r = p && await fetch("http://127.0.0.1:8787/api/webhooks/payments", {
    method: "POST", headers: { "asaas-access-token": "t".repeat(40) }, body: JSON.stringify({ id: randomUUID(), event: "PAYMENT_RECEIVED", payment: { id: p.id } }),
  });
  res.end(p ? `pago: ${p.id}, webhook respondeu ${r.status}\n` : "nenhuma cobrança\n");
}).listen(8898, "127.0.0.1");
spawn("npx", ["wrangler", "dev", "-c", "testes/wrangler.teste.jsonc", "--port", "8787"], { stdio: "inherit" }).on("exit", (c) => process.exit(c ?? 0));
