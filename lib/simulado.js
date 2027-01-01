/* Demonstração do checkout e do onboarding sem servidor: nada é cobrado, nada sai do navegador e nenhum dado digitado é guardado,
   só a escolha do plano, para a página seguinte. Não vai para o greghi.dev (.assetsignore). */
// Não importe pagamentos.js aqui: ele espera este arquivo carregar, e os dois ficariam parados.
const falha = (codigo) => Object.assign(new Error(codigo), { codigo });

const espera = (ms) => new Promise((r) => setTimeout(r, ms));
let memoria = null;
const guardar = (p) => { memoria = p; try { sessionStorage.setItem("simulado", JSON.stringify(p)); } catch {} };
const ler = () => { try { return memoria || JSON.parse(sessionStorage.getItem("simulado")); } catch { return memoria; } };

// Desenho que lembra um QR Code, de propósito ilegível: ninguém consegue pagar por engano.
function qrFalso() {
  const tela = document.createElement("canvas"), n = 29, q = 8, c = tela.getContext("2d");
  tela.width = tela.height = n * q;
  c.fillStyle = "#fff"; c.fillRect(0, 0, n * q, n * q);
  c.fillStyle = "#1f1d1a";
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if ((x * 7 + y * 13 + ((x * y) % 5)) % 3 === 0) c.fillRect(x * q, y * q, q, q);
  c.fillStyle = "#fff"; c.fillRect(0, 90, n * q, 52);
  c.fillStyle = "#1f1d1a"; c.font = "bold 22px sans-serif"; c.textAlign = "center"; c.fillText("DEMONSTRAÇÃO", (n * q) / 2, 124);
  return tela.toDataURL("image/png");
}

let consultas = 0;
export const simulado = {
  async planos() { return { ativo: true, teste: true, planos: { essencial: { mensal: null, anual: null }, profissional: { mensal: null, anual: null } } }; },
  async assinar(p) {
    await espera(700);
    guardar({ plano: p.plano, periodo: p.periodo, modelo: p.modelo, empresa: p.empresa });
    consultas = 0;
    return p.pagamento === "pix" ? { valor: null, pix: { imagem: qrFalso(), codigo: "DEMONSTRACAO-ESTE-CODIGO-NAO-PAGA-NADA" }, link: null } : { valor: null, pix: null, link: "#simulado" };
  },
  async situacao() { return ++consultas < 3 ? { situacao: "pendente" } : { situacao: "pago", ...ler(), valor: null }; },
  async entrar() { throw falha("sem_acesso"); },
  async briefing() {
    const p = ler() || { plano: "essencial", periodo: "mensal", modelo: null, empresa: "a sua empresa" };
    return { enviado: false, rascunho: {}, pedido: { ...p, whatsapp: "" } };
  },
  async rascunho() { await espera(200); return { ok: true }; },
  async arquivo(_, arquivo) {
    if (arquivo.size > 5 * 1024 * 1024) throw falha("grande_demais");
    const url = await new Promise((r) => { const l = new FileReader(); l.onload = () => r(l.result); l.readAsDataURL(arquivo); });
    return { url };
  },
  async enviar() { await espera(600); return { ok: true }; },
  async sair() { memoria = null; try { sessionStorage.removeItem("simulado"); } catch {} return { ok: true }; },
};
