// Checkout, webhook e onboarding de ponta a ponta, chamando o próprio servidor/index.js.
// Precisa de um PostgreSQL vazio só para teste: DATABASE_URL="postgres://...@localhost/teste" npm run testar
// O teste APAGA o banco indicado; por segurança só aceita banco com nome terminado em "teste".
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { once } from "node:events";
import { readFileSync, readdirSync } from "node:fs";
import { createServer } from "node:http";
import { after, before, beforeEach, test } from "node:test";
import { fileURLToPath } from "node:url";
import pg from "pg";
import servidor from "../servidor/index.js";
import { tokenOnboarding } from "../servidor/assinaturas.js";
import { asaasFalso, briefing, CNPJ, CNPJ_LETRAS, CPF, limitador, navegador, pedido, PNG, r2Falso } from "./apoio.mjs";
import { PRIVACIDADE } from "../lib/catalogo.js";
import { mascaraDocumento, mascaraTelefone, telefoneValido, tipoDocumento } from "../lib/validacao.js";

const endereco = process.env.DATABASE_URL || "";
if (!/^[^?]*teste(\?|$)/.test(endereco)) throw new Error('Defina DATABASE_URL com um banco cujo nome termine em "teste".');
const TOKEN = "t".repeat(40);
let bd, doSite, asaas, env, registros, erroOriginal;

before(async () => {
  bd = new pg.Client({ connectionString: endereco });
  await bd.connect();
  await bd.query("DROP SCHEMA public CASCADE; CREATE SCHEMA public");
  const pasta = new URL("../banco/migrations/", import.meta.url);
  for (const a of readdirSync(pasta).sort()) await bd.query(readFileSync(new URL(a, pasta), "utf8"));
  // o site roda o teste inteiro com o usuário restrito, como no ar
  doSite = usuarioDoSite("--nova-senha").match(/^postgres.*$/m)[0];
  asaas = await asaasFalso();
  erroOriginal = console.error;
});
after(async () => { console.error = erroOriginal; await bd.end(); asaas.fechar(); });
beforeEach(async () => {
  await bd.query("TRUNCATE customers, plans, subscriptions, payments, onboarding_briefings, webhook_events CASCADE");
  await bd.query("INSERT INTO plans (slug, name, monthly_price_cents, yearly_price_cents) VALUES ('essencial', 'Essencial', 9990, 99900), ('profissional', 'Profissional', 19990, NULL)");
  asaas.falhar = null; asaas.semFiltro = false; asaas.status = 500; asaas.chamadas.length = 0;
  registros = []; console.error = (...x) => registros.push(x.join(" "));
  env = {
    HYPERDRIVE: { connectionString: doSite }, ARQUIVOS: r2Falso(), LIMITE_CHECKOUT: limitador(), LIMITE_ESCRITA: limitador(), LIMITE_LEITURA: limitador(),
    ASAAS_API_KEY: "chave-de-teste", ASAAS_WEBHOOK_TOKEN: TOKEN, ONBOARDING_SECRET: "s".repeat(40), ASAAS_AMBIENTE: "sandbox", ASAAS_URL: asaas.url,
    ASSETS: { fetch: () => new Response("arquivo") },
  };
});

const usuarioDoSite = (...opcoes) => execFileSync(process.execPath, [fileURLToPath(new URL("../banco/usuario.mjs", import.meta.url)), ...opcoes], { env: { ...process.env, DATABASE_URL: endereco }, encoding: "utf8" });
const linha = async (sql, v) => (await bd.query(sql, v)).rows[0];
const aviso = (event, objeto, { token = TOKEN, id = randomUUID(), tipo = "payment" } = {}) =>
  navegador(servidor, env).pedir("POST", "/api/webhooks/payments", { id, event, [tipo]: { id: objeto } }, { Origin: "https://outro", "asaas-access-token": token });
async function comprar(extra) {
  const n = navegador(servidor, env);
  const r = await n.pedir("POST", "/api/assinar", pedido(extra));
  assert.equal(r.status, 201, JSON.stringify(r.dados));
  const s = await linha("SELECT * FROM subscriptions ORDER BY created_at DESC LIMIT 1");
  const cobranca = [...asaas.pagamentos.values()].find((p) => p.subscription === s.gateway_subscription_id);
  return { n, r, s, cobranca, assinatura: asaas.assinaturas.get(s.gateway_subscription_id) };
}
async function comprarEPagar(extra) {
  const c = await comprar(extra);
  c.cobranca.status = "RECEIVED";
  assert.equal((await aviso("PAYMENT_RECEIVED", c.cobranca.id)).status, 200);
  assert.equal((await c.n.pedir("GET", "/api/assinar/situacao")).dados.situacao, "pago");
  return c;
}
// O link que a Ana manda, refeito como no banco:briefings
async function link() {
  const b = await linha("SELECT id, token_nonce FROM onboarding_briefings ORDER BY created_at DESC LIMIT 1");
  return tokenOnboarding(env.ONBOARDING_SECRET, b.id, b.token_nonce);
}
const status = async (id) => (await linha("SELECT status FROM subscriptions WHERE id = $1", [id])).status;

test("o usuário do site não muda preço, não apaga o histórico de avisos e não mexe nas tabelas", async () => {
  const site = new pg.Client({ connectionString: doSite });
  await site.connect();
  try {
    assert.equal((await site.query("SELECT current_user AS u")).rows[0].u, "greghi_site");
    for (const sql of ["UPDATE plans SET monthly_price_cents = 1", "DELETE FROM webhook_events", "UPDATE webhook_events SET external_event_id = 'x'",
      "CREATE TABLE x (a int)", "DROP TABLE customers", "TRUNCATE payments", "ALTER TABLE payments ADD COLUMN x int", "CREATE ROLE x"]) {
      await assert.rejects(site.query(sql), { code: "42501" }, sql);
    }
  } finally { await site.end(); }
  // rodar de novo só acerta as permissões: a senha continua e não aparece
  assert.doesNotMatch(usuarioDoSite(), /postgres/);
  const outra = new pg.Client({ connectionString: doSite });
  await outra.connect();
  await outra.end();
});

test("validação: CPF, CNPJ numérico e com letras, telefone e máscaras", () => {
  assert.equal(tipoDocumento(CPF), "cpf");
  assert.equal(tipoDocumento(CNPJ), "cnpj");
  assert.equal(tipoDocumento(CNPJ_LETRAS), "cnpj");
  for (const x of ["111.111.111-11", "529.982.247-24", "11.222.333/0001-80", "", "abc"]) assert.equal(tipoDocumento(x), null);
  assert.equal(mascaraDocumento("52998224725"), CPF);
  assert.equal(mascaraDocumento("11222333000181"), CNPJ);
  assert.equal(mascaraDocumento("12abc34501de35"), CNPJ_LETRAS);
  assert.equal(mascaraTelefone("5514999990000"), "(14) 99999-0000");
  assert.ok(telefoneValido("(14) 99999-0000") && telefoneValido("1433330000"));
  assert.ok(!telefoneValido("(20) 99999-0000") && !telefoneValido("(14) 9999-0000"));
});

test("Pix: cria, confirma pelo aviso, abre o onboarding e não guarda CPF", async () => {
  const { n, r, s, cobranca } = await comprar();
  assert.equal(r.dados.valor, 9990);
  assert.equal(r.dados.pix.codigo, "00020126PIX-DE-TESTE");
  assert.equal(r.dados.link, null);
  assert.match(r.novos[0], /^__Host-pedido=.*Path=\/; .*HttpOnly; Secure; SameSite=Lax$/);
  assert.equal(asaas.chamadas.find((c) => c.caminho === "/subscriptions").corpo.value, 99.9);
  assert.equal((await n.pedir("GET", "/api/assinar/situacao")).dados.situacao, "pendente");
  assert.equal((await n.pedir("GET", "/api/onboarding")).status, 401);
  cobranca.status = "RECEIVED";
  assert.equal((await aviso("PAYMENT_RECEIVED", cobranca.id)).status, 200);
  assert.equal(await status(s.id), "active");
  assert.deepEqual((await n.pedir("GET", "/api/assinar/situacao")).dados, { situacao: "pago", plano: "essencial", periodo: "mensal", valor: 9990 });
  const o = await n.pedir("GET", "/api/onboarding");
  assert.equal(o.dados.enviado, false);
  assert.equal(o.dados.pedido.empresa, "Empresa de Teste");
  const tudo = JSON.stringify((await bd.query("SELECT to_jsonb(c) AS c FROM customers c")).rows);
  assert.ok(!tudo.includes("52998224725") && tudo.includes('"4725"'));
  const b = await linha("SELECT * FROM onboarding_briefings");
  assert.equal(b.project_status, "awaiting_briefing");
  assert.ok(!JSON.stringify(b).includes(n.cookies.get("__Host-briefing")), "o token não fica no banco");
});

test("cartão: devolve só o link da página do Asaas e a volta para o checkout", async () => {
  const { r } = await comprar({ pagamento: "cartao", periodo: "anual", documento: CNPJ, modelo: "telhado-claro" });
  assert.equal(r.dados.pix, null);
  assert.match(r.dados.link, /^https:\/\/sandbox\.asaas\.com\/i\/pay_/);
  const corpo = asaas.chamadas.find((c) => c.caminho === "/subscriptions").corpo;
  assert.deepEqual([corpo.billingType, corpo.cycle, corpo.value, corpo.callback.successUrl], ["CREDIT_CARD", "YEARLY", 999, "http://localhost:8787/assinar/?retorno=1"]);
});

test("campos: dado de cartão, preço enviado e valores errados são recusados sem chamar o Asaas", async () => {
  const n = navegador(servidor, env);
  for (const extra of [{ cartao: "4111111111111111" }, { valor: 1 }, { documento: "111.111.111-11" }, { email: "x" }, { whatsapp: "123" }, { nome: "Ana" }, { chave: "x" }, { plano: "sob-medida" }, { modelo: "nao-existe" }, { modelo: "brasa-massa" }]) {
    assert.equal((await n.pedir("POST", "/api/assinar", pedido(extra))).status, 422, JSON.stringify(extra));
  }
  assert.equal((await n.pedir("POST", "/api/assinar", pedido({ documento: "1" }))).dados.campos.documento, "Confira o CPF ou CNPJ.");
  assert.equal((await n.pedir("POST", "/api/assinar", "{")).status, 400);
  assert.equal((await n.pedir("POST", "/api/assinar", "x".repeat(5000))).status, 413);
  assert.equal((await n.pedir("POST", "/api/assinar", pedido({ plano: "profissional", periodo: "anual" }))).dados.erro, "sem_preco");
  assert.equal(asaas.chamadas.length, 0);
  assert.equal((await linha("SELECT count(*)::int AS n FROM customers")).n, 0, "pedido sem preço não deixa cliente");
});

test("mudar de plano encerra o pedido anterior, e o mesmo documento tem limite por dia", async () => {
  const { n, s, assinatura } = await comprar();
  assert.equal((await n.pedir("POST", "/api/assinar", pedido({ plano: "profissional" }))).status, 201);
  assert.equal(await status(s.id), "canceled");
  assert.equal(assinatura.deleted, true);
  for (let i = 0; i < 3; i++) await comprar();
  const r = await Promise.all([1, 2].map(() => navegador(servidor, env).pedir("POST", "/api/assinar", pedido())));
  assert.deepEqual(r.map((x) => x.status), [429, 429]);
  assert.equal((await navegador(servidor, env).pedir("POST", "/api/assinar", pedido({ documento: CNPJ }))).status, 201);
});

test("clique duplo não cria duas assinaturas", async () => {
  const p = pedido();
  const r = await Promise.all([1, 2, 3].map(() => navegador(servidor, env).pedir("POST", "/api/assinar", p)));
  assert.deepEqual(r.map((x) => x.status).sort(), [201, 409, 409]);
  assert.equal(asaas.chamadas.filter((c) => c.caminho === "/subscriptions").length, 1);
});

test("gateway fora do ar: cancela o pedido, apaga a assinatura sem cobrança e não registra dado de cliente", async () => {
  asaas.falhar = /pixQrCode/;
  assert.equal((await navegador(servidor, env).pedir("POST", "/api/assinar", pedido())).status, 502);
  assert.equal((await linha("SELECT status FROM subscriptions")).status, "canceled");
  assert.ok(asaas.chamadas.some((c) => c.metodo === "DELETE"));
  asaas.falhar = /POST \/customers/; asaas.status = 400;
  assert.equal((await navegador(servidor, env).pedir("POST", "/api/assinar", pedido())).dados.erro, "recusado");
  assert.ok(registros.length && !/teste@|52998224725|dado do cliente/.test(registros.join()));
});

test("webhook: sem token, com token errado ou sem segredo configurado, recusa antes de ler o corpo", async () => {
  const { s, cobranca } = await comprar();
  cobranca.status = "RECEIVED";
  for (const token of ["", "errado", TOKEN + "x"]) assert.equal((await aviso("PAYMENT_RECEIVED", cobranca.id, { token })).status, 401);
  const r = new Request("http://localhost:8787/api/webhooks/payments", { method: "POST", body: "{}", headers: { "asaas-access-token": "x" } });
  assert.equal((await servidor.fetch(r, env)).status, 401);
  assert.equal(r.bodyUsed, false);
  env.ASAAS_WEBHOOK_TOKEN = "";
  assert.equal((await aviso("PAYMENT_RECEIVED", cobranca.id, { token: "" })).status, 401);
  assert.equal(await status(s.id), "pending");
  assert.equal((await linha("SELECT count(*)::int AS n FROM webhook_events")).n, 0);
});

test("webhook: aviso que não bate com o Asaas não ativa nada", async () => {
  const { s, cobranca, assinatura } = await comprar();
  assert.equal((await aviso("PAYMENT_RECEIVED", cobranca.id)).status, 200); // no Asaas ainda está PENDING
  assert.equal(await status(s.id), "pending");
  cobranca.status = "RECEIVED"; cobranca.value = 1;
  await aviso("PAYMENT_RECEIVED", cobranca.id);
  assert.equal(await status(s.id), "pending", "valor menor");
  const avulsa = asaas.novaCobranca(assinatura, { subscription: null, status: "RECEIVED" });
  await aviso("PAYMENT_RECEIVED", avulsa.id);
  assert.equal((await aviso("PAYMENT_RECEIVED", "pay_naoexiste")).status, 200);
  assert.equal(await status(s.id), "pending");
  assert.equal((await linha("SELECT count(*)::int AS n FROM onboarding_briefings")).n, 0);
});

test("webhook: o mesmo aviso várias vezes ao mesmo tempo só vale uma", async () => {
  const { s, cobranca } = await comprar();
  cobranca.status = "RECEIVED";
  const id = randomUUID();
  const iguais = await Promise.all(Array.from({ length: 8 }, () => aviso("PAYMENT_RECEIVED", cobranca.id, { id })));
  const outros = await Promise.all(Array.from({ length: 5 }, () => aviso("PAYMENT_CONFIRMED", cobranca.id)));
  assert.ok([...iguais, ...outros].every((r) => r.status === 200));
  assert.equal((await linha("SELECT count(*)::int AS n FROM webhook_events WHERE external_event_id = $1", [id])).n, 1);
  assert.equal((await linha("SELECT count(*)::int AS n FROM onboarding_briefings")).n, 1);
  assert.equal((await linha("SELECT count(*)::int AS n FROM payments")).n, 1);
  assert.equal(await status(s.id), "active");
});

test("webhook: Asaas fora do ar na consulta dá erro, não registra o evento, e a repetição funciona", async () => {
  const { s, cobranca } = await comprar();
  cobranca.status = "RECEIVED"; asaas.falhar = /GET \/payments/;
  const id = randomUUID();
  assert.equal((await aviso("PAYMENT_RECEIVED", cobranca.id, { id })).status, 500);
  asaas.falhar = null;
  assert.equal((await aviso("PAYMENT_RECEIVED", cobranca.id, { id })).status, 200);
  assert.equal(await status(s.id), "active");
});

test("atraso, recuperação, fora de ordem, estorno e cancelamento", async () => {
  const { s, cobranca, assinatura } = await comprarEPagar();
  const segunda = asaas.novaCobranca(assinatura, { status: "OVERDUE" });
  await aviso("PAYMENT_OVERDUE", segunda.id);
  assert.equal(await status(s.id), "past_due");
  segunda.status = "RECEIVED";
  await aviso("PAYMENT_RECEIVED", segunda.id);
  await aviso("PAYMENT_OVERDUE", segunda.id); // atrasado: a consulta diz que está paga
  assert.equal(await status(s.id), "active");
  cobranca.status = "REFUNDED";
  await aviso("PAYMENT_REFUNDED", cobranca.id);
  assert.equal(await status(s.id), "canceled");
  assert.equal((await linha("SELECT status FROM payments WHERE gateway_payment_id = $1", [cobranca.id])).status, "canceled");
  const terceira = asaas.novaCobranca(assinatura, { status: "RECEIVED" });
  await aviso("PAYMENT_RECEIVED", terceira.id);
  assert.equal(await status(s.id), "canceled", "cancelada não volta sozinha");

  const outra = await comprar();
  await aviso("SUBSCRIPTION_DELETED", outra.assinatura.id, { tipo: "subscription" });
  assert.equal(await status(outra.s.id), "pending", "ainda ativa no Asaas");
  outra.assinatura.deleted = true;
  await aviso("SUBSCRIPTION_DELETED", outra.assinatura.id, { tipo: "subscription" });
  assert.equal(await status(outra.s.id), "canceled");
});

test("cartão recusado fica como past_due e a nova tentativa paga ativa", async () => {
  const { n, s, cobranca } = await comprar({ pagamento: "cartao" });
  await aviso("PAYMENT_CREDIT_CARD_CAPTURE_REFUSED", cobranca.id);
  assert.equal((await n.pedir("GET", "/api/assinar/situacao")).dados.situacao, "recusado");
  cobranca.status = "CONFIRMED";
  await aviso("PAYMENT_CONFIRMED", cobranca.id);
  assert.equal(await status(s.id), "active");
});

test("onboarding: rascunho, arquivos, envio único e isolamento entre clientes", async () => {
  const { n } = await comprarEPagar();
  assert.equal((await n.pedir("PUT", "/api/onboarding/rascunho", { cores: "Azul", passo: 1 })).status, 422);
  assert.equal((await n.pedir("PUT", "/api/onboarding/rascunho", { cores: "Azul" })).status, 200);
  assert.equal((await n.pedir("GET", "/api/onboarding")).dados.rascunho.cores, "Azul");
  assert.equal((await n.pedir("POST", "/api/onboarding/arquivos?tipo=logo", "<svg onload=alert(1)>")).status, 415);
  assert.equal((await n.pedir("POST", "/api/onboarding/arquivos?tipo=outro", PNG)).status, 400);
  assert.equal((await n.pedir("POST", "/api/onboarding/arquivos?tipo=logo", new Uint8Array(5 * 1024 * 1024 + 1))).status, 413);
  const logo = (await n.pedir("POST", "/api/onboarding/arquivos?tipo=logo", PNG)).dados.url;
  const foto = (await n.pedir("POST", "/api/onboarding/arquivos?tipo=foto", PNG)).dados.url;
  const visto = await n.pedir("GET", new URL(logo).pathname);
  assert.equal(visto.cabecalhos.get("Content-Type"), "image/png");
  assert.equal(visto.cabecalhos.get("X-Content-Type-Options"), "nosniff");
  assert.match(visto.cabecalhos.get("Content-Disposition"), /^attachment; filename="logo-[0-9a-f-]{36}\.png"$/);

  const { n: outra } = await comprarEPagar();
  assert.equal((await outra.pedir("GET", new URL(logo).pathname)).status, 404);
  for (const url of [logo, "https://evil.example/logo-x.png", "http://localhost:8787/api/onboarding/arquivos/../../x", foto]) {
    assert.ok((await outra.pedir("POST", "/api/onboarding", briefing({ semLogo: false, logo: url }))).dados.campos.logo, url);
  }
  assert.ok((await n.pedir("POST", "/api/onboarding", briefing({ semLogo: false }))).dados.campos.logo);
  assert.ok((await n.pedir("POST", "/api/onboarding", briefing({ dominioSituacao: "tenho", dominio: "x" }))).dados.campos.dominio);
  assert.ok((await n.pedir("POST", "/api/onboarding", briefing({ siteAtual: "javascript:alert(1)" }))).dados.campos.siteAtual);
  const fim = await Promise.all([1, 2].map(() => n.pedir("POST", "/api/onboarding", briefing({ semLogo: false, logo, fotos: [foto], dominioSituacao: "tenho", dominio: "https://www.oficina.com.br/x" }))));
  assert.deepEqual(fim.map((r) => r.status).sort(), [200, 409]);
  const b = await linha("SELECT * FROM onboarding_briefings WHERE submitted_at IS NOT NULL");
  assert.equal(b.project_status, "in_production");
  assert.deepEqual([b.data.instagram, b.data.dominio, b.data.whatsapp], ["oficina.teste", "oficina.com.br", "14999990000"]);
  assert.match(b.data.logo, new RegExp(`^briefings/${b.id}/logo-`));
  assert.equal((await n.pedir("PUT", "/api/onboarding/rascunho", { cores: "x" })).status, 409);
  assert.equal((await n.pedir("GET", "/api/onboarding")).dados.enviado, true);
});

test("link do onboarding: entra com o token certo e só com ele; estorno fecha o acesso", async () => {
  const { n, cobranca } = await comprarEPagar();
  const token = await link();
  const outro = navegador(servidor, env);
  assert.equal((await navegador(servidor, env).pedir("GET", "/api/onboarding", undefined, { Cookie: `__Host-briefing=${token}` })).status, 401, "o token do link não serve de cookie");
  assert.equal((await outro.pedir("POST", "/api/onboarding/entrar", { token: "A".repeat(43) })).status, 401);
  assert.equal((await outro.pedir("POST", "/api/onboarding/entrar", { token: { a: 1 } })).status, 401);
  const juntos = await Promise.all([outro, navegador(servidor, env)].map((x) => x.pedir("POST", "/api/onboarding/entrar", { token })));
  assert.deepEqual(juntos.map((r) => r.status).sort(), [200, 401], "o link vale uma vez, mesmo com dois cliques juntos");
  if (juntos[0].status === 401) { await bd.query("UPDATE onboarding_briefings SET link_used_at = NULL"); assert.equal((await outro.pedir("POST", "/api/onboarding/entrar", { token })).status, 200); }
  assert.notEqual(outro.cookies.get("__Host-briefing"), token);
  assert.equal((await outro.pedir("GET", "/api/onboarding")).status, 200);
  cobranca.status = "REFUNDED";
  await aviso("PAYMENT_REFUNDED", cobranca.id);
  assert.equal((await outro.pedir("GET", "/api/onboarding")).status, 401);
});

test("sair encerra todos os acessos, e o checkout não abre outro", async () => {
  const { n } = await comprarEPagar();
  const celular = navegador(servidor, env);
  assert.equal((await celular.pedir("POST", "/api/onboarding/entrar", { token: await link() })).status, 200);
  const { n: outra } = await comprarEPagar();
  const copia = new Map(n.cookies);
  const r = await n.pedir("POST", "/api/onboarding/sair");
  assert.equal(r.status, 200);
  assert.ok(r.novos.length === 2 && r.novos.every((c) => /=; .*Max-Age=0;/.test(c)));
  for (const [nome, valor] of copia) n.cookies.set(nome, valor);
  assert.equal((await n.pedir("GET", "/api/onboarding")).status, 401);
  assert.equal((await n.pedir("GET", "/api/assinar/situacao")).status, 401);
  assert.equal((await celular.pedir("GET", "/api/onboarding")).status, 401);
  assert.equal((await outra.pedir("GET", "/api/onboarding")).status, 200, "o outro cliente continua");
  assert.equal((await outra.pedir("POST", "/api/onboarding/sair", undefined, { Origin: "https://evil.example" })).status, 403);
});

test("acesso ao briefing: vence parado, tem limite de navegadores e não se repete ao consultar o pedido", async () => {
  const { n } = await comprarEPagar();
  const total = async () => (await linha("SELECT count(*)::int AS n FROM briefing_sessions")).n;
  assert.equal((await n.pedir("GET", "/api/assinar/situacao")).dados.situacao, "pago");
  assert.equal(await total(), 1);
  await bd.query("UPDATE briefing_sessions SET last_seen_at = now() - interval '6 days'");
  assert.equal((await n.pedir("GET", "/api/onboarding")).status, 200);
  assert.ok((await linha("SELECT last_seen_at > now() - interval '1 minute' AS x FROM briefing_sessions")).x, "usar renova o prazo parado");
  await bd.query("UPDATE briefing_sessions SET last_seen_at = now() - interval '8 days'");
  assert.equal((await n.pedir("GET", "/api/onboarding")).status, 401);
  await limpar();
  assert.equal(await total(), 0);
  const pedido = n.cookies.get("__Host-pedido");
  for (let i = 0; i < 7; i++) assert.equal((await navegador(servidor, env).pedir("GET", "/api/assinar/situacao", undefined, { Cookie: `__Host-pedido=${pedido}` })).status, 200);
  assert.equal(await total(), 5);
  await bd.query("UPDATE briefing_sessions SET expires_at = now()");
  await limpar();
  assert.equal(await total(), 0);
});

test("trocar o ONBOARDING_SECRET derruba links e acessos; renovar todos conserta", async () => {
  const { n } = await comprarEPagar();
  const token = await link();
  env.ONBOARDING_SECRET = "n".repeat(40);
  assert.equal((await n.pedir("GET", "/api/onboarding")).status, 401);
  assert.equal((await navegador(servidor, env).pedir("POST", "/api/onboarding/entrar", { token })).status, 401);
  const rodar = (...x) => execFileSync(process.execPath, [fileURLToPath(new URL("../banco/briefings.mjs", import.meta.url)), ...x], { env: { ...process.env, ONBOARDING_SECRET: env.ONBOARDING_SECRET } }).toString();
  assert.match(rodar(), /outro ONBOARDING_SECRET/);
  const novo = rodar("--renovar", "todos").match(/#t=([\w-]{43})/)[1];
  assert.equal((await navegador(servidor, env).pedir("POST", "/api/onboarding/entrar", { token: novo })).status, 200);
  assert.match(rodar(), /link já usado/);
});

test("recusas ficam registradas, sem token nem dado de cliente, e com teto", async () => {
  const { n } = await comprarEPagar();
  registros.length = 0;
  const intruso = navegador(servidor, env);
  await intruso.pedir("POST", "/api/onboarding/entrar", { token: "A".repeat(43) });
  await intruso.pedir("POST", "/api/webhooks/payments", {}, { "asaas-access-token": "segredo-errado" });
  await n.pedir("PUT", "/api/onboarding/rascunho", {}, { Origin: "https://evil.example" });
  assert.deepEqual(registros, ["recusado 401 POST /api/onboarding/entrar", "recusado 401 POST /api/webhooks/payments", "recusado 403 PUT /api/onboarding/rascunho"]);
  env.LIMITE_LEITURA = limitador(1);
  for (let i = 0; i < 3; i++) await intruso.pedir("POST", "/api/webhooks/payments", {});
  assert.equal(registros.length, 4);
});

test("Asaas que redireciona: a chave não segue para o outro endereço", async () => {
  let recebidos = 0;
  const outro = createServer((_, res) => { recebidos++; res.end("{}"); }).listen(0, "127.0.0.1");
  const desvio = createServer((_, res) => { res.writeHead(307, { Location: `http://127.0.0.1:${outro.address().port}/` }); res.end(); }).listen(0, "127.0.0.1");
  await Promise.all([outro, desvio].map((s) => s.listening || once(s, "listening")));
  env.ASAAS_URL = `http://127.0.0.1:${desvio.address().port}`;
  assert.equal((await navegador(servidor, env).pedir("POST", "/api/assinar", pedido())).status, 502);
  assert.equal(recebidos, 0);
  outro.close(); desvio.close();
});

test("endereço que não existe sai com CSP; arquivo do site não é alterado", async () => {
  const pagina = new Response("arquivo");
  env.ASSETS.fetch = () => pagina;
  assert.equal(await servidor.fetch(new Request("http://localhost:8787/"), env), pagina);
  env.ASSETS.fetch = () => new Response("nada", { status: 404 });
  const r = await servidor.fetch(new Request("http://localhost:8787/x"), env);
  assert.equal(r.status, 404);
  assert.match(r.headers.get("Content-Security-Policy"), /default-src 'none'/);
});

test("outra origem, limites e chave geral", async () => {
  const n = navegador(servidor, env);
  assert.equal((await n.pedir("POST", "/api/assinar", pedido(), { Origin: "https://evil.example" })).status, 403);
  env.LIMITE_CHECKOUT = limitador(2);
  const r = [];
  for (let i = 0; i < 3; i++) r.push((await n.pedir("POST", "/api/assinar", pedido())).status);
  assert.deepEqual(r, [201, 201, 429]);
  assert.ok(![...env.LIMITE_CHECKOUT.usos.keys()].some((k) => k.includes("52998224725")));
  env.LIMITE_CHECKOUT = { limit() { throw new Error("fora"); } };
  assert.equal((await n.pedir("POST", "/api/assinar", pedido())).status, 429, "limitador fora do ar: recusa");
  env.LIMITE_CHECKOUT = limitador();
  assert.equal((await n.pedir("GET", "/api/assinar/planos")).dados.teste, true);
  // cobrança de teste nunca no greghi.dev; cobrança real só nele
  assert.deepEqual((await navegador(servidor, env, "https://greghi.dev").pedir("GET", "/api/assinar/planos")).dados, { ativo: false });
  env.ASAAS_AMBIENTE = "producao";
  assert.equal((await navegador(servidor, env, "https://www.greghi.dev").pedir("POST", "/api/assinar", pedido())).status, 503);
  assert.equal((await navegador(servidor, env, "https://greghi.dev").pedir("GET", "/api/assinar/planos")).dados.ativo, Boolean(PRIVACIDADE));
  if (!PRIVACIDADE) assert.equal((await navegador(servidor, env, "https://greghi.dev").pedir("POST", "/api/assinar", pedido())).status, 503, "sem aviso de privacidade");
  assert.deepEqual((await navegador(servidor, { LIMITE_LEITURA: limitador() }).pedir("GET", "/api/assinar/planos")).dados, { ativo: false });
});

const envelhecer = (id, prazo) => bd.query("UPDATE subscriptions SET created_at = created_at - $2::interval, canceled_at = canceled_at - $2::interval WHERE id = $1", [id, prazo]);
const limpar = () => servidor.scheduled({}, env);

test("Pix pago com o aviso a caminho: gerar outro pagamento não apaga nem cobra de novo", async () => {
  const { n, s, cobranca, assinatura } = await comprar();
  cobranca.status = "RECEIVED";
  const r = await n.pedir("POST", "/api/assinar", pedido({ plano: "profissional" }));
  assert.deepEqual([r.status, r.dados.erro], [409, "ja_pago"]);
  assert.equal(assinatura.deleted, false);
  assert.equal(await status(s.id), "active");
  assert.equal((await n.pedir("GET", "/api/assinar/situacao")).dados.situacao, "pago");
  assert.equal((await n.pedir("GET", "/api/onboarding")).status, 200);
  assert.equal((await n.pedir("POST", "/api/assinar", pedido())).dados.erro, "ja_pago", "briefing ainda aberto");
  assert.equal((await linha("SELECT count(*)::int AS n FROM subscriptions")).n, 1);
  assert.equal((await aviso("PAYMENT_RECEIVED", cobranca.id)).status, 200);
});

test("pedido anterior em análise ou Asaas fora do ar: não cria outro", async () => {
  const { n, s, cobranca } = await comprar({ pagamento: "cartao" });
  cobranca.status = "AWAITING_RISK_ANALYSIS";
  assert.equal((await n.pedir("POST", "/api/assinar", pedido())).dados.erro, "em_analise");
  cobranca.status = "PENDING"; asaas.falhar = /DELETE/;
  assert.equal((await n.pedir("POST", "/api/assinar", pedido())).status, 502);
  assert.equal(await status(s.id), "pending");
  assert.equal((await linha("SELECT count(*)::int AS n FROM subscriptions")).n, 1);
});

test("teto diário de pedidos sem pagamento", async () => {
  const { s } = await comprar();
  await bd.query(`INSERT INTO subscriptions (customer_id, plan_id, billing_cycle, payment_method, amount_cents, gateway, idempotency_key, checkout_token_hash, checkout_expires_at)
    SELECT customer_id, plan_id, billing_cycle, payment_method, amount_cents, gateway, gen_random_uuid(), 'x' || i, now() FROM subscriptions, generate_series(1, 48) i WHERE id = $1`, [s.id]);
  const r = await Promise.all([CNPJ, CNPJ_LETRAS, CPF].map((documento) => navegador(servidor, env).pedir("POST", "/api/assinar", pedido({ documento }))));
  assert.deepEqual(r.map((x) => x.status).sort(), [201, 429, 429]);
  assert.ok(r.some((x) => x.dados.erro === "lotado"));
});

test("limpeza: encerra o abandonado, respeita o pago e o recente, e apaga os dados depois do prazo", async () => {
  const velho = await comprar(), recente = await comprar(), pago = await comprar();
  for (const x of [velho, pago]) await envelhecer(x.s.id, "3 days");
  pago.cobranca.status = "RECEIVED";
  await limpar();
  assert.deepEqual([await status(velho.s.id), await status(recente.s.id), await status(pago.s.id)], ["canceled", "pending", "active"]);
  assert.deepEqual([velho.assinatura.deleted, recente.assinatura.deleted, pago.assinatura.deleted], [true, false, false]);
  const cliente = (x) => asaas.clientes.find((c) => c.id === x.assinatura.customer);
  assert.deepEqual([cliente(recente).notificationDisabled, cliente(pago).notificationDisabled], [true, false], "avisos só para quem pagou");
  await envelhecer(velho.s.id, "31 days");
  await limpar();
  assert.equal(await linha("SELECT 1 FROM customers WHERE id = $1", [velho.s.customer_id]), undefined);
  assert.equal(cliente(velho).deleted, true);
  assert.equal((await linha("SELECT count(*)::int AS n FROM customers")).n, 2);
  await servidor.scheduled({}, {}); // sem nada ligado, não faz nada
});

test("limpeza: um registro com erro não trava os outros", async () => {
  const a = await comprar(), b = await comprar();
  for (const x of [a, b]) await envelhecer(x.s.id, "3 days");
  asaas.falhar = new RegExp(`/subscriptions/${a.s.gateway_subscription_id}`);
  await limpar();
  assert.deepEqual([await status(a.s.id), await status(b.s.id)], ["pending", "canceled"]);
  asaas.falhar = null;
  await limpar();
  assert.equal(await status(a.s.id), "canceled");
});

test("falha depois de criar no Asaas: o id fica gravado e a limpeza encerra; sem id, acha pela referência", async () => {
  asaas.falhar = /payments|DELETE/;
  assert.equal((await navegador(servidor, env).pedir("POST", "/api/assinar", pedido())).status, 502);
  const s = await linha("SELECT * FROM subscriptions");
  assert.ok(s.gateway_subscription_id);
  assert.equal(s.status, "pending");
  asaas.falhar = null;
  await bd.query("UPDATE subscriptions SET gateway_subscription_id = NULL");
  await envelhecer(s.id, "3 days");
  await limpar();
  assert.equal(await status(s.id), "canceled");
  assert.equal(asaas.assinaturas.get(s.gateway_subscription_id).deleted, true);

  const outra = await comprar();
  await bd.query("UPDATE subscriptions SET gateway_subscription_id = NULL WHERE id = $1", [outra.s.id]);
  outra.assinatura.deleted = true;
  await aviso("SUBSCRIPTION_DELETED", outra.assinatura.id, { tipo: "subscription" });
  assert.equal(await status(outra.s.id), "canceled");
});

test("onboarding: cookies inventados esbarram no limite por endereço", async () => {
  env.LIMITE_ESCRITA = limitador(5);
  const r = [];
  for (let i = 0; i < 8; i++) r.push((await navegador(servidor, env).pedir("PUT", "/api/onboarding/rascunho", {}, { Cookie: `__Host-briefing=${String(i).padEnd(43, "a")}` })).status);
  assert.deepEqual(r, [401, 401, 401, 401, 401, 429, 429, 429]);
});

test("webhook: cobrança de valor zero e aviso sem objeto respondem 200 e ficam registrados", async () => {
  const { assinatura } = await comprar();
  const zero = asaas.novaCobranca(assinatura, { value: 0, status: "RECEIVED" });
  assert.equal((await aviso("PAYMENT_RECEIVED", zero.id)).status, 200);
  assert.equal((await aviso("PAYMENT_RECEIVED", undefined)).status, 200);
  assert.equal((await aviso("PAYMENT_RECEIVED", { a: 1 })).status, 200);
  assert.equal((await aviso("PAYMENT_RECEIVED", "x", { id: null })).status, 200);
  const e = (await bd.query("SELECT result, detail FROM webhook_events ORDER BY received_at")).rows;
  assert.deepEqual(e.map((x) => [x.result, x.detail]), [["ignored", "valor inválido"], ["ignored", "sem efeito"], ["ignored", "sem efeito"]]);
});

test("contestação de cartão fica registrada e não tira o acesso", async () => {
  const { n, s, cobranca } = await comprarEPagar({ pagamento: "cartao" });
  cobranca.status = "CHARGEBACK_REQUESTED";
  assert.equal((await aviso("PAYMENT_CHARGEBACK_REQUESTED", cobranca.id)).status, 200);
  assert.equal(await status(s.id), "active");
  assert.equal((await n.pedir("GET", "/api/onboarding")).status, 200);
  const e = await linha("SELECT * FROM webhook_events WHERE event_type LIKE '%CHARGEBACK%'");
  assert.deepEqual([e.gateway_object_id, e.detail], [cobranca.id, "contestação: resolver no Asaas"]);
});

test("rascunho com caractere nulo ou emoji cortado não dá erro", async () => {
  const { n } = await comprarEPagar();
  assert.equal((await n.pedir("PUT", "/api/onboarding/rascunho", { cores: "Azul\u0000", resumo: "a\ud800" })).status, 200);
  assert.equal((await n.pedir("GET", "/api/onboarding")).dados.rascunho.cores, "Azul");
});

test("busca pela referência nunca encerra a assinatura de outro cliente", async () => {
  const meu = await comprar(), alheio = await comprar();
  await bd.query("UPDATE subscriptions SET gateway_subscription_id = NULL WHERE id = $1", [meu.s.id]);
  await envelhecer(meu.s.id, "3 days");
  asaas.semFiltro = true; // o Asaas devolve as assinaturas de todo mundo
  await limpar();
  assert.deepEqual([meu.assinatura.deleted, alheio.assinatura.deleted], [true, false]);
  assert.deepEqual([await status(meu.s.id), await status(alheio.s.id)], ["canceled", "pending"]);
});
