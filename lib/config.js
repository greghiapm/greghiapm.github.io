// Ligações externas do site. Nada aqui é segredo: este arquivo vai para o navegador.
// Chaves do Asaas e do banco ficam só no servidor (npx wrangler secret put NOME).
window.GREGHI = {
  // ID do GA4 (ex.: "G-XXXXXXXXXX"). Vazio = nada é carregado do Google; os eventos ficam só no dataLayer.
  // Depois de preencher: node gerar.mjs e node gerar-cabecalhos.mjs, que liberam o Google na trava de segurança.
  ga4: "",
  // "servidor" = pagamento de verdade, quando o servidor disser que está configurado; senão, o checkout leva ao WhatsApp.
  // "simulado" = demonstração sem servidor. Não funciona no greghi.dev nem no github.io (lib/pagamentos.js).
  pagamentos: "servidor",
  // Endereço do aviso de privacidade (ex.: "/privacidade/"). Vazio = o checkout não pede dados e leva ao WhatsApp.
  privacidade: "",
};
