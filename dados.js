// =====================================================================
//  EDITE AQUI — todo o conteúdo do portfólio vem deste arquivo.
//  Itens marcados com "TODO" precisam ser trocados pelos seus dados.
// =====================================================================

const DADOS = {
  idioma: "pt-BR",
  // Textos fixos usados pelo script.js e pelo gerar.mjs.
  rotulos: { verOnline: "Ver online ↗", codigo: "Código ↗", fotoDe: "Foto de", maisProjetos: "Ver mais projetos", queroUm: "Quero um assim" },
  nome: "Ana Paula Mourão Greghi",
  cargo: "Desenvolvedora Full Stack",
  oferta: "Engenheira de software · Piraju (SP)", // linha ao lado da foto
  chamada: "Sites, lojas virtuais e sistemas web para pequenos negócios",
  resumo:
    "Escolha um modelo parecido com o seu negócio e eu adapto à sua marca, aos seus produtos e ao jeito como você atende. Sou engenheira de software formada pela UTFPR e atendo de Piraju (SP), de forma remota.",

  // Mensagens que já vão escritas no WhatsApp. {modelo} é trocado pelo "modelo" de cada projeto.
  mensagens: {
    geral: "Olá, Ana Paula! Vi o seu site e quero conversar sobre um projeto.",
    modelo: "Olá, Ana Paula! Vi o seu modelo de {modelo} e quero um orçamento.",
  },

  // O que aparece no Google, nas respostas de IA e ao compartilhar o link.
  busca: {
    endereco: "https://greghiapm.github.io/",
    titulo: "Sites e lojas virtuais para pequenos negócios | Ana Paula Greghi, Piraju SP",
    descricao:
      "Sites, lojas virtuais, cardápios, agendamentos e sistemas web para pequenos negócios. Veja os modelos funcionando e peça o seu pelo WhatsApp. Atendimento remoto.",
    cidade: "Piraju",
    estado: "SP",
  },

  foto: "assets/foto.jpg", // opcional: "assets/foto.jpg" (quadrada, ~400x400). Vazio = mostra as iniciais.
  curriculo: "", // opcional: "assets/curriculo.pdf"

  sobre: [
    "Eu faço sites, lojas virtuais e sistemas para quem cuida do próprio negócio e não quer depender de termos técnicos para ter um bom site.",
    "Você me conta pelo WhatsApp como atende hoje. Eu mando uma proposta por escrito, com o que está incluído, o prazo e o valor. Depois, você acompanha tudo em um link de teste, pede os ajustes, e o site só vai ao ar com a sua aprovação.",
    "Você fala direto comigo do começo ao fim. Sou formada em Engenharia de Software pela UTFPR (2023) e cuido tanto da parte que o seu cliente vê quanto da que funciona por trás, como pedidos, agendamentos e painéis.",
  ],

  // Seção "O que eu faço": cada item parte do que o cliente quer resolver. "modelos" liga o nome do projeto (antes do " · ") ao texto do link.
  ofertas: {
    titulo: "O que eu faço",
    intro: "Comece pelo que você quer resolver no seu negócio. Cada item tem um modelo funcionando, de um negócio fictício, para você testar agora.",
    para: "Para",
    testar: "Teste um modelo",
    itens: [
      {
        titulo: "Vender pela internet",
        tipo: "Loja virtual",
        texto: "Seus produtos com foto, preço, carrinho e pagamento, em uma loja que você atualiza sem depender de programador.",
        para: "moda, cosméticos, alimentos, artesanato, produtos por assinatura",
        modelos: { "Grão Norte": "Loja de cafés", "Novelo": "Loja de fios" },
      },
      {
        titulo: "Receber pedidos prontos no WhatsApp",
        tipo: "Cardápio digital e delivery",
        texto: "O cliente escolhe os itens, vê a taxa de entrega e envia o pedido completo. Você não precisa anotar nada.",
        para: "restaurante, pizzaria, lanchonete, confeitaria, marmitaria",
        modelos: { "Brasa & Massa": "Pizzaria" },
      },
      {
        titulo: "Marcar horários e reservas",
        tipo: "Agendamento online",
        texto: "O cliente vê os horários ou as datas livres, sabe o preço e faz o pedido a qualquer hora, sem esperar a sua resposta.",
        para: "clínica, salão, barbearia, estúdio, aulas particulares, pousada",
        modelos: { "Lá 440": "Afinador de pianos", "Pousada Remanso": "Pousada" },
      },
      {
        titulo: "Apresentar o seu trabalho",
        tipo: "Site para empresas e profissionais",
        texto: "Quem procura você entende o que faz, vê exemplos do seu serviço e chama no WhatsApp com um toque.",
        para: "advocacia, contabilidade, arquitetura, construção, imobiliária, prestadores de serviço",
        modelos: { "Queiroga & Amarante": "Escritório de advocacia", "Vão Livre": "Escritório de arquitetura", "Oficina Ladrilho": "Oficina de restauro", "Morada Serra": "Imobiliária" },
      },
      {
        titulo: "Divulgar um curso, um evento ou uma oferta",
        tipo: "Página de venda",
        texto: "Uma página só, com o que a pessoa precisa saber para se inscrever, comprar o ingresso ou pedir um orçamento.",
        para: "cursos, professores, festivais, lançamentos, energia solar",
        modelos: { "Trilha Aquarela": "Curso de aquarela", "Ponteio": "Festival de música", "Telhado Claro": "Energia solar" },
      },
      {
        titulo: "Tirar o atendimento do papel",
        tipo: "Sistema web sob medida",
        texto: "O cliente acompanha o serviço e aprova o orçamento pelo site, sem precisar ligar para saber se já ficou pronto.",
        para: "assistência técnica, oficina, ateliê, escola, serviços com várias etapas",
        modelos: { "Ponteiro": "Relojoaria" },
      },
    ],
    outro: "Não achou o seu caso? Me conte como você atende hoje, e eu digo o que dá para fazer.",
    botao: "Contar pelo WhatsApp",
  },

  habilidades: {
    "O que você recebe": ["Site que funciona no celular", "Contato direto pelo WhatsApp", "Visual com a sua marca"],
    "Como eu trabalho": ["Proposta por escrito", "Link de teste para acompanhar", "Só publico com a sua aprovação"],
  },

  // "principais" fica sempre à vista; "grupos" abre no botão. Em "já usei", só o que aparece em algum projeto publicado.
  tecnologias: {
    titulo: "Tecnologias",
    principais: ["HTML", "CSS", "JavaScript", "C#", ".NET", "PHP", "Laravel", "Wix"],
    verTodas: "Ver todas",
    grupos: {
      "Já usei em projetos": ["TypeScript", "Node.js", "Fastify", "ASP.NET Core", "Blazor", "EF Core", "PostgreSQL", "SQLite", "WordPress", "WooCommerce", "Rust", "Typst", "SVG", "OpenAPI", "Docker", "Git", "GitHub Actions", "Render"],
      "Também posso usar no seu projeto": ["React", "Next.js", "Vue", "Astro", "Tailwind CSS", "Bootstrap", "Python", "MySQL", "Supabase", "Firebase", "Shopify", "Vercel"],
    },
  },

  // "destaque: true" aparece primeiro; os outros ficam em "Ver mais projetos". "links" e "aviso" são opcionais.
  // "modelo" liga o botão "Quero um assim"; sem ele, o card não tem o botão.
  projetos: [
    {
      destaque: true,
      titulo: "Grão Norte · E-commerce completo com clube de assinatura",
      modelo: "loja virtual com assinatura",
      descricao:
        "Venda pela internet e receba todo mês de quem assina. O cliente compra ou assina sozinho, e você acompanha pedidos e vendas em um painel. Loja de cafés fictícia.",
      tecnologias: ["HTML", "CSS", "JavaScript", "Web Crypto", "localStorage", "SVG", "Hash routing"],
      demo: "projetos/cafe/index.html",
      codigo: "https://github.com/greghiapm/greghiapm.github.io/tree/main/projetos/cafe",
      imagem: "assets/cafe.svg",
    },
    {
      destaque: true,
      titulo: "Morada Serra · Site de imobiliária",
      modelo: "site de imobiliária",
      descricao:
        "O cliente acha o imóvel pelo mapa e pelos filtros, simula o financiamento e marca a visita. Os contatos chegam organizados para o corretor. Imobiliária fictícia.",
      tecnologias: ["HTML", "CSS", "JavaScript", "Web Crypto", "localStorage", "SVG"],
      demo: "projetos/morada-serra/index.html",
      codigo: "https://github.com/greghiapm/greghiapm.github.io/tree/main/projetos/morada-serra",
      imagem: "assets/morada-serra.svg",
    },
    {
      destaque: true,
      titulo: "Brasa & Massa · Cardápio digital e delivery",
      modelo: "cardápio digital com delivery",
      descricao:
        "Receba o pedido pronto no WhatsApp, com taxa de entrega e troco calculados, sem anotar item por item. A cozinha acompanha tudo em um painel. Pizzaria fictícia.",
      tecnologias: ["HTML", "CSS", "JavaScript", "localStorage", "Storage events", "SVG"],
      demo: "projetos/delivery/index.html",
      codigo: "https://github.com/greghiapm/greghiapm.github.io/tree/main/projetos/delivery",
      imagem: "assets/delivery.svg",
    },
    {
      destaque: true,
      titulo: "Acolher · Clínica com agendamento online",
      modelo: "site de clínica com agendamento",
      descricao:
        "O paciente marca o horário sozinho e dois não caem na mesma vaga. A equipe vê a agenda em um painel com acesso por profissional. Clínica fictícia.",
      tecnologias: ["C#", ".NET 10", "Blazor WebAssembly", "ASP.NET Core", "EF Core", "xUnit", "Docker"],
      demo: "https://greghiapm.github.io/clinica-psicologia/",
      codigo: "https://github.com/greghiapm/clinica-psicologia",
      links: [
        { texto: "Documentação da API ↗", url: "https://acolher-api-t0ta.onrender.com/docs" },
        { texto: "Código da API ↗", url: "https://github.com/greghiapm/clinica-api" },
      ],
      aviso: "Hospedagem gratuita: a API pode levar cerca de 1 minuto para responder na primeira visita.",
      imagem: "assets/clinica-psicologia.jpg",
    },
    {
      destaque: true,
      titulo: "Trilha Aquarela · Landing page de curso e área de membros",
      modelo: "página de curso com área de alunos",
      descricao:
        "Uma página para vender o seu curso e uma área para o aluno assistir, acompanhar o progresso e emitir o certificado. Curso e pagamento de demonstração.",
      tecnologias: ["HTML", "CSS", "JavaScript", "Web Crypto", "localStorage", "SVG", "PDF"],
      demo: "projetos/curso/index.html",
      codigo: "https://github.com/greghiapm/greghiapm.github.io/tree/main/projetos/curso",
      imagem: "assets/curso.svg",
    },
    {
      destaque: true,
      titulo: "Telhado Claro · Landing page de energia solar",
      modelo: "página de captação de clientes",
      descricao:
        "O visitante faz a conta com os próprios números e já deixa o contato. Você recebe um pedido com as informações de que precisa para responder. Empresa de energia solar fictícia.",
      tecnologias: ["HTML", "CSS", "JavaScript", "SVG"],
      demo: "projetos/energia-solar/index.html",
      codigo: "https://github.com/greghiapm/greghiapm.github.io/tree/main/projetos/energia-solar",
      imagem: "assets/energia-solar.jpg",
    },
    {
      titulo: "Vão Livre · Site de escritório de arquitetura",
      modelo: "site de escritório de arquitetura",
      descricao:
        "Os projetos aparecem com o pedido do cliente e o que foi feito, e quem visita monta o pedido de orçamento para o WhatsApp. Escritório fictício.",
      tecnologias: ["HTML", "CSS", "JavaScript", "SVG", "Content Security Policy"],
      demo: "projetos/arquitetura/index.html",
      codigo: "https://github.com/greghiapm/greghiapm.github.io/tree/main/projetos/arquitetura",
      imagem: "assets/arquitetura.svg",
    },
    {
      titulo: "Queiroga & Amarante · Site de escritório de advocacia",
      modelo: "site de escritório de advocacia",
      descricao:
        "O cliente chega à primeira conversa sabendo quais documentos levar e já com dia e horário escolhidos. Escritório fictício.",
      tecnologias: ["HTML", "CSS", "JavaScript", "Content Security Policy"],
      demo: "projetos/advocacia/index.html",
      codigo: "https://github.com/greghiapm/greghiapm.github.io/tree/main/projetos/advocacia",
      imagem: "assets/advocacia.jpg",
    },
    {
      titulo: "Pousada Remanso · Diárias e pedido de reserva",
      modelo: "site de pousada com pedido de reserva",
      descricao:
        "O hóspede vê as datas livres, sabe quanto vai pagar e manda o pedido de reserva pronto no WhatsApp. Pousada fictícia.",
      tecnologias: ["HTML", "CSS", "JavaScript", "SVG", "Content Security Policy"],
      demo: "projetos/pousada/index.html",
      codigo: "https://github.com/greghiapm/greghiapm.github.io/tree/main/projetos/pousada",
      imagem: "assets/pousada.jpg",
    },
    {
      titulo: "Jatobá Bar e Quintal · Agenda da semana",
      modelo: "agenda da semana para bar",
      descricao:
        "Quem abre o site vê o que tem hoje. Você muda a programação pelo celular e já sai com o texto pronto para o WhatsApp. Bar fictício.",
      tecnologias: ["HTML", "CSS", "JavaScript", "localStorage", "Content Security Policy"],
      demo: "projetos/agenda/index.html",
      codigo: "https://github.com/greghiapm/greghiapm.github.io/tree/main/projetos/agenda",
      imagem: "assets/agenda.jpg",
    },
    {
      titulo: "Carteira digital · API de transferências",
      descricao: "API para guardar saldo, transferir entre usuários e consultar extrato, sem cobrança repetida nem saldo gasto duas vezes.",
      tecnologias: ["TypeScript", "Node.js", "Fastify", "PostgreSQL", "OpenAPI", "GitHub Actions"],
      demo: "https://api-carteira-cqqv.onrender.com/docs",
      codigo: "https://github.com/greghiapm/api-carteira",
      aviso: "Hospedagem gratuita: a primeira abertura pode levar cerca de 1 minuto.",
      imagem: "assets/api-carteira.jpg",
    },
    {
      titulo: "Papelada · Recibos, propostas e contratos em PDF",
      descricao: "API que recebe os dados, confere CPF e CNPJ, calcula os totais e devolve o PDF pronto na cor da marca.",
      tecnologias: ["Rust", "Typst", "OpenAPI", "Docker"],
      demo: "",
      codigo: "https://github.com/greghiapm/papelada",
      imagem: "assets/papelada.jpg",
    },
    {
      titulo: "Restinga · Loja virtual em WooCommerce",
      modelo: "loja virtual em WooCommerce",
      descricao:
        "Loja de roupas em WordPress, que você atualiza sem depender de programador: filtros por cor e tamanho, entrega pelo CEP e desconto no Pix. Loja fictícia, com pagamentos simulados.",
      tecnologias: ["WordPress", "WooCommerce", "PHP", "JavaScript", "CSS"],
      demo: "https://playground.wordpress.net/?mode=seamless&blueprint-url=https://raw.githubusercontent.com/greghiapm/loja-restinga/main/blueprint.json",
      codigo: "https://github.com/greghiapm/loja-restinga",
      aviso: "A loja é montada no seu navegador: a primeira abertura leva cerca de 1 minuto.",
      imagem: "assets/restinga.jpg",
    },
    {
      titulo: "Tribuna · Busca de palestrantes em Wix",
      modelo: "site de agência com busca",
      descricao:
        "O cliente descreve o evento e recebe os nomes que mais combinam, com lista para compartilhar. O conteúdo é editado no Wix. Agência de palestrantes fictícia.",
      tecnologias: ["Wix Headless", "Wix CMS", "JavaScript", "HTML", "CSS"],
      demo: "https://headless-kthfjzqcqji-greghiapm-1409.wix-site-host.com",
      codigo: "https://github.com/greghiapm/greghiapm.github.io/tree/main/projetos/tribuna",
      imagem: "assets/tribuna.jpg",
    },
    {
      titulo: "Caixa Certa · Catálogo B2B com planilha",
      modelo: "catálogo de produtos",
      descricao:
        "O cliente informa a medida, encontra o produto certo e monta o orçamento sozinho. Você atualiza o catálogo por planilha. Empresa de embalagens fictícia.",
      tecnologias: ["HTML", "CSS", "JavaScript", "SVG", "CSV"],
      demo: "projetos/embalagens/index.html",
      codigo: "https://github.com/greghiapm/greghiapm.github.io/tree/main/projetos/embalagens",
      imagem: "assets/embalagens.jpg",
    },
    {
      titulo: "Balancete · Painel financeiro",
      descricao: "Painel para pequenos negócios, com dados fictícios: entradas, saídas, despesas por categoria e contas a receber.",
      tecnologias: ["HTML", "CSS", "JavaScript", "SVG", "CSV"],
      demo: "projetos/painel/index.html",
      codigo: "https://github.com/greghiapm/greghiapm.github.io/tree/main/projetos/painel",
      imagem: "assets/painel.jpg",
    },
    {
      titulo: "Folha Alta · Quiz de plantas",
      modelo: "site com teste de recomendação",
      descricao:
        "Um teste de quatro perguntas indica o produto certo para quem não sabe o que escolher. Loja de plantas fictícia.",
      tecnologias: ["HTML", "CSS", "JavaScript", "SVG"],
      demo: "projetos/plantas/index.html",
      codigo: "https://github.com/greghiapm/greghiapm.github.io/tree/main/projetos/plantas",
      imagem: "assets/plantas.jpg",
    },
    {
      titulo: "Novelo · E-commerce de fios",
      modelo: "loja virtual",
      descricao:
        "Loja completa, da busca à confirmação do pedido, com uma calculadora que diz quanto comprar para cada projeto. Loja de fios fictícia.",
      tecnologias: ["HTML", "CSS", "JavaScript", "localStorage", "<dialog>", "SVG"],
      demo: "projetos/loja/index.html",
      codigo: "https://github.com/greghiapm/greghiapm.github.io/tree/main/projetos/loja",
      imagem: "assets/loja.jpg",
    },
    {
      titulo: "Oficina Ladrilho · Galeria de antes e depois",
      modelo: "site com galeria de antes e depois",
      descricao:
        "Mostre o resultado do seu serviço: o visitante arrasta a imagem e compara o antes e o depois de cada obra. Oficina de restauro fictícia.",
      tecnologias: ["HTML", "CSS", "JavaScript", "SVG", "clip-path"],
      demo: "projetos/ladrilho/index.html",
      codigo: "https://github.com/greghiapm/greghiapm.github.io/tree/main/projetos/ladrilho",
      imagem: "assets/ladrilho.jpg",
    },
    {
      titulo: "Ateliê Cedro · Configurador de violão",
      modelo: "site com produto sob medida",
      descricao:
        "O cliente monta o produto do jeito dele e vê o desenho, o preço e o prazo mudarem na hora. Ateliê de violões fictício.",
      tecnologias: ["HTML", "CSS", "JavaScript", "SVG"],
      demo: "projetos/luthier/index.html",
      codigo: "https://github.com/greghiapm/greghiapm.github.io/tree/main/projetos/luthier",
      imagem: "assets/luthier.jpg",
    },
    {
      titulo: "Prensa · Personalizador de impressão",
      modelo: "site para produtos personalizados",
      descricao:
        "O cliente digita o texto, vê como a peça fica e já sai com o orçamento pela quantidade. Oficina de impressão fictícia.",
      tecnologias: ["HTML", "CSS", "JavaScript", "Container queries"],
      demo: "projetos/tipografia/index.html",
      codigo: "https://github.com/greghiapm/greghiapm.github.io/tree/main/projetos/tipografia",
      imagem: "assets/tipografia.jpg",
    },
    {
      titulo: "Guaraipo · Loja de mel nativo",
      modelo: "loja virtual de produtos artesanais",
      descricao:
        "Vitrine para poucos produtos com história: cada um tem o seu perfil, e o cliente monta a sacola na mesma página. Produtor de mel fictício.",
      tecnologias: ["HTML", "CSS", "JavaScript", "SVG", "<dialog>"],
      demo: "projetos/meliponario/index.html",
      codigo: "https://github.com/greghiapm/greghiapm.github.io/tree/main/projetos/meliponario",
      imagem: "assets/meliponario.jpg",
    },
    {
      titulo: "Lá 440 · Agendamento de afinador",
      modelo: "site com agendamento",
      descricao:
        "O cliente escolhe o dia e o horário livres e já vê o preço com o deslocamento até a casa dele. Afinador de pianos fictício.",
      tecnologias: ["HTML", "CSS", "JavaScript", "Web Audio API"],
      demo: "projetos/piano/index.html",
      codigo: "https://github.com/greghiapm/greghiapm.github.io/tree/main/projetos/piano",
      imagem: "assets/piano.jpg",
    },
    {
      titulo: "Micélio · Revista de cultivo",
      modelo: "blog ou revista online",
      descricao:
        "Organize seus artigos para o leitor achar o assunto, guardar para depois e voltar. Revista fictícia.",
      tecnologias: ["HTML", "CSS", "JavaScript", "localStorage", "Hash routing"],
      demo: "projetos/cogumelos/index.html",
      codigo: "https://github.com/greghiapm/greghiapm.github.io/tree/main/projetos/cogumelos",
      imagem: "assets/cogumelos.jpg",
    },
    {
      titulo: "Ponteio · Site de festival",
      modelo: "site de evento",
      descricao:
        "Programação por palco, agenda pessoal que avisa quando dois shows batem e venda de ingressos na mesma página. Festival fictício, com venda simulada.",
      tecnologias: ["HTML", "CSS Grid", "JavaScript", "localStorage", "SVG"],
      demo: "projetos/festival/index.html",
      codigo: "https://github.com/greghiapm/greghiapm.github.io/tree/main/projetos/festival",
      imagem: "assets/festival.jpg",
    },
    {
      titulo: "Ponteiro · Área do cliente",
      modelo: "área do cliente para assistência técnica",
      descricao:
        "O cliente acompanha o conserto pelo código e aprova o orçamento item a item, sem precisar ligar. Relojoaria fictícia.",
      tecnologias: ["HTML", "CSS", "JavaScript", "SVG"],
      demo: "projetos/relojoaria/index.html",
      codigo: "https://github.com/greghiapm/greghiapm.github.io/tree/main/projetos/relojoaria",
      imagem: "assets/relojoaria.jpg",
    },
    {
      titulo: "OWASP Top 10 em C#",
      descricao: "Guia de segurança web: para cada item do OWASP Top 10, o código vulnerável em C#, a correção e o risco.",
      tecnologias: ["C#", "ASP.NET", "Segurança", "OWASP"],
      demo: "",
      codigo: "https://github.com/greghiapm/OWASP2023",
      imagem: "",
    },
    {
      titulo: "Este portfólio",
      descricao: "Site pessoal responsivo, em português e inglês, com tema claro e escuro, feito sem frameworks.",
      tecnologias: ["HTML", "CSS", "JavaScript"],
      demo: "https://greghiapm.github.io",
      codigo: "https://github.com/greghiapm/greghiapm.github.io",
      imagem: "",
    },
  ],

  // Experiência profissional e formação, da mais recente para a mais antiga.
  experiencia: [
    {
      periodo: "Concluído em 2023",
      cargo: "Bacharelado em Engenharia de Software",
      empresa: "UTFPR",
      descricao:
        "TCC: aplicação web para a UTFPR em PHP/Laravel, explorando Realidade Virtual e Inteligência " +
        "Artificial. Liderança em diretórios estudantis durante a graduação.",
    },
    {
      periodo: "2019 — 2020",
      cargo: "Desenvolvedora Full Stack",
      empresa: "", // vazio = não mostra a empresa
      descricao:
        "Design e implementação de APIs para integrar front-end e back-end. Desenvolvimento de " +
        "interfaces responsivas com C#, HTML, CSS e JavaScript.",
    },
  ],

  // Seção "Sites prontos por mensalidade" (só na versão em português).
  // Valores com "TODO" aparecem como lacuna marcada até os preços serem definidos.
  // "proposta: true" marca os preços como proposta ainda sem aprovação; tire antes de publicar.
  // Modelo com demo "TODO" aparece como "em preparação", sem link.
  mensalidade: {
    titulo: "Sites prontos por mensalidade",
    intro:
      "Escolha um modelo pronto e eu adapto ao seu negócio. Você não paga o valor de um site feito do zero: paga uma adesão e uma mensalidade, que já inclui hospedagem e pequenas alterações.",
    proposta: true,
    adesao: "TODO",
    niveis: [
      { nome: "Básico", texto: "O modelo com o seu nome, logotipo, cores, fotos, textos e WhatsApp.", preco: "R$ 149" },
      { nome: "Com ajustes", texto: "Tudo do Básico, com seções trocadas ou acrescentadas e os serviços do seu jeito.", preco: "R$ 249" },
      { nome: "Customizado", texto: "Páginas novas e funções sob medida, como agenda com regras próprias ou área do cliente.", preco: "R$ 499" },
    ],
    inclui: [
      "Hospedagem e cadeado de segurança no navegador",
      "Cópias de segurança do site",
      "Pequenas trocas de texto, foto e preço durante o mês",
      "Atendimento pelo WhatsApp",
      "Domínio próprio (.com.br) incluído",
    ],
    passos: [
      "Você escolhe o modelo e o nível.",
      "Você me manda logotipo, fotos e textos.",
      "Você vê o site num link de teste e pede os ajustes.",
      "Com a sua aprovação, o site vai ao ar e a mensalidade começa.",
    ],
    modelos: [
      {
        nome: "Clínica e consultório",
        texto: "O paciente marca o horário sozinho, e a equipe vê a agenda em um painel com acesso por profissional.",
        demo: "https://greghiapm.github.io/clinica-psicologia/",
        pagina: "psicologos/",
        imagem: "assets/clinica-psicologia.jpg",
        mensagem: "Olá, Ana Paula! Vi o site pronto de clínica por mensalidade e quero saber mais.",
      },
      {
        nome: "Escritório de arquitetura",
        texto: "Os projetos aparecem com o pedido do cliente e o que foi feito, e o visitante monta o pedido de orçamento para o WhatsApp.",
        demo: "projetos/arquitetura/index.html",
        imagem: "assets/arquitetura.svg",
        mensagem: "Olá, Ana Paula! Vi o site pronto de arquitetura por mensalidade e quero saber mais.",
      },
    ],
    mensagem: "Olá, Ana Paula! Quero saber dos sites prontos por mensalidade.",
  },

  contato: {
    email: "greghiapm@gmail.com",
    telefone: "(14) 99804-3007", // vira botão de WhatsApp e link para ligar; vazio = não aparece
    github: "https://github.com/greghiapm",
    linkedin: "", // TODO: https://www.linkedin.com/in/SEU-PERFIL
  },
};
