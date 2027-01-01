// Checkout de uma etapa. As regras de verdade (preço, plano do modelo, documento) são conferidas de novo no servidor.
import { MODELOS, PLANOS } from "../lib/catalogo.js";
import { $, avisar, marcarErro, mascarar, mostrarErros, reais, zap } from "../lib/formulario.js";
import { mensagemDe, mudandoDeEndereco, servico, simulado } from "../lib/pagamentos.js";
import { emailValido, mascaraDocumento, mascaraTelefone, telefoneValido, tipoDocumento } from "../lib/validacao.js";

const parametros = new URLSearchParams(location.search || location.hash.slice(1));
const form = $("formulario");
const ordem = (id) => PLANOS.findIndex((p) => p.id === id);
const planoDe = (id) => PLANOS.find((p) => p.id === id);
const modeloDe = (id) => MODELOS.find((m) => m.id === id);
const periodo = () => document.querySelector('input[name="periodo"]:checked').value;
let precos = {}, consulta = 0;

// ---------- resumo ----------
function montarEscolhas() {
  $("plano").append(...PLANOS.map((p) => new Option(p.nome, p.id)));
  $("modelo").append(new Option("Decidir depois, com ajuda", ""), ...MODELOS.map((m) => new Option(`${m.tipo} (${m.nome})`, m.id)));
  const modelo = modeloDe(parametros.get("modelo"));
  $("modelo").value = modelo?.id || "";
  $("plano").value = planoDe(parametros.get("plano"))?.id || modelo?.plano || PLANOS[0].id;
  if (parametros.get("periodo") === "anual") document.querySelector('input[name="periodo"][value="anual"]').checked = true;
}

// Quando o modelo pede um plano maior, o plano sobe junto e a pessoa fica sabendo.
function combinar(mudou) {
  const modelo = modeloDe($("modelo").value), nota = $("notaPlano");
  nota.hidden = true;
  if (!modelo || ordem($("plano").value) >= ordem(modelo.plano)) return;
  if (mudou === "plano") {
    $("modelo").value = "";
    nota.textContent = `O modelo ${modelo.nome} pede o plano ${planoDe(modelo.plano).nome}. Como você escolheu um plano menor, o modelo saiu do pedido.`;
  } else {
    $("plano").value = modelo.plano;
    nota.textContent = `O modelo ${modelo.nome} pede o plano ${planoDe(modelo.plano).nome}. Já ajustei o plano para você.`;
  }
  nota.hidden = false;
}

const valorAtual = () => precos[$("plano").value]?.[periodo()] ?? null;
const tabela = () => valorAtual() ?? planoDe($("plano").value)[periodo()] ?? null; // só para mostrar: quem cobra é o servidor

function resumo(mudou) {
  combinar(mudou);
  const plano = planoDe($("plano").value), modelo = modeloDe($("modelo").value), anual = periodo() === "anual";
  $("limites").replaceChildren(...plano.limites.map(([nome, valor]) => {
    const linha = document.createElement("div"), dt = document.createElement("dt"), dd = document.createElement("dd");
    dt.textContent = nome; dd.textContent = valor;
    linha.append(dt, dd);
    return linha;
  }));
  $("modeloVisto").hidden = !modelo;
  if (modelo) {
    $("modeloVisto").querySelector("img").src = "../" + modelo.imagem;
    $("modeloVisto").querySelector("span").textContent = "Demonstração com negócio fictício. O seu site leva a sua marca, os seus textos e as suas fotos.";
  }
  $("periodo").hidden = !plano.compra;
  const valor = tabela();
  $("totalRotulo").textContent = !plano.compra ? "Total" : anual ? "Total por ano" : "Total por mês";
  $("total").textContent = !plano.compra ? "Na proposta" : valor ? reais(valor) : "Preço a definir";
  $("total").classList.toggle("sem-preco", plano.compra && !valor);
  $("totalNota").textContent = !plano.compra ? "Você só contrata depois de aprovar a proposta por escrito."
    : (valor && anual ? `Equivale a ${reais(Math.round(valor / 12))} por mês. ` : "") + "Sem taxa de adesão. O registro do domínio é pago por você direto ao Registro.br. Em sites de entregas, quem paga sou eu.";
  $("resumoCurto").textContent = !plano.compra ? plano.nome : `${plano.nome}, ${valor ? reais(valor) : "preço a definir"}`;
  $("riscoPeriodo").textContent = anual ? "Um pagamento por ano. Se sair antes, os meses usados são recalculados pelo preço mensal e eu devolvo o que sobrar." : "Um pagamento por mês, sem tempo mínimo e sem multa.";
  escolherTela();
}

// ---------- telas ----------
function mostrar(tela) { for (const t of ["formulario", "pagar", "conversar"]) $(t).hidden = t !== tela; }

// Sem gateway ligado, sem preço ou no Sob Medida: a conversa segue no WhatsApp, e nenhum dado é pedido.
function escolherTela() {
  if (!$("pagar").hidden) return;
  const plano = planoDe($("plano").value), modelo = modeloDe($("modelo").value);
  const pagaAqui = plano.compra && (simulado || valorAtual());
  $("intro").textContent = pagaAqui ? "Confira o resumo, preencha os seus dados e pague. Leva uns 2 minutos." : "Confira o resumo e continue pelo WhatsApp.";
  if (pagaAqui) return mostrar("formulario");
  const com = modelo ? `, partindo do modelo ${modelo.nome} (${modelo.tipo.toLowerCase()})` : "";
  $("conversarTitulo").textContent = plano.compra ? "Vamos fechar pelo WhatsApp" : "O Sob Medida começa por uma conversa";
  $("conversarTexto").textContent = plano.compra ? `O pagamento pelo site ainda não está aberto para este plano. Mande a mensagem pronta e eu respondo com ${tabela() ? "a forma de pagamento" : "o valor"} e os próximos passos.`
    : "Você conta o que precisa e recebe a proposta por escrito, com o que está incluído, o prazo e o valor.";
  $("conversarBotao").href = zap(plano.compra ? `Olá! Quero assinar o plano ${plano.nome} (${periodo()}${tabela() ? `, ${reais(tabela())}` : ""})${com}.` : `Olá! Quero uma proposta do plano ${plano.nome}${com}.`);
  $("conversarBotao").dataset.ev = "whatsapp|checkout";
  mostrar("conversar");
}

// ---------- dados ----------
const REGRAS = {
  nome: (v) => (v.trim().length >= 3 && v.trim().includes(" ") ? "" : "Escreva o nome e o sobrenome."),
  empresa: (v) => (v.trim().length >= 2 ? "" : "Escreva o nome da empresa."),
  email: (v) => (emailValido(v.trim()) ? "" : "Confira o e-mail. Exemplo: voce@empresa.com.br"),
  whatsapp: (v) => (telefoneValido(v) ? "" : "Confira o WhatsApp, com DDD."),
  documento: (v) => (tipoDocumento(v) ? "" : "Confira os números do CPF ou CNPJ."),
};
mascarar(form.whatsapp, mascaraTelefone);
mascarar(form.documento, mascaraDocumento);
for (const [nome, regra] of Object.entries(REGRAS)) {
  form[nome].addEventListener("blur", () => { if (form[nome].value) marcarErro(nome, regra(form[nome].value)); });
  form[nome].addEventListener("input", () => { if (form[nome].hasAttribute("aria-invalid")) marcarErro(nome, regra(form[nome].value)); });
}
const rotuloEnviar = () => { $("enviar").textContent = form.pagamento.value === "pix" ? "Gerar o Pix" : "Continuar para o cartão"; };
form.addEventListener("change", rotuloEnviar);

const compra = () => ({ plan: $("plano").value, billing: periodo(), template: $("modelo").value || "nao-escolhido", ...(valorAtual() && { value: valorAtual() / 100, currency: "BRL" }) });

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  if ($("enviar").disabled) return;
  avisar("");
  const erros = {};
  for (const [nome, regra] of Object.entries(REGRAS)) { const t = regra(form[nome].value); marcarErro(nome, t); if (t) erros[nome] = t; }
  if (!mostrarErros(erros)) return;
  $("enviar").disabled = true;
  $("enviar").textContent = "Preparando o pagamento...";
  try {
    const dados = Object.fromEntries(Object.keys(REGRAS).map((n) => [n, form[n].value]));
    const r = await servico.assinar({ ...dados, plano: $("plano").value, periodo: periodo(), pagamento: form.pagamento.value, modelo: $("modelo").value || null, chave: crypto.randomUUID() });
    marcarPedido(true);
    if (r.valor && r.valor !== valorAtual()) { precos[$("plano").value][periodo()] = r.valor; resumo(); }
    pagar(r);
  } catch (erro) {
    // o pedido anterior já estava pago: nada de cobrar de novo
    if (erro.codigo === "ja_pago") { $("pix").hidden = $("cartao").hidden = true; $("titulo").textContent = "O seu pagamento já foi recebido"; $("intro").textContent = "Nenhuma cobrança nova foi feita."; travarResumo(true); mostrar("pagar"); acompanhar(); }
    else if (erro.campos && !mostrarErros(erro.campos)) avisar("Confira os campos marcados.");
    else { avisar(mensagemDe(erro)); $("aviso").scrollIntoView({ block: "center" }); }
  } finally {
    $("enviar").disabled = false;
    rotuloEnviar();
  }
});

// ---------- pagamento ----------
// Só um lembrete de que existe um pedido neste navegador; o acesso em si está em um cookie que script não lê.
function marcarPedido(sim) { try { sim ? localStorage.setItem("pedido", String(Date.now())) : localStorage.removeItem("pedido"); } catch {} }
const temPedido = () => { try { return Date.now() - Number(localStorage.getItem("pedido")) < 48 * 3600 * 1000; } catch { return false; } };

function travarResumo(sim) { for (const c of $("resumo").querySelectorAll("select, input")) c.disabled = sim; }

function pagar({ pix, link }) {
  $("titulo").textContent = pix ? "Pague com Pix" : "Pague com cartão";
  $("intro").textContent = pix ? "Assim que o banco confirmar, a sua assinatura é ativada e o briefing abre aqui." : "Falta só o pagamento. Depois dele, o briefing abre aqui.";
  $("pix").hidden = !pix;
  $("cartao").hidden = !link;
  if (pix) { $("pixImagem").src = pix.imagem; $("pixCodigo").value = pix.codigo; $("copiado").textContent = ""; }
  if (link) $("abrirCartao").href = link;
  travarResumo(true);
  mostrar("pagar");
  $("titulo").focus({ preventScroll: true });
  scrollTo({ top: 0 });
  // no cartão de verdade, a página vai embora agora e volta por ?retorno=1
  if (link && !simulado) location.assign(link);
  acompanhar();
}

$("copiar").addEventListener("click", async () => {
  try { await navigator.clipboard.writeText($("pixCodigo").value); }
  catch { $("pixCodigo").select(); $("copiado").textContent = "Não consegui copiar. O código está selecionado: use Ctrl+C ou Copiar."; return; }
  $("copiado").textContent = "Código copiado. Agora é só colar no aplicativo do banco.";
});

$("corrigir").addEventListener("click", () => {
  consulta++;
  travarResumo(false);
  $("titulo").textContent = "Assine o seu site";
  $("intro").textContent = "Mude o que precisar e gere o pagamento de novo. O pedido anterior é cancelado.";
  mostrar("formulario");
  resumo();
  $("titulo").focus({ preventScroll: true });
  scrollTo({ top: 0 });
});

async function acompanhar() {
  const minha = ++consulta, inicio = Date.now();
  const esperando = $("esperando"), depois = $("depois");
  esperando.hidden = false; depois.hidden = true;
  esperando.textContent = "Esperando a confirmação do pagamento. Pode deixar esta página aberta.";
  while (minha === consulta) {
    const passou = Date.now() - inicio;
    await new Promise((r) => setTimeout(r, passou < 5 * 60000 ? 4000 : 20000));
    if (minha !== consulta) return;
    if (document.hidden) continue;
    let r;
    try { r = await servico.situacao(); } catch (e) { if (e.codigo === "sem_pedido") return parar("Não encontrei um pedido aberto neste navegador. Se você já pagou, chame no WhatsApp e eu confirmo.", true); continue; }
    if (minha !== consulta) return;
    if (r.situacao === "pago") return concluir(r);
    if (r.situacao === "recusado") return parar("O pagamento não foi aprovado. Confira o cartão ou escolha o Pix.", false);
    if (r.situacao === "cancelado") return parar("Este pedido foi cancelado. Gere um novo pagamento para continuar.", false);
    if (passou > 60 * 60000) return parar("Ainda não recebi a confirmação do banco. Se você já pagou, chame no WhatsApp: o pedido não se perde.", true);
  }
}
function parar(texto, conversa) {
  $("esperando").hidden = true;
  avisar(texto);
  $("corrigir").textContent = "Gerar outro pagamento";
  if (!conversa) return;
  const a = document.createElement("a");
  Object.assign(a, { className: "btn", textContent: "Chamar no WhatsApp", target: "_blank", rel: "noopener", href: zap("Olá! Fiz um pedido de assinatura pelo site e quero confirmar o pagamento.") });
  a.dataset.ev = "whatsapp|checkout";
  $("depois").replaceChildren(a);
  $("depois").hidden = false;
}

function concluir(r) {
  $("esperando").textContent = "Pagamento confirmado. Abrindo o briefing...";
  let jaContado = false;
  try { jaContado = sessionStorage.getItem("compraContada") === "1"; sessionStorage.setItem("compraContada", "1"); } catch {}
  if (!jaContado) {
    medir("purchase_subscription", { plan: r.plano, billing: r.periodo, ...(r.valor && { value: r.valor / 100, currency: "BRL" }) });
    contar("assinatura", r.plano);
  }
  setTimeout(() => location.assign("../onboarding/" + (simulado ? "index.html" : "")), 900); // tempo de ler e de o evento sair
}

// ---------- início ----------
async function iniciar() {
  montarEscolhas();
  const privacidade = window.GREGHI.privacidade;
  if (privacidade) { $("linkPrivacidade").hidden = false; $("linkPrivacidade").querySelector("a").href = privacidade; }
  if (matchMedia("(max-width: 900px)").matches) $("resumo").open = false;
  try {
    const r = await servico.planos();
    if (r.ativo && (simulado || privacidade)) precos = r.planos;
    if (r.teste) {
      $("demo").textContent = simulado ? "Demonstração: nenhum pagamento é feito e nada do que você digitar é enviado." : "Ambiente de teste: nenhum pagamento aqui é de verdade.";
      $("demo").hidden = false;
    }
  } catch { /* sem resposta do servidor: segue sem preço, para o WhatsApp */ }
  $("checkout").hidden = false;
  resumo();
  $("plano").addEventListener("change", () => resumo("plano"));
  $("modelo").addEventListener("change", () => { resumo("modelo"); if ($("modelo").value) medir("select_template", { template: $("modelo").value, source: "checkout" }); });
  $("periodo").addEventListener("change", () => { resumo(); medir("view_pricing_toggle", { billing: periodo(), source: "checkout" }); });

  if (parametros.get("retorno") === "1") {
    history.replaceState(null, "", location.pathname);
    $("titulo").textContent = "Confirmando o seu pagamento";
    $("intro").textContent = "O cartão costuma confirmar em menos de um minuto.";
    $("resumo").hidden = true; // a escolha está no pedido, não nesta página
    mostrar("pagar");
    return acompanhar();
  }
  if (!$("formulario").hidden) { medir("begin_checkout", compra()); contar("checkout", $("plano").value); }
  if (!simulado && temPedido()) {
    servico.situacao().then((r) => { if (r.situacao === "pago") $("retomar").hidden = false; }, () => marcarPedido(false));
  }
}
if (!mudandoDeEndereco) iniciar();
