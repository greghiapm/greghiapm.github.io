// =====================================================================
//  EDITE AQUI — todo o conteúdo da página inicial vem deste arquivo.
//  Depois de editar, rode "node gerar.mjs".
// =====================================================================

const DADOS = {
  idioma: "pt-BR",
  // Textos fixos usados pelo gerar.mjs.
  rotulos: { testar: "Testar modelo", pedir: "Peça um orçamento", similar: "Quero este modelo", ideal: "Ideal para", modeloNome: "Modelo", verTodos: "Ver todos os {total} modelos", telaCheia: "Abrir em tela cheia ↗", escolher: "Escolher meu modelo", falar: "Falar no WhatsApp", pedirZap: "Pedir orçamento no WhatsApp" },
  nome: "Ana Paula Mourão Greghi", // rodapé e dados para o Google
  cargo: "Desenvolvedora web", // só nos dados para o Google
  chamada: "Transforme visitas em pedidos no seu WhatsApp",
  // {total} é trocado pela quantidade de modelos à venda.
  resumo:
    "Escolha entre {total} modelos que você pode testar agora, e eu adapto um deles ao seu negócio. Se preferir, crio o seu site do zero.",
  selo: "Projeto único ou mensal, sempre com proposta por escrito", // linha curta abaixo dos botões da abertura

  // Mensagens que já vão escritas no WhatsApp. {modelo} e {nome} são trocados pelo "modelo" e pelo nome de cada projeto.
  mensagens: {
    geral: "Olá, Ana Paula! Vi o seu site e quero conversar sobre um projeto.",
    modelo: "Olá, Ana Paula! Quero este modelo para o meu negócio: {nome} ({modelo}). Pode me passar um orçamento?",
    orcamento: "Olá, Ana Paula! Vi o seu site e quero um orçamento.",
    diagnostico: "Olá, Ana Paula! Quero o diagnóstico gratuito do meu site. O endereço é: ",
  },

  // O que aparece no Google, nas respostas de IA e ao compartilhar o link.
  busca: {
    endereco: "https://greghi.dev/",
    titulo: "Criação de sites e lojas virtuais: teste os modelos | greghi.dev",
    descricao:
      "Criação de sites, lojas virtuais, sites Wix e sistemas web para pequenos negócios. Teste os modelos funcionando e peça o seu pelo WhatsApp. Atendimento remoto.",
    cidade: "Piraju",
    estado: "SP",
  },

  // Tipos de site da loja: os botões que filtram os modelos. "modelos" usa o nome do projeto (antes do " · ");
  // todo projeto com "modelo" precisa estar em um tipo, e em um só.
  ofertas: {
    titulo: "O que o seu site precisa resolver?",
    intro: "Toque no que você precisa e veja só os modelos certos. Os negócios são fictícios, criados para você testar.",
    para: "Para",
    contagem: "Mostrando {n} de {total} modelos",
    limpar: "Limpar filtro",

    itens: [
      {
        titulo: "Vender pela internet",
        icone: "sacola",
        tipo: "Loja virtual e catálogo",
        texto: "Seus produtos com foto, preço, carrinho e pagamento, em uma loja que você atualiza sem depender de programador.",
        para: "moda, cosméticos, alimentos, artesanato, produtos por assinatura",
        modelos: ["Grão Norte", "Novelo", "Restinga", "Guaraipo", "Caixa Certa", "Folha Alta", "Ateliê Cedro", "Prensa"],
      },
      {
        titulo: "Receber pedidos prontos no WhatsApp",
        icone: "conversa",
        tipo: "Cardápio digital e delivery",
        texto: "O cliente escolhe os itens, vê a taxa de entrega e envia o pedido completo. Você não precisa anotar nada.",
        para: "restaurante, pizzaria, lanchonete, confeitaria, marmitaria",
        modelos: ["Brasa & Massa"],
      },
      {
        titulo: "Marcar horários e reservas",
        icone: "calendario",
        tipo: "Agendamento online",
        texto: "O cliente vê os horários ou as datas livres, sabe o preço e faz o pedido a qualquer hora, sem esperar a sua resposta.",
        para: "clínica, consultório, salão, barbearia, estúdio, aulas particulares, pousada",
        modelos: ["Acolher", "Tez", "Prumo", "Pousada Remanso", "Lá 440"],
      },
      {
        titulo: "Apresentar o seu trabalho",
        icone: "vitrine",
        tipo: "Site para empresas e profissionais",
        texto: "Quem procura você entende o que faz, vê exemplos do seu serviço e chama no WhatsApp com um toque.",
        para: "advocacia, contabilidade, arquitetura, construção, imobiliária, prestadores de serviço",
        modelos: ["Morada Serra", "Queiroga & Amarante", "Vão Livre", "Jatobá Bar e Quintal", "Oficina Ladrilho", "Tribuna", "Micélio"],
      },
      {
        titulo: "Divulgar um curso, um evento ou uma oferta",
        icone: "megafone",
        tipo: "Página de venda",
        texto: "Uma página só, com o que a pessoa precisa saber para se inscrever, comprar o ingresso ou pedir um orçamento.",
        para: "cursos, professores, festivais, lançamentos, energia solar",
        modelos: ["Trilha Aquarela", "Telhado Claro", "Ponteio"],
      },
      {
        titulo: "Tirar o atendimento do papel",
        icone: "prancheta",
        tipo: "Sistema web sob medida",
        texto: "O cliente acompanha o serviço e aprova o orçamento pelo site, sem precisar ligar para saber se já ficou pronto.",
        para: "assistência técnica, oficina, ateliê, escola, suporte de TI, serviços com várias etapas",
        modelos: ["Ponteiro", "Chamados"],
      },
    ],
    outro: "Não achou o seu tipo de negócio? O seu site pode ser criado do zero. Me conte como você atende hoje.",
    botao: "Contar pelo WhatsApp",
    diagnostico: "Já tem um site? Mande o endereço e receba um diagnóstico gratuito, com o que eu melhoraria nele.",
    botaoDiagnostico: "Pedir diagnóstico gratuito",
  },

  comoFunciona: {
    titulo: "Da escolha ao site no ar",
    passos: [
      ["Escolha", "Você testa os modelos e me diz pelo WhatsApp de qual gostou."],
      ["Proposta", "Eu mando por escrito o que está incluído, o prazo e o valor."],
      ["Ajustes", "Você acompanha o site em um link de teste e pede as mudanças."],
      ["No ar", "O site é publicado depois da sua aprovação."],
    ],
    tituloInclui: "O que você recebe",
    inclui: ["Site que funciona no celular", "Contato direto pelo WhatsApp", "Visual com a sua marca"],
  },

  // Planos sem valor. O que varia de um site para outro (hospedagem, manutenção, prazo, cancelamento) fica na proposta.
  planos: {
    titulo: "Planos",
    intro: "Escolha pelo tamanho do site. Você pode pagar por mês ou contratar como projeto único.",
    botao: "Pedir orçamento",
    mensagem: "Olá, Ana Paula! Tenho interesse no plano {plano} e quero um orçamento.",
    itens: [
      { nome: "Essencial", para: "Para se apresentar e receber contatos.", inclui: ["Uma página com o que o cliente precisa saber", "Botão de WhatsApp", "Visual com a sua marca"] },
      { nome: "Profissional", para: "Para mostrar tudo o que você oferece.", inclui: ["Várias páginas ou catálogo", "Pedido ou formulário que chega no WhatsApp", "Textos preparados para a busca do Google"] },
      { nome: "Sob medida", para: "Para vender ou atender pelo próprio site.", inclui: ["Loja virtual, agenda ou área do cliente", "Regras do seu atendimento", "Criado do zero, se nenhum modelo servir"] },
    ],
    nota: "Hospedagem, manutenção, prazo e cancelamento dependem do site. Tudo fica escrito na proposta, antes de você contratar.",
  },

  duvidas: {
    titulo: "Dúvidas comuns",
    itens: [
      ["Quanto custa?", "Depende do que o site precisa fazer. Uma página de apresentação dá menos trabalho do que uma loja com pagamento ou uma agenda com painel. Você me conta o que precisa e recebe a proposta por escrito, com o que está incluído, o prazo e o valor."],
      ["O meu site fica igual ao modelo?", "Não. O modelo é o ponto de partida, e o site também pode ser criado do zero. No seu site entram a sua marca, as suas fotos, os seus produtos e as regras do seu atendimento."],
      ["Hospedagem e manutenção estão incluídas?", "Depende do site. A proposta diz o que está incluído, o que é cobrado à parte e como funcionam os ajustes depois da publicação."],
      ["Em quanto tempo o site fica pronto?", "Depende do tamanho do site e do material que você já tem. O prazo vai escrito na proposta."],
      ["Posso cancelar o plano mensal?", "As condições de cancelamento dependem do site e ficam na proposta, para você ler antes de contratar."],
      ["E se eu não gostar de nenhum modelo?", "Eu crio o seu site do zero. Você me conta como atende hoje, mostra sites de que gosta e aprova o resultado em um link de teste antes de ele ir ao ar."],
      ["Preciso ter textos e fotos prontos?", "Não. Começamos com o que você tiver, e eu digo o que falta para o site ficar completo."],
      ["O site funciona no celular?", "Sim. Você pode abrir os modelos no celular agora, e o seu site é feito para funcionar nele também."],
      ["Wix ou site feito em código?", "O Wix ajuda quem quer mudar textos e fotos em um painel visual. O site em código dá mais liberdade para funções próprias. Eu trabalho com os dois e digo qual combina com o seu caso."],
    ],
  },

  rodape: { negocios: "Sites por negócio", servicos: "Serviços", contato: "Contato" },

  pedido: {
    titulo: "Seu próximo site começa com uma boa escolha",
    texto: "Diga qual modelo você testou e o que mudaria nele. O atendimento é com Ana Paula Greghi, de forma remota.",
  },

  // "modelo" é o nome à venda no card e no pedido pelo WhatsApp; projeto sem "modelo" não aparece na loja.
  // "vitrine" põe o modelo nas abas da abertura. Os 9 primeiros aparecem antes de "Ver todos".
  projetos: [
    {
      titulo: "Grão Norte · E-commerce completo com clube de assinatura",
      modelo: "loja virtual com assinatura",
      ideal: "cafeterias, clubes de assinatura e produtos de reposição",
      descricao:
        "Venda pela internet e receba todo mês de quem assina. Loja de cafés fictícia.",
      tecnologias: ["HTML", "CSS", "JavaScript", "Web Crypto", "localStorage", "SVG", "Hash routing"],
      demo: "projetos/cafe/index.html",
      vitrine: "Loja virtual",
      codigo: "https://github.com/greghiapm/greghiapm.github.io/tree/main/projetos/cafe",
      imagem: "assets/modelos/cafe.webp",
    },
    {
      titulo: "Morada Serra · Site de imobiliária",
      modelo: "site de imobiliária",
      ideal: "imobiliárias e corretores",
      descricao:
        "O cliente acha o imóvel pelo mapa e pelos filtros, simula o financiamento e marca a visita. Imobiliária fictícia.",
      tecnologias: ["HTML", "CSS", "JavaScript", "Web Crypto", "localStorage", "SVG"],
      demo: "projetos/morada-serra/index.html",
      vitrine: "Imobiliária",
      codigo: "https://github.com/greghiapm/greghiapm.github.io/tree/main/projetos/morada-serra",
      imagem: "assets/modelos/morada-serra.webp",
    },
    {
      titulo: "Brasa & Massa · Cardápio digital e delivery",
      modelo: "cardápio digital com delivery",
      ideal: "pizzarias, lanchonetes e marmitarias",
      descricao:
        "Receba o pedido pronto no WhatsApp, com taxa de entrega e troco calculados, sem anotar item por item. Pizzaria fictícia.",
      tecnologias: ["HTML", "CSS", "JavaScript", "localStorage", "Storage events", "SVG"],
      demo: "projetos/delivery/index.html",
      vitrine: "Pizzaria",
      codigo: "https://github.com/greghiapm/greghiapm.github.io/tree/main/projetos/delivery",
      imagem: "assets/modelos/delivery.webp",
    },
    {
      titulo: "Acolher · Clínica com agendamento online",
      modelo: "site de clínica com agendamento",
      ideal: "clínicas de psicologia, fisioterapia e estética",
      descricao:
        "O paciente marca o horário sozinho e dois não caem na mesma vaga. No topo do modelo você troca a área: psicologia, fisioterapia ou estética. Clínica fictícia.",
      tecnologias: ["C#", ".NET 10", "Blazor WebAssembly", "ASP.NET Core", "EF Core", "xUnit", "Docker"],
      demo: "https://greghiapm.github.io/clinica-psicologia/",
      codigo: "https://github.com/greghiapm/clinica-psicologia",
      links: [
        { texto: "Documentação da API ↗", url: "https://acolher-api-t0ta.onrender.com/docs" },
        { texto: "Código da API ↗", url: "https://github.com/greghiapm/clinica-api" },
      ],
      aviso: "Hospedagem gratuita: a agenda pode levar cerca de 1 minuto para responder na primeira visita.",
      imagem: "assets/modelos/acolher.webp",
    },
    {
      titulo: "Tez · Clínica de estética",
      modelo: "site de clínica de estética",
      ideal: "clínicas de estética, salões e estúdios de beleza",
      descricao:
        "A cliente junta os tratamentos, vê o tempo e o valor da visita e marca um horário em que tudo cabe. O lembrete do WhatsApp já sai com o preparo. Clínica fictícia.",
      tecnologias: ["HTML", "CSS", "JavaScript", "Google Agenda", "WhatsApp"],
      demo: "projetos/estetica/index.html",
      codigo: "https://github.com/greghiapm/greghiapm.github.io/tree/main/projetos/estetica",
      imagem: "assets/modelos/estetica.webp",
    },
    {
      titulo: "Prumo · Clínica de fisioterapia",
      modelo: "site de clínica de fisioterapia",
      ideal: "fisioterapeutas, estúdios de pilates e atendimentos em série",
      descricao:
        "O paciente diz onde dói e marca a avaliação ou a série inteira de sessões. O site pula feriados e avisa quando um horário está ocupado. Clínica fictícia.",
      tecnologias: ["HTML", "CSS", "JavaScript", "Google Agenda", "WhatsApp"],
      demo: "projetos/fisioterapia/index.html",
      codigo: "https://github.com/greghiapm/greghiapm.github.io/tree/main/projetos/fisioterapia",
      imagem: "assets/modelos/fisioterapia.webp",
    },
    {
      titulo: "Trilha Aquarela · Landing page de curso e área de membros",
      modelo: "página de curso com área de alunos",
      ideal: "professores e cursos online",
      descricao:
        "Uma página para vender o seu curso e uma área para o aluno assistir, acompanhar o progresso e emitir o certificado. Curso e pagamento de demonstração.",
      tecnologias: ["HTML", "CSS", "JavaScript", "Web Crypto", "localStorage", "SVG", "PDF"],
      demo: "projetos/curso/index.html",
      vitrine: "Curso online",
      codigo: "https://github.com/greghiapm/greghiapm.github.io/tree/main/projetos/curso",
      imagem: "assets/modelos/curso.webp",
    },
    {
      titulo: "Telhado Claro · Landing page de energia solar",
      modelo: "página de captação de clientes",
      ideal: "energia solar e serviços com orçamento sob consulta",
      descricao:
        "O visitante faz a conta com os próprios números e já deixa o contato. Empresa de energia solar fictícia.",
      tecnologias: ["HTML", "CSS", "JavaScript", "SVG"],
      demo: "projetos/energia-solar/index.html",
      codigo: "https://github.com/greghiapm/greghiapm.github.io/tree/main/projetos/energia-solar",
      imagem: "assets/modelos/energia-solar.webp",
    },
    {
      titulo: "Vão Livre · Site de escritório de arquitetura",
      modelo: "site de escritório de arquitetura",
      ideal: "arquitetos, designers e construtoras",
      descricao:
        "Os projetos aparecem com o pedido do cliente e o que foi feito, e quem visita monta o pedido de orçamento para o WhatsApp. Escritório fictício.",
      tecnologias: ["HTML", "CSS", "JavaScript", "SVG", "Content Security Policy"],
      demo: "projetos/arquitetura/index.html",
      codigo: "https://github.com/greghiapm/greghiapm.github.io/tree/main/projetos/arquitetura",
      imagem: "assets/modelos/arquitetura.webp",
    },
    {
      titulo: "Queiroga & Amarante · Site de escritório de advocacia",
      modelo: "site de escritório de advocacia",
      ideal: "advogados e contadores",
      descricao:
        "O cliente chega à primeira conversa sabendo quais documentos levar e já com dia e horário escolhidos. Escritório fictício.",
      tecnologias: ["HTML", "CSS", "JavaScript", "Content Security Policy"],
      demo: "projetos/advocacia/index.html",
      vitrine: "Advocacia",
      codigo: "https://github.com/greghiapm/greghiapm.github.io/tree/main/projetos/advocacia",
      imagem: "assets/modelos/advocacia.webp",
    },
    {
      titulo: "Pousada Remanso · Diárias e pedido de reserva",
      modelo: "site de pousada com pedido de reserva",
      ideal: "pousadas, chalés e casas de temporada",
      descricao:
        "O hóspede vê as datas livres, sabe quanto vai pagar e manda o pedido de reserva pronto no WhatsApp. Pousada fictícia.",
      tecnologias: ["HTML", "CSS", "JavaScript", "SVG", "Content Security Policy"],
      demo: "projetos/pousada/index.html",
      vitrine: "Pousada",
      codigo: "https://github.com/greghiapm/greghiapm.github.io/tree/main/projetos/pousada",
      imagem: "assets/modelos/pousada.webp",
    },
    {
      titulo: "Jatobá Bar e Quintal · Agenda da semana",
      modelo: "agenda da semana para bar",
      ideal: "bares, casas de show e centros culturais",
      descricao:
        "Quem abre o site vê o que tem hoje. Você muda a programação pelo celular. Bar fictício.",
      tecnologias: ["HTML", "CSS", "JavaScript", "localStorage", "Content Security Policy"],
      demo: "projetos/agenda/index.html",
      codigo: "https://github.com/greghiapm/greghiapm.github.io/tree/main/projetos/agenda",
      imagem: "assets/modelos/agenda.webp",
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
      ideal: "lojas de roupas e acessórios",
      descricao:
        "Loja de roupas em WordPress, que você atualiza sem depender de programador: filtros por cor e tamanho, entrega pelo CEP e desconto no Pix. Loja fictícia, com pagamentos simulados.",
      tecnologias: ["WordPress", "WooCommerce", "PHP", "JavaScript", "CSS"],
      demo: "https://playground.wordpress.net/?mode=seamless&blueprint-url=https://raw.githubusercontent.com/greghiapm/loja-restinga/main/blueprint.json",
      codigo: "https://github.com/greghiapm/loja-restinga",
      aviso: "A loja é montada no seu navegador: a primeira abertura leva cerca de 1 minuto.",
      imagem: "assets/modelos/restinga.webp",
    },
    {
      titulo: "Tribuna · Busca de palestrantes em Wix",
      modelo: "site de agência com busca",
      ideal: "agências de talentos, palestrantes e eventos",
      descricao:
        "O cliente descreve o evento e recebe os nomes que mais combinam, com lista para compartilhar. O conteúdo é editado no Wix. Agência de palestrantes fictícia.",
      tecnologias: ["Wix Headless", "Wix CMS", "JavaScript", "HTML", "CSS"],
      demo: "https://headless-kthfjzqcqji-greghiapm-1409.wix-site-host.com",
      codigo: "https://github.com/greghiapm/greghiapm.github.io/tree/main/projetos/tribuna",
      imagem: "assets/modelos/tribuna.webp",
    },
    {
      titulo: "Caixa Certa · Catálogo B2B com planilha",
      modelo: "catálogo de produtos",
      ideal: "indústrias, atacados e distribuidoras",
      descricao:
        "O cliente informa a medida, encontra o produto certo e monta o orçamento sozinho. Empresa de embalagens fictícia.",
      tecnologias: ["HTML", "CSS", "JavaScript", "SVG", "CSV"],
      demo: "projetos/embalagens/index.html",
      codigo: "https://github.com/greghiapm/greghiapm.github.io/tree/main/projetos/embalagens",
      imagem: "assets/modelos/embalagens.webp",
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
      ideal: "lojas em que o cliente chega em dúvida",
      descricao:
        "Um teste de quatro perguntas indica o produto certo para quem não sabe o que escolher. Loja de plantas fictícia.",
      tecnologias: ["HTML", "CSS", "JavaScript", "SVG"],
      demo: "projetos/plantas/index.html",
      codigo: "https://github.com/greghiapm/greghiapm.github.io/tree/main/projetos/plantas",
      imagem: "assets/modelos/plantas.webp",
    },
    {
      titulo: "Novelo · E-commerce de fios",
      modelo: "loja virtual",
      ideal: "lojas de artesanato, tecidos e materiais",
      descricao:
        "Loja completa, da busca à confirmação do pedido, com uma calculadora que diz quanto comprar para cada projeto. Loja de fios fictícia.",
      tecnologias: ["HTML", "CSS", "JavaScript", "localStorage", "<dialog>", "SVG"],
      demo: "projetos/loja/index.html",
      codigo: "https://github.com/greghiapm/greghiapm.github.io/tree/main/projetos/loja",
      imagem: "assets/modelos/loja.webp",
    },
    {
      titulo: "Oficina Ladrilho · Galeria de antes e depois",
      modelo: "site com galeria de antes e depois",
      ideal: "reformas, restauro, estética automotiva e paisagismo",
      descricao:
        "Mostre o resultado do seu serviço: o visitante arrasta a imagem e compara o antes e o depois de cada obra. Oficina de restauro fictícia.",
      tecnologias: ["HTML", "CSS", "JavaScript", "SVG", "clip-path"],
      demo: "projetos/ladrilho/index.html",
      codigo: "https://github.com/greghiapm/greghiapm.github.io/tree/main/projetos/ladrilho",
      imagem: "assets/modelos/ladrilho.webp",
    },
    {
      titulo: "Ateliê Cedro · Configurador de violão",
      modelo: "site com produto sob medida",
      ideal: "marcenarias, ateliês e produtos feitos sob encomenda",
      descricao:
        "O cliente monta o produto do jeito dele e vê o desenho, o preço e o prazo mudarem na hora. Ateliê de violões fictício.",
      tecnologias: ["HTML", "CSS", "JavaScript", "SVG"],
      demo: "projetos/luthier/index.html",
      codigo: "https://github.com/greghiapm/greghiapm.github.io/tree/main/projetos/luthier",
      imagem: "assets/modelos/luthier.webp",
    },
    {
      titulo: "Prensa · Personalizador de impressão",
      modelo: "site para produtos personalizados",
      ideal: "gráficas, papelarias e brindes personalizados",
      descricao:
        "O cliente digita o texto, vê como a peça fica e já sai com o orçamento pela quantidade. Oficina de impressão fictícia.",
      tecnologias: ["HTML", "CSS", "JavaScript", "Container queries"],
      demo: "projetos/tipografia/index.html",
      codigo: "https://github.com/greghiapm/greghiapm.github.io/tree/main/projetos/tipografia",
      imagem: "assets/modelos/tipografia.webp",
    },
    {
      titulo: "Guaraipo · Loja de mel nativo",
      modelo: "loja virtual de produtos artesanais",
      ideal: "produtores rurais, artesãos e pequenas marcas",
      descricao:
        "Vitrine para poucos produtos com história: cada um tem o seu perfil, e o cliente monta a sacola na mesma página. Produtor de mel fictício.",
      tecnologias: ["HTML", "CSS", "JavaScript", "SVG", "<dialog>"],
      demo: "projetos/meliponario/index.html",
      codigo: "https://github.com/greghiapm/greghiapm.github.io/tree/main/projetos/meliponario",
      imagem: "assets/modelos/meliponario.webp",
    },
    {
      titulo: "Lá 440 · Agendamento de afinador",
      modelo: "site com agendamento",
      ideal: "técnicos e profissionais que atendem em domicílio",
      descricao:
        "O cliente escolhe o dia e o horário livres e já vê o preço com o deslocamento até a casa dele. Afinador de pianos fictício.",
      tecnologias: ["HTML", "CSS", "JavaScript", "Web Audio API"],
      demo: "projetos/piano/index.html",
      codigo: "https://github.com/greghiapm/greghiapm.github.io/tree/main/projetos/piano",
      imagem: "assets/modelos/piano.webp",
    },
    {
      titulo: "Micélio · Revista de cultivo",
      modelo: "blog ou revista online",
      ideal: "blogs, revistas e marcas que publicam conteúdo",
      descricao:
        "Organize seus artigos para o leitor achar o assunto, guardar para depois e voltar. Revista fictícia.",
      tecnologias: ["HTML", "CSS", "JavaScript", "localStorage", "Hash routing"],
      demo: "projetos/cogumelos/index.html",
      codigo: "https://github.com/greghiapm/greghiapm.github.io/tree/main/projetos/cogumelos",
      imagem: "assets/modelos/cogumelos.webp",
    },
    {
      titulo: "Ponteio · Site de festival",
      modelo: "site de evento",
      ideal: "festivais, shows e eventos com programação",
      descricao:
        "Programação por palco, agenda pessoal que avisa quando dois shows batem e venda de ingressos na mesma página. Festival fictício, com venda simulada.",
      tecnologias: ["HTML", "CSS Grid", "JavaScript", "localStorage", "SVG"],
      demo: "projetos/festival/index.html",
      codigo: "https://github.com/greghiapm/greghiapm.github.io/tree/main/projetos/festival",
      imagem: "assets/modelos/festival.webp",
    },
    {
      titulo: "Chamados · Suporte de TI para hotel",
      modelo: "sistema de chamados de TI",
      ideal: "hotéis e empresas com equipe de suporte",
      descricao:
        "O funcionário abre o chamado, o técnico atende pela fila e o administrador acompanha o resumo. Entre com um clique em qualquer perfil. Hotel fictício.",
      // abre só em nova aba: o servidor recusa ser exibido em iframe, então não usar "vitrine" aqui
      demo: "https://chamados-vitrine.onrender.com",
      aviso: "Hospedagem gratuita: a primeira abertura pode levar cerca de 1 minuto. Os dados de teste voltam ao início a cada hora.",
      imagem: "assets/modelos/chamados.webp",
    },
    {
      titulo: "Ponteiro · Área do cliente",
      modelo: "área do cliente para assistência técnica",
      ideal: "assistências técnicas, oficinas e consertos",
      descricao:
        "O cliente acompanha o conserto pelo código e aprova o orçamento item a item, sem precisar ligar. Relojoaria fictícia.",
      tecnologias: ["HTML", "CSS", "JavaScript", "SVG"],
      demo: "projetos/relojoaria/index.html",
      codigo: "https://github.com/greghiapm/greghiapm.github.io/tree/main/projetos/relojoaria",
      imagem: "assets/modelos/relojoaria.webp",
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
      demo: "https://greghi.dev",
      codigo: "https://github.com/greghiapm/greghiapm.github.io",
      imagem: "",
    },
  ],

  contato: {
    email: "greghiapm@gmail.com",
    telefone: "(14) 99804-3007", // vira botão de WhatsApp e link para ligar; vazio = não aparece
    github: "https://github.com/greghiapm", // só nos dados para o Google
  },
};
