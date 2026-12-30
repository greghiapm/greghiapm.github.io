/* O que o servidor aceita receber (Zod). Campo que não está aqui é recusado: dado de cartão, valor ou preço nunca entram.
   O texto de cada erro é o que a pessoa lê embaixo do campo. */
import { z } from 'zod';
import { emailValido, limparDocumento, soDigitos, telefoneValido, tipoDocumento } from '../lib/validacao.js';

// tira espaço sobrando e caracteres de controle
const texto = (min, max, aviso) => z.string().max(max * 4).transform((t) => t.replace(/[\u0000-\u001f\u007f]+/g, ' ').trim())
  .pipe(z.string().min(min, aviso).max(max, `Use até ${max} caracteres.`));
const telefone = z.string().max(30).transform(soDigitos).refine(telefoneValido, 'Confira o WhatsApp, com DDD.');
const link = (aviso) => z.string().trim().max(300).refine((t) => {
  try { return /^https?:$/.test(new URL(t).protocol) && new URL(t).hostname.includes('.'); } catch { return false; }
}, aviso);

export const PEDIDO = z.strictObject({
  nome: texto(3, 100, 'Escreva o seu nome completo.').refine((t) => t.includes(' '), 'Escreva o nome e o sobrenome.'),
  empresa: texto(2, 100, 'Escreva o nome da empresa.'),
  email: z.string().trim().toLowerCase().max(120).refine(emailValido, 'Confira o e-mail.'),
  whatsapp: telefone,
  documento: z.string().max(30).transform(limparDocumento).refine((t) => tipoDocumento(t), 'Confira o CPF ou CNPJ.'),
  plano: z.string().regex(/^[a-z0-9-]{1,40}$/),
  periodo: z.enum(['mensal', 'anual']),
  pagamento: z.enum(['pix', 'cartao']),
  modelo: z.string().regex(/^[a-z0-9-]{1,40}$/).nullable(),
  chave: z.uuid(),
});

const DOMINIO = /^(?=.{4,120}$)([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,}$/;
const CAMPOS_BRIEFING = {
  logo: z.string().max(300).nullable(),
  semLogo: z.boolean(),
  cores: texto(0, 200),
  resumo: texto(10, 400, 'Conte em uma ou duas linhas o que a empresa faz.'),
  principal: texto(2, 150, 'Diga o serviço ou produto principal.'),
  whatsapp: telefone,
  regiao: texto(2, 150, 'Diga a cidade ou região que você atende.'),
  horario: texto(2, 150, 'Diga o horário de atendimento.'),
  instagram: z.string().trim().max(200).transform((t) => t.replace(/^(https?:\/\/)?(www\.)?instagram\.com\//i, '').replace(/^@/, '').replace(/[/?].*$/, ''))
    .refine((t) => /^[A-Za-z0-9._]{0,30}$/.test(t), 'Escreva só o nome do perfil, como @suaempresa.'),
  dominioSituacao: z.enum(['tenho', 'ajuda'], 'Escolha uma opção.'),
  dominio: z.string().trim().toLowerCase().max(200).transform((t) => t.replace(/^https?:\/\//, '').replace(/^www\./, '').replace(/\/.*$/, '')),
  siteAtual: z.union([z.literal(''), link('Copie o endereço completo, começando com https://')]),
  referencias: texto(0, 600),
  fotos: z.array(z.string().max(300)).max(10, 'Envie até 10 fotos.'),
};

export const BRIEFING = z.strictObject(CAMPOS_BRIEFING)
  .refine((b) => b.logo || b.semLogo, { path: ['logo'], error: 'Envie o logo ou marque que ainda não tem.' })
  .refine((b) => b.dominioSituacao !== 'tenho' || DOMINIO.test(b.dominio), { path: ['dominio'], error: 'Escreva o domínio, como suaempresa.com.br.' });

// Rascunho: os mesmos campos, ainda incompletos. Só confere tipo e tamanho.
export const RASCUNHO = z.strictObject({
  logo: z.string().max(300).nullable(), semLogo: z.boolean(), fotos: z.array(z.string().max(300)).max(10),
  ...Object.fromEntries(['cores', 'resumo', 'principal', 'whatsapp', 'regiao', 'horario', 'instagram', 'dominioSituacao', 'dominio', 'siteAtual', 'referencias']
    .map((c) => [c, z.string().max(1000)])),
}).partial();

// { campo: "mensagem" }, só o primeiro erro de cada campo
export const errosDe = (resultado) => {
  const erros = {};
  for (const i of resultado.error.issues) {
    const campo = String(i.path[0] ?? 'geral');
    erros[campo] ??= i.code === 'custom' || /[.]$/.test(i.message) ? i.message : 'Confira este campo.';
  }
  return erros;
};
