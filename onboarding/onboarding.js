// Briefing em três etapas. O rascunho fica no servidor, ligado à assinatura; aqui no navegador nada é guardado.
import { MODELOS, PLANOS } from "../lib/catalogo.js";
import { $, avisar, marcarErro, mascarar, mostrarErros, zap } from "../lib/formulario.js";
import { mensagemDe, mudandoDeEndereco, servico, simulado } from "../lib/pagamentos.js";
import { mascaraTelefone, telefoneValido } from "../lib/validacao.js";

const form = $("formulario");
const TEXTOS = ["cores", "resumo", "principal", "whatsapp", "regiao", "horario", "instagram", "dominio", "siteAtual", "referencias"];
const MAX = 5 * 1024 * 1024, MAX_FOTOS = 10;
const arquivos = { logo: [], fotos: [] };
let passo = 1, pedido = null, enviando = 0;

// ---------- regras de cada etapa (o servidor confere tudo de novo) ----------
const tamanho = (nome, min, aviso) => () => (form[nome].value.trim().length >= min ? "" : aviso);
const endereco = (v) => { try { return /^https?:$/.test(new URL(v).protocol) && new URL(v).hostname.includes("."); } catch { return false; } };
const REGRAS = {
  1: {
    logo: () => (arquivos.logo.length || $("semLogo").checked ? "" : "Envie o logo ou marque que ainda não tem."),
    resumo: tamanho("resumo", 10, "Conte em uma ou duas linhas o que a empresa faz."),
    principal: tamanho("principal", 2, "Diga o serviço ou produto principal."),
  },
  2: {
    whatsapp: () => (telefoneValido(form.whatsapp.value) ? "" : "Confira o WhatsApp, com DDD."),
    regiao: tamanho("regiao", 2, "Diga a cidade ou região que você atende."),
    horario: tamanho("horario", 2, "Diga o horário de atendimento."),
    dominioSituacao: () => (form.dominioSituacao.value ? "" : "Escolha uma opção."),
    dominio: () => (form.dominioSituacao.value !== "tenho" || /^(https?:\/\/)?([a-z0-9-]+\.)+[a-z]{2,}(\/.*)?$/i.test(form.dominio.value.trim()) ? "" : "Escreva o domínio, como suaempresa.com.br."),
  },
  3: { siteAtual: () => (!form.siteAtual.value.trim() || endereco(form.siteAtual.value.trim()) ? "" : "Copie o endereço completo, começando com https://") },
};
const ETAPA_DE = { cores: 1, instagram: 2, referencias: 3, fotos: 3, ...Object.fromEntries(Object.entries(REGRAS).flatMap(([n, r]) => Object.keys(r).map((c) => [c, Number(n)]))) };
function conferir(n) {
  const erros = {};
  for (const [campo, regra] of Object.entries(REGRAS[n])) { const t = regra(); marcarErro(campo, t); if (t) erros[campo] = t; }
  return erros;
}

// ---------- etapas ----------
function irPara(n, focar = true) {
  passo = n;
  document.querySelectorAll("[data-etapa]").forEach((e) => { e.hidden = Number(e.dataset.etapa) !== n; });
  $("passos").querySelectorAll("button").forEach((b) => {
    const este = Number(b.dataset.passo);
    b.disabled = este > n;
    este === n ? b.setAttribute("aria-current", "step") : b.removeAttribute("aria-current");
  });
  $("voltar").hidden = n === 1;
  $("avancar").textContent = n === 3 ? "Enviar briefing e iniciar produção" : "Continuar";
  avisar("");
  if (focar) { document.querySelector(`[data-etapa="${n}"] h2`).focus({ preventScroll: true }); $("passos").scrollIntoView({ block: "center" }); }
}
$("passos").addEventListener("click", (e) => { const b = e.target.closest("button"); if (b && !b.disabled) irPara(Number(b.dataset.passo)); });
$("voltar").addEventListener("click", () => irPara(passo - 1));

// ---------- rascunho ----------
const lerCampos = () => ({
  logo: arquivos.logo[0] || null, semLogo: $("semLogo").checked, fotos: [...arquivos.fotos], dominioSituacao: form.dominioSituacao.value,
  ...Object.fromEntries(TEXTOS.map((c) => [c, form[c].value])),
});
let espera, guardado = "", fila = Promise.resolve();
function agendar() { clearTimeout(espera); espera = setTimeout(guardar, 1200); }
// Um de cada vez: um rascunho velho nunca chega depois do novo.
function guardar() {
  clearTimeout(espera);
  return (fila = fila.then(async () => {
    const dados = lerCampos(), texto = JSON.stringify(dados);
    if (texto === guardado) return;
    $("salvo").textContent = "Salvando...";
    try {
      await servico.rascunho(dados);
      guardado = texto;
      $("salvo").textContent = simulado ? "Rascunho salvo (demonstração)." : "Rascunho salvo. Você pode fechar e continuar depois neste navegador.";
    } catch (e) {
      $("salvo").textContent = e.codigo === "sem_acesso" || e.codigo === "ja_enviado" ? mensagemDe(e) : "Não consegui salvar agora. Vou tentar de novo quando você continuar.";
    }
  }));
}
form.addEventListener("input", (e) => {
  if (e.target.type === "file") return;
  const campo = e.target.name || e.target.id;
  if (e.target.hasAttribute("aria-invalid") && REGRAS[passo][campo]) marcarErro(campo, REGRAS[passo][campo]());
  agendar();
});
form.addEventListener("focusout", (e) => { const r = REGRAS[passo][e.target.name]; if (r && e.target.type !== "radio" && e.target.value) marcarErro(e.target.name, r()); });
mascarar(form.whatsapp, mascaraTelefone);
const mostrarDominio = () => { $("caixaDominio").hidden = form.dominioSituacao.value !== "tenho"; };
form.addEventListener("change", (e) => {
  if (e.target.name === "dominioSituacao") { mostrarDominio(); marcarErro("dominioSituacao"); }
  if (e.target.id === "semLogo" && e.target.checked) marcarErro("logo");
});

// ---------- arquivos ----------
function desenhar(tipo) {
  $("lista-" + tipo).replaceChildren(...arquivos[tipo].map((url, i) => {
    const li = document.createElement("li"), img = document.createElement("img"), b = document.createElement("button");
    img.src = url;
    img.alt = tipo === "logo" ? "Logo enviado" : `Foto ${i + 1} enviada`;
    b.type = "button";
    b.textContent = "Remover";
    b.setAttribute("aria-label", tipo === "logo" ? "Remover o logo" : `Remover a foto ${i + 1}`);
    b.addEventListener("click", () => { arquivos[tipo] = arquivos[tipo].filter((x) => x !== url); desenhar(tipo); $(tipo).focus(); agendar(); });
    li.append(img, b);
    return li;
  }));
}
for (const tipo of ["logo", "fotos"]) {
  $(tipo).addEventListener("change", async () => {
    const campo = $(tipo), caixa = campo.closest(".arquivo"), rotulo = caixa.querySelector("span"), antes = rotulo.innerHTML, falhas = [];
    let lista = [...campo.files];
    campo.value = "";
    if (tipo === "fotos" && lista.length > MAX_FOTOS - arquivos.fotos.length) { falhas.push(`O limite é de ${MAX_FOTOS} fotos.`); lista = lista.slice(0, MAX_FOTOS - arquivos.fotos.length); }
    marcarErro(tipo);
    enviando++; campo.disabled = true; caixa.classList.add("enviando");
    for (const [i, a] of lista.entries()) {
      rotulo.textContent = lista.length > 1 ? `Enviando ${i + 1} de ${lista.length}...` : "Enviando...";
      if (!/^image\/(png|jpeg|webp)$/.test(a.type)) { falhas.push(`${a.name}: envie em PNG, JPG ou WebP.`); continue; }
      if (a.size > MAX) { falhas.push(`${a.name}: passa de 5 MB.`); continue; }
      try {
        const { url } = await servico.arquivo(tipo === "logo" ? "logo" : "foto", a);
        arquivos[tipo] = tipo === "logo" ? [url] : [...arquivos.fotos, url];
        if (tipo === "logo") $("semLogo").checked = false;
        desenhar(tipo);
      } catch (e) { falhas.push(`${a.name}: ${mensagemDe(e)}`); }
    }
    enviando--; campo.disabled = false; caixa.classList.remove("enviando"); rotulo.innerHTML = antes;
    marcarErro(tipo, falhas.join(" "));
    guardar();
  });
}

// ---------- enviar ----------
form.addEventListener("submit", async (e) => {
  e.preventDefault();
  if ($("avancar").disabled) return;
  if (enviando) return avisar("Espere o arquivo terminar de subir.");
  if (!mostrarErros(conferir(passo))) return;
  if (passo < 3) { guardar(); return irPara(passo + 1); }
  for (const n of [1, 2]) if (Object.keys(conferir(n)).length) { irPara(n); mostrarErros(conferir(n)); return; }
  $("avancar").disabled = true;
  $("avancar").textContent = "Enviando o briefing...";
  clearTimeout(espera);
  await fila;
  try {
    const dados = lerCampos();
    if (dados.dominioSituacao !== "tenho") dados.dominio = "";
    if (dados.logo) dados.semLogo = false;
    await servico.enviar(dados);
    medir("complete_onboarding", { plan: pedido.plano, billing: pedido.periodo });
    contar("briefing", pedido.plano);
    concluir(dados);
  } catch (erro) {
    if (erro.campos) {
      irPara(Math.min(...Object.keys(erro.campos).map((c) => ETAPA_DE[c] || 3)));
      mostrarErros(erro.campos);
      avisar("Confira os campos marcados.");
    } else { avisar(mensagemDe(erro)); $("aviso").scrollIntoView({ block: "center" }); }
  } finally {
    $("avancar").disabled = false;
    if (passo === 3) $("avancar").textContent = "Enviar briefing e iniciar produção";
  }
});

const nomeModelo = () => { const m = MODELOS.find((x) => x.id === pedido.modelo); return m ? `${m.nome} (${m.tipo.toLowerCase()})` : "a combinar"; };
function concluir(dados) {
  $("briefing").hidden = true;
  $("pronto").hidden = false;
  // Só o essencial do pedido: nada de CPF, CNPJ ou e-mail.
  $("resumoZap").href = zap([
    `Olá! Acabei de enviar o briefing do site da ${pedido.empresa}.`,
    `Plano: ${PLANOS.find((p) => p.id === pedido.plano)?.nome} (${pedido.periodo})`,
    `Modelo: ${nomeModelo()}`,
    ...(dados?.principal ? [`Serviço principal: ${dados.principal}`, `Região: ${dados.regiao}`] : []),
  ].join("\n"));
  $("prontoTitulo").focus({ preventScroll: true });
  scrollTo({ top: 0 });
}

// ---------- sair ----------
$("sair").addEventListener("click", async () => {
  $("sair").disabled = true;
  $("erroSair").hidden = true;
  try {
    clearTimeout(espera);
    if (!$("briefing").hidden) await guardar(); // o que foi digitado por último não se perde
    await servico.sair();
  } catch (e) {
    if (e.codigo !== "sem_acesso") { $("erroSair").textContent = "Não consegui encerrar o acesso. Tente de novo."; $("erroSair").hidden = false; $("sair").disabled = false; return; }
  }
  clearTimeout(espera);
  form.reset(); arquivos.logo = []; arquivos.fotos = []; pedido = null;
  for (const id of ["lista-logo", "lista-fotos"]) $(id).replaceChildren();
  $("titulo").textContent = ""; $("resumoZap").removeAttribute("href");
  for (const id of ["briefing", "pronto", "sessao"]) $(id).hidden = true;
  $("saiu").hidden = false;
  $("saiuTitulo").focus({ preventScroll: true });
  scrollTo({ top: 0 });
});

// ---------- início ----------
async function iniciar() {
  $("ajuda").href = zap("Olá! Estou preenchendo o briefing do meu site e preciso de ajuda.");
  $("pedirLink").href = zap("Olá! Preciso do link do briefing do meu site.");
  $("demo").hidden = !simulado;
  // O link enviado por mensagem traz #t=TOKEN. O # não vai ao servidor; o token sai do endereço antes de qualquer coisa.
  const token = new URLSearchParams(location.hash.slice(1)).get("t");
  if (token) history.replaceState(null, "", location.pathname);
  let b;
  try {
    // link que já foi usado neste navegador: o acesso está no cookie, e a busca abaixo resolve
    if (token) await servico.entrar(token).catch((e) => { if (e.codigo !== "sem_acesso") throw e; });
    b = await servico.briefing();
  } catch (e) {
    if (!/^(sem_acesso|desligado)$/.test(e.codigo)) $("semAcessoTexto").textContent = mensagemDe(e);
    $("semAcesso").hidden = false;
    return;
  }
  pedido = b.pedido;
  $("sessao").hidden = false;
  if (b.enviado) return concluir(b.rascunho);
  const r = b.rascunho || {};
  for (const c of TEXTOS) form[c].value = r[c] || "";
  if (!form.whatsapp.value && pedido.whatsapp) form.whatsapp.value = mascaraTelefone(pedido.whatsapp);
  $("semLogo").checked = Boolean(r.semLogo);
  if (r.dominioSituacao) form.dominioSituacao.value = r.dominioSituacao;
  arquivos.logo = r.logo ? [r.logo] : [];
  arquivos.fotos = r.fotos || [];
  desenhar("logo"); desenhar("fotos"); mostrarDominio();
  guardado = JSON.stringify(lerCampos());
  $("titulo").textContent = `Pagamento confirmado. Vamos começar o site da ${pedido.empresa}.`;
  $("briefing").hidden = false;
  irPara(1, false);
}
if (!mudandoDeEndereco) iniciar();
