/* Porta única das páginas /assinar e /onboarding para o servidor. As páginas não sabem qual gateway existe.
   "servidor": chama servidor/assinaturas.js (Asaas). "simulado": lib/simulado.js, só para demonstração.
   Dado de cartão nunca passa por aqui: quem paga com cartão vai para a página do gateway.

   planos() -> { ativo, teste, planos: { essencial: { mensal, anual } } }   valores em centavos
   assinar(pedido) -> { valor, pix: { imagem, codigo } | null, link: url | null }
   situacao() -> { situacao: "pendente" | "recusado" | "cancelado" | "pago", plano, periodo, valor }
   entrar(token), briefing(), rascunho(dados), arquivo(tipo, arquivo) -> { url }, enviar(dados), sair()
   Erro: lança ErroServico com .codigo e, se for de campo, .campos = { campo: "mensagem" } */

export class ErroServico extends Error {
  constructor(codigo, campos) { super(codigo); this.codigo = codigo; this.campos = campos; }
}

const MENSAGENS = {
  muitas_tentativas: "Foram muitas tentativas seguidas. Espere um minuto e tente de novo. Se continuar, chame no WhatsApp.",
  lotado: "Não consigo abrir novos pedidos pelo site agora. Nada foi cobrado. Chame no WhatsApp para assinar.",
  em_analise: "O seu pagamento anterior ainda está em análise. Espere a resposta antes de gerar outro, ou chame no WhatsApp.",
  recusado: "O sistema de pagamento não aceitou estes dados. Confira o CPF ou CNPJ, o e-mail e o WhatsApp.",
  gateway: "O sistema de pagamento não respondeu. Nada foi cobrado. Tente de novo em alguns minutos.",
  repetido: "Este pedido já foi enviado. Recarregue a página para continuar.",
  sem_preco: "Este plano ainda não pode ser assinado pelo site. Chame no WhatsApp.",
  plano: "Este modelo pede outro plano. Confira a escolha no resumo.",
  grande_demais: "O arquivo passa de 5 MB. Envie uma versão menor.",
  tipo: "Envie a imagem em PNG, JPG ou WebP.",
  muitos_arquivos: "O limite de arquivos foi atingido. Mande os outros pelo WhatsApp.",
  ja_enviado: "Este briefing já foi enviado. Recarregue a página para ver os próximos passos.",
  sem_acesso: "O seu acesso expirou. Peça um link novo no WhatsApp.",
  conexao: "Não foi possível conectar. Confira a internet e tente de novo.",
};
export const mensagemDe = (erro) => MENSAGENS[erro?.codigo] || "Algo deu errado do nosso lado. Tente de novo ou chame no WhatsApp.";

async function chamar(metodo, caminho, corpo) {
  const arquivo = corpo instanceof Blob;
  let resposta, dados;
  try {
    resposta = await fetch(caminho, {
      method: metodo, credentials: "same-origin", cache: "no-store",
      headers: corpo && !arquivo ? { "Content-Type": "application/json" } : {},
      body: arquivo ? corpo : corpo && JSON.stringify(corpo),
      signal: AbortSignal.timeout(arquivo ? 60000 : 30000),
    });
    dados = await resposta.json();
  } catch { throw new ErroServico(resposta ? "interno" : "conexao"); }
  if (!resposta.ok) throw new ErroServico(dados?.erro || "interno", dados?.campos);
  return dados;
}

const servidor = {
  planos: () => chamar("GET", "/api/assinar/planos"),
  assinar: (pedido) => chamar("POST", "/api/assinar", pedido),
  situacao: () => chamar("GET", "/api/assinar/situacao"),
  entrar: (token) => chamar("POST", "/api/onboarding/entrar", { token }),
  briefing: () => chamar("GET", "/api/onboarding"),
  rascunho: (dados) => chamar("PUT", "/api/onboarding/rascunho", dados),
  arquivo: (tipo, arquivo) => chamar("POST", `/api/onboarding/arquivos?tipo=${tipo}`, arquivo),
  enviar: (dados) => chamar("POST", "/api/onboarding", dados),
  sair: () => chamar("POST", "/api/onboarding/sair"),
};

// O simulado nunca vale nos endereços públicos: ninguém pode achar que pagou.
const PUBLICO = /(^|\.)(greghi\.dev|github\.io)$/.test(location.hostname);
export const simulado = window.GREGHI.pagamentos === "simulado" && !PUBLICO;
export const servico = simulado ? (await import("./simulado.js")).simulado : servidor;

// Dados pessoais só no greghi.dev: a cópia do GitHub Pages, o www e o endereço dos modelos levam para lá.
export const mudandoDeEndereco = /^((www|modelos)\.greghi\.dev|greghiapm\.github\.io)$/.test(location.hostname);
if (mudandoDeEndereco) location.replace("https://greghi.dev" + location.pathname + location.search + location.hash);
