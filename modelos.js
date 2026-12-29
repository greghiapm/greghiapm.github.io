// Como cada demonstração aparece no Google e nas respostas de IA. Depois de editar, rode "node gerar.mjs".
// O título diz "modelo" de propósito: o negócio é fictício, e quem procura um site assim precisa saber disso.
// "ver" é a página de serviço ligada ao modelo (pasta e texto do link).
const LOJA = ["criacao-de-loja-virtual", "Criação de loja virtual"], SITE = ["criacao-de-sites", "Criação de sites"], WEB = ["desenvolvedora-web-freelancer", "Sistemas web sob medida"];
const MODELOS = {
  "advocacia": { titulo: "Modelo de site para advogado e escritório de advocacia | Queiroga & Amarante", ver: ["site-para-advogado", "Site para advogado"] },
  "agenda": { titulo: "Modelo de site para bar com agenda da semana | Jatobá Bar e Quintal", ver: ["agenda-para-bar", "Site para bar"] },
  "arquitetura": { titulo: "Modelo de site para escritório de arquitetura com portfólio de obras | Vão Livre", ver: SITE },
  "cafe": { titulo: "Modelo de loja virtual com clube de assinatura | Grão Norte", ver: LOJA },
  "cogumelos": { titulo: "Modelo de blog e revista online | Micélio", ver: SITE },
  "curso": { titulo: "Modelo de página de venda de curso online com área de membros | Trilha Aquarela", ver: SITE },
  "delivery": { titulo: "Modelo de cardápio digital para pizzaria e delivery | Brasa & Massa", ver: LOJA },
  "embalagens": { titulo: "Modelo de catálogo online B2B com orçamento | Caixa Certa", ver: LOJA },
  "energia-solar": { titulo: "Modelo de landing page para energia solar com simulador | Telhado Claro", ver: SITE },
  "estetica": { titulo: "Modelo de site para clínica de estética com agendamento online | Tez", ver: SITE },
  "festival": { titulo: "Modelo de site para festival e evento com ingressos | Ponteio", ver: SITE },
  "fisioterapia": { titulo: "Modelo de site para clínica de fisioterapia com agendamento de sessões | Prumo", ver: SITE },
  "ladrilho": { titulo: "Modelo de site com galeria de antes e depois | Oficina Ladrilho", ver: SITE },
  "loja": { titulo: "Modelo de loja virtual de artesanato, fios e tricô | Novelo", ver: LOJA },
  "luthier": { titulo: "Modelo de site com configurador de produto sob medida | Ateliê Cedro", ver: SITE },
  "meliponario": { titulo: "Modelo de loja virtual de mel e produtos artesanais | Guaraipo", ver: LOJA },
  "morada-serra": { titulo: "Modelo de site para imobiliária com mapa e simulador | Morada Serra", ver: SITE },
  "painel": { titulo: "Modelo de painel financeiro para pequenos negócios | Balancete", ver: WEB },
  "piano": { titulo: "Modelo de site com agendamento online para serviços | Lá 440", ver: SITE },
  "plantas": { titulo: "Modelo de loja de plantas com quiz de recomendação | Folha Alta", ver: LOJA },
  "pousada": { titulo: "Modelo de site para pousada com reserva pelo WhatsApp | Pousada Remanso", ver: ["site-para-pousada", "Site para pousada"] },
  "relojoaria": { titulo: "Modelo de área do cliente para assistência técnica | Ponteiro", ver: WEB },
  "tipografia": { titulo: "Modelo de site para gráfica e produtos personalizados | Prensa", ver: SITE },
};
