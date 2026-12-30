// Regras dos campos, usadas pelo navegador (mensagem na hora) e pelo servidor (que é quem decide).

export const soDigitos = (t) => String(t ?? "").replace(/\D/g, "");
export const limparDocumento = (t) => String(t ?? "").toUpperCase().replace(/[^0-9A-Z]/g, "");

function cpfValido(c) {
  if (!/^\d{11}$/.test(c) || /^(\d)\1+$/.test(c)) return false;
  const digito = (n) => {
    const soma = [...c.slice(0, n)].reduce((s, x, i) => s + Number(x) * (n + 1 - i), 0);
    return ((soma * 10) % 11) % 10;
  };
  return digito(9) === Number(c[9]) && digito(10) === Number(c[10]);
}

// Desde julho de 2026 o CNPJ novo pode ter letras nas 12 primeiras posições. A conta usa o código do caractere menos 48.
function cnpjValido(c) {
  if (!/^[0-9A-Z]{12}\d{2}$/.test(c) || /^(\d)\1+$/.test(c)) return false;
  const digito = (n) => {
    const soma = [...c.slice(0, n)].reduce((s, x, i) => s + (x.charCodeAt(0) - 48) * (((n - 1 - i) % 8) + 2), 0);
    return soma % 11 < 2 ? 0 : 11 - (soma % 11);
  };
  return digito(12) === Number(c[12]) && digito(13) === Number(c[13]);
}

// "cpf", "cnpj" ou null (inválido)
export function tipoDocumento(texto) {
  const c = limparDocumento(texto);
  return cpfValido(c) ? "cpf" : cnpjValido(c) ? "cnpj" : null;
}

const DDDS = new Set("11 12 13 14 15 16 17 18 19 21 22 24 27 28 31 32 33 34 35 37 38 41 42 43 44 45 46 47 48 49 51 53 54 55 61 62 63 64 65 66 67 68 69 71 73 74 75 77 79 81 82 83 84 85 86 87 88 89 91 92 93 94 95 96 97 98 99".split(" "));
// Celular com 9 na frente ou fixo: o WhatsApp Business aceita os dois.
export function telefoneValido(texto) {
  const d = soDigitos(texto);
  return DDDS.has(d.slice(0, 2)) && (/^\d{2}9\d{8}$/.test(d) || /^\d{2}[2-5]\d{7}$/.test(d));
}

export const emailValido = (t) => t.length <= 120 && /^[^\s@<>"',;:\\]+@[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}$/i.test(t);

// ---- máscaras ----
export function mascaraTelefone(t) {
  let d = soDigitos(t);
  if (d.length > 11 && d.startsWith("55")) d = d.slice(2); // número colado com o código do Brasil
  d = d.slice(0, 11);
  if (d.length < 3) return d;
  const meio = d.length > 10 ? 7 : 6;
  return `(${d.slice(0, 2)}) ${d.slice(2, meio)}${d.length > meio ? "-" + d.slice(meio) : ""}`;
}

export function mascaraDocumento(t) {
  const c = limparDocumento(t).slice(0, 14);
  if (/^\d{0,11}$/.test(c)) {
    return c.replace(/^(\d{3})(\d)/, "$1.$2").replace(/^(\d{3}\.\d{3})(\d)/, "$1.$2").replace(/^(\d{3}\.\d{3}\.\d{3})(\d)/, "$1-$2");
  }
  return [c.slice(0, 2), c.slice(2, 5), c.slice(5, 8)].filter(Boolean).join(".") + (c.length > 8 ? "/" + c.slice(8, 12) : "") + (c.length > 12 ? "-" + c.slice(12) : "");
}
