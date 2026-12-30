// Erros de campo e links do WhatsApp, usados em /assinar e /onboarding.
import { WHATSAPP } from "./catalogo.js";

export const $ = (id) => document.getElementById(id);
export const zap = (texto) => `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(texto)}`;
export const reais = (c) => (c / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

// Cada campo tem um <p class="erro" id="erro-NOME">. Texto vazio limpa.
export function marcarErro(nome, texto = "") {
  const p = $("erro-" + nome);
  if (!p) return false;
  p.textContent = texto;
  p.closest(".campo").querySelectorAll("input, textarea, select").forEach((c) => (texto ? c.setAttribute("aria-invalid", "true") : c.removeAttribute("aria-invalid")));
  return true;
}

// Mostra os erros e leva o foco ao primeiro. Devolve true se não havia nenhum.
export function mostrarErros(erros) {
  const nomes = Object.keys(erros).filter((n) => marcarErro(n, erros[n]));
  if (nomes.length) {
    const primeiro = [...document.querySelectorAll('[aria-invalid="true"]')].find((c) => c.offsetParent !== null);
    primeiro?.focus();
  }
  return nomes.length === 0;
}

// Máscara que não atrapalha quem corrige no meio do texto
export function mascarar(campo, mascara) {
  campo.addEventListener("input", () => {
    if (campo.selectionStart === campo.value.length) campo.value = mascara(campo.value);
  });
  campo.addEventListener("blur", () => { campo.value = mascara(campo.value); });
}

// Aviso geral, lido na hora pelo leitor de tela
export const avisar = (texto) => { $("aviso").textContent = texto; $("aviso").hidden = !texto; };
