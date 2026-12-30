// Apoio dos testes: um Asaas falso, um R2 falso e um navegador mínimo (guarda cookies). O PostgreSQL é de verdade.
import { createServer } from "node:http";
import { randomUUID } from "node:crypto";

export async function asaasFalso(porta = 0) {
  const loja = { clientes: [], assinaturas: new Map(), pagamentos: new Map(), chamadas: [], falhar: null };
  let n = 0;
  const novoId = (p) => `${p}_${String(++n).padStart(12, "0")}`;
  loja.novaCobranca = (assinatura, extra = {}) => {
    const p = { id: novoId("pay"), subscription: assinatura.id, externalReference: assinatura.externalReference, value: assinatura.value, dueDate: assinatura.nextDueDate, status: "PENDING", ...extra };
    p.invoiceUrl = `https://sandbox.asaas.com/i/${p.id}`;
    loja.pagamentos.set(p.id, p);
    return p;
  };
  const servidor = createServer(async (req, res) => {
    let texto = "";
    for await (const parte of req) texto += parte;
    const corpo = texto ? JSON.parse(texto) : null;
    loja.chamadas.push({ metodo: req.method, caminho: req.url, corpo });
    const responder = (dados, status = 200) => { res.writeHead(status, { "Content-Type": "application/json" }); res.end(JSON.stringify(dados)); };
    if (req.headers.access_token !== "chave-de-teste" || !req.headers["user-agent"]) return responder({}, 401);
    if (loja.falhar && loja.falhar.test(`${req.method} ${req.url}`)) return responder({ errors: [{ description: "dado do cliente repetido" }] }, loja.status || 500);
    const { pathname, searchParams } = new URL(req.url, "http://x");
    const [, tipo, id, resto] = pathname.split("/");
    if (tipo === "customers" && id) {
      const c = loja.clientes.find((x) => x.id === id);
      if (!c) return responder({}, 404);
      if (req.method === "DELETE") c.deleted = true; else Object.assign(c, corpo);
      return responder(c);
    }
    if (req.method === "POST" && tipo === "customers") { const c = { ...corpo, id: novoId("cus") }; loja.clientes.push(c); return responder(c); }
    if (req.method === "POST" && tipo === "subscriptions") {
      const s = { ...corpo, id: novoId("sub"), status: "ACTIVE", deleted: false };
      loja.assinaturas.set(s.id, s);
      loja.novaCobranca(s);
      return responder(s);
    }
    if (tipo === "subscriptions" && !id) return responder({ data: [...loja.assinaturas.values()].filter((s) => !s.deleted && (loja.semFiltro || s.externalReference === searchParams.get("externalReference"))) });
    if (tipo === "subscriptions") {
      const s = loja.assinaturas.get(id);
      if (!s) return responder({}, 404);
      if (req.method === "DELETE") { s.deleted = true; for (const p of loja.pagamentos.values()) if (p.subscription === id && /PENDING|OVERDUE/.test(p.status)) p.deleted = true; return responder({ deleted: true }); }
      return responder(resto === "payments" ? { data: [...loja.pagamentos.values()].filter((p) => p.subscription === id) } : s);
    }
    if (tipo === "payments") {
      const p = loja.pagamentos.get(id);
      if (!p) return responder({}, 404);
      return responder(resto === "pixQrCode" ? { encodedImage: "iVBORw0KGgo=", payload: "00020126PIX-DE-TESTE", expirationDate: "2027-01-01 00:00:00" } : p);
    }
    responder({}, 404);
  });
  await new Promise((r) => servidor.listen(porta, "127.0.0.1", r));
  loja.url = `http://127.0.0.1:${servidor.address().port}`;
  loja.fechar = () => servidor.close();
  return loja;
}

export function r2Falso() {
  const itens = new Map();
  return {
    itens,
    async put(nome, bytes, { httpMetadata }) { itens.set(nome, { body: bytes, size: bytes.length, httpMetadata }); },
    async get(nome) { return itens.get(nome) || null; },
    async head(nome) { return itens.get(nome) || null; },
    async list({ prefix, limit }) { return { objects: [...itens.keys()].filter((k) => k.startsWith(prefix)).slice(0, limit) }; },
  };
}

// Conta como o limitador da Cloudflare: até `max` por chave
export const limitador = (max = Infinity) => {
  const usos = new Map();
  return { usos, async limit({ key }) { usos.set(key, (usos.get(key) || 0) + 1); return { success: usos.get(key) <= max }; } };
};

export function navegador(servidor, env, origem = "http://localhost:8787") {
  const cookies = new Map();
  const pedir = async (metodo, caminho, corpo, cabecalhos = {}) => {
    const h = { ...(metodo !== "GET" && { Origin: origem }), ...(cookies.size && { Cookie: [...cookies].map((c) => c.join("=")).join("; ") }), ...cabecalhos };
    const body = corpo === undefined ? undefined : corpo instanceof Uint8Array || typeof corpo === "string" ? corpo : JSON.stringify(corpo);
    const r = await servidor.fetch(new Request(origem + caminho, { method: metodo, headers: h, body }), env);
    const novos = r.headers.getSetCookie();
    novos.forEach((c) => { const [nome, valor] = c.split(";")[0].split("="); cookies.set(nome, valor); });
    const bruto = Buffer.from(await r.arrayBuffer());
    let dados = null;
    try { dados = JSON.parse(bruto.toString()); } catch {}
    return { status: r.status, dados, bruto, cabecalhos: r.headers, novos };
  };
  return { cookies, pedir };
}

// CPF e CNPJ de exemplo com dígitos verificadores certos
export const CPF = "529.982.247-25", CNPJ = "11.222.333/0001-81", CNPJ_LETRAS = "12.ABC.345/01DE-35";
export const pedido = (extra = {}) => ({
  nome: "Pessoa de Teste", empresa: "Empresa de Teste", email: "teste@example.com", whatsapp: "(14) 99999-0000", documento: CPF,
  plano: "essencial", periodo: "mensal", pagamento: "pix", modelo: null, chave: randomUUID(), ...extra,
});
export const briefing = (extra = {}) => ({
  logo: null, semLogo: true, cores: "Verde e branco", resumo: "Conserto de bicicletas com busca em casa.", principal: "Revisão completa", whatsapp: "(14) 99999-0000",
  regiao: "Bauru e região", horario: "Seg a sex, 9h às 18h", instagram: "https://instagram.com/oficina.teste/", dominioSituacao: "ajuda", dominio: "", siteAtual: "", referencias: "", fotos: [], ...extra,
});
export const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3, 4]);
