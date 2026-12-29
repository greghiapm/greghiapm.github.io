// =====================================================================
//  English version of the portfolio content (page: en/index.html).
//  Same structure as ../dados.js. Local paths start with "../" because
//  this page lives in the en/ folder.
// =====================================================================

const DADOS = {
  idioma: "en",
  rotulos: { testar: "Try the model", pedir: "Get a quote", similar: "I want this model", ideal: "Great for", modeloNome: "Model", verTodos: "See all {total} models", telaCheia: "Open full screen ↗", escolher: "Choose my model", falar: "Chat on WhatsApp", pedirZap: "Get a quote on WhatsApp" },
  nome: "Ana Paula Mourão Greghi",
  cargo: "Web developer",
  chamada: "Turn website visits into customer requests",
  resumo:
    "Choose from {total} models you can try right now, and I adapt one to your business. If you prefer, I build your site from scratch. Most demos are in Portuguese.",
  selo: "One-off or monthly, always with a written proposal",

  mensagens: {
    geral: "Hi, Ana Paula! I saw your website and would like to talk about a project.",
    modelo: "Hi, Ana Paula! I want this model for my business: {nome} ({modelo}). Could you send me a quote?",
    orcamento: "Hi, Ana Paula! I saw your website and would like a quote.",
    diagnostico: "Hi, Ana Paula! I would like the free review of my website. The address is: ",
  },

  busca: {
    endereco: "https://greghi.dev/en/",
    titulo: "Websites and online stores: try the models | greghi.dev",
    descricao:
      "Websites, online stores, digital menus, booking and web systems for small businesses. Try the live models and ask for yours on WhatsApp. Remote work.",
    cidade: "Piraju",
    estado: "SP",
  },

  // Site types: the buttons that filter the models. "modelos" uses the project name (before " · ").
  ofertas: {
    titulo: "What does your website need to do?",
    intro: "Tap what you need to see only the right models. The businesses are fictional, made for you to try.",
    para: "For",
    contagem: "Showing {n} of {total} models",
    limpar: "Clear filter",

    itens: [
      {
        titulo: "Sell online",
        icone: "sacola",
        tipo: "Online store and catalog",
        texto: "Your products with photos, prices, cart and payment, in a store you can update without a developer.",
        para: "fashion, cosmetics, food, crafts, subscription products",
        modelos: ["Grão Norte", "Novelo", "Restinga", "Guaraipo", "Caixa Certa", "Folha Alta", "Ateliê Cedro", "Prensa"],
      },
      {
        titulo: "Get complete orders on WhatsApp",
        icone: "conversa",
        tipo: "Digital menu and delivery",
        texto: "Customers pick their items, see the delivery fee and send the full order. You don't have to write anything down.",
        para: "restaurants, pizzerias, snack bars, bakeries, meal prep",
        modelos: ["Brasa & Massa"],
      },
      {
        titulo: "Take bookings and reservations",
        icone: "calendario",
        tipo: "Online booking",
        texto: "Customers see the open times or dates, know the price and send their request at any hour, without waiting for your reply.",
        para: "clinics, hair salons, barbershops, studios, private lessons, inns",
        modelos: ["Acolher", "Tez", "Prumo", "Pousada Remanso", "Lá 440"],
      },
      {
        titulo: "Show your work",
        icone: "vitrine",
        tipo: "Business and professional websites",
        texto: "People looking for you understand what you do, see examples of your work and message you on WhatsApp with one tap.",
        para: "law, accounting, architecture, construction, real estate, service providers",
        modelos: ["Morada Serra", "Queiroga & Amarante", "Vão Livre", "Jatobá Bar e Quintal", "Oficina Ladrilho", "Tribuna", "Micélio"],
      },
      {
        titulo: "Promote a course, an event or an offer",
        icone: "megafone",
        tipo: "Landing page",
        texto: "A single page with what people need to know to sign up, buy a ticket or ask for a quote.",
        para: "courses, teachers, festivals, launches, solar energy",
        modelos: ["Trilha Aquarela", "Telhado Claro", "Ponteio"],
      },
      {
        titulo: "Get customer service off paper",
        icone: "prancheta",
        tipo: "Custom web system",
        texto: "Customers follow the job and approve the quote on the website, without calling to ask if it is ready.",
        para: "repair shops, workshops, studios, schools, IT support, multi-step services",
        modelos: ["Ponteiro", "Chamados"],
      },
    ],
    outro: "Can't find your type of business? Your site can be built from scratch. Tell me how your business works today.",
    botao: "Tell me on WhatsApp",
    diagnostico: "Already have a website? Send me the address and get a free review of what I would improve.",
    botaoDiagnostico: "Get a free review",
  },

  comoFunciona: {
    titulo: "From choosing to going live",
    passos: [
      ["Choose", "You try the models and tell me on WhatsApp which one you liked."],
      ["Proposal", "I send you in writing what is included, the timeline and the price."],
      ["Changes", "You follow the site on a test link and ask for changes."],
      ["Live", "The site is published after you approve it."],
    ],
    tituloInclui: "What you get",
    inclui: ["A site that works on phones", "Direct contact via WhatsApp", "A look that fits your brand"],
  },

  planos: {
    titulo: "Plans",
    intro: "Choose by the size of the site. You can pay monthly or hire it as a one-off project.",
    botao: "Get a quote",
    mensagem: "Hi, Ana Paula! I am interested in the {plano} plan and would like a quote.",
    itens: [
      { nome: "Essential", para: "To introduce your business and get contacts.", inclui: ["One page with what customers need to know", "WhatsApp button", "A look that fits your brand"] },
      { nome: "Professional", para: "To show everything you offer.", inclui: ["Several pages or a catalog", "Requests or forms that reach you on WhatsApp", "Text prepared for Google search"] },
      { nome: "Custom", para: "To sell or serve customers on the site itself.", inclui: ["Online store, booking or customer area", "The rules of your business", "Built from scratch if no model fits"] },
    ],
    nota: "Hosting, maintenance, timeline and cancellation depend on the site. Everything is written in the proposal before you commit.",
  },

  duvidas: {
    titulo: "Common questions",
    itens: [
      ["How much does it cost?", "It depends on what the site needs to do. A presentation page takes less work than a store with payments or a booking system with a dashboard. You tell me what you need and get a written proposal with what is included, the timeline and the price."],
      ["Will my site look exactly like the model?", "No. The model is the starting point, and your site can also be built from scratch. Your site gets your brand, your photos, your products and the way you serve your customers."],
      ["Are hosting and maintenance included?", "It depends on the site. The proposal says what is included, what is charged separately and how changes work after launch."],
      ["How long does it take?", "It depends on the size of the site and the material you already have. The timeline is written in the proposal."],
      ["Can I cancel the monthly plan?", "Cancellation terms depend on the site and are written in the proposal, for you to read before you commit."],
      ["What if I don't like any of the models?", "I build your site from scratch. You tell me how your business works, show me sites you like and approve the result on a test link before it goes live."],
      ["Do I need to have text and photos ready?", "No. We start with what you have, and I tell you what is missing to complete the site."],
      ["Does the site work on phones?", "Yes. You can open the models on your phone right now, and your site is built to work there too."],
      ["Wix or a hand-coded site?", "Wix suits people who want to change text and photos in a visual editor. A hand-coded site gives more freedom for custom features. I work with both and will tell you which one fits your case."],
    ],
  },

  rodape: { contato: "Contact" },

  pedido: {
    titulo: "Your next website starts with a good choice",
    texto: "Tell me which model you tried and what you would change. You will talk to Ana Paula Greghi, remotely.",
  },

  // The project demos themselves are in Portuguese.
  projetos: [
    {
      titulo: "Grão Norte · Full e-commerce with a subscription club",
      modelo: "online store with subscriptions",
      ideal: "coffee shops, subscription clubs and products people reorder",
      descricao:
        "Sell online and earn monthly from subscribers. Fictional coffee shop.",
      tecnologias: ["HTML", "CSS", "JavaScript", "Web Crypto", "localStorage", "SVG", "Hash routing"],
      demo: "../projetos/cafe/index.html",
      vitrine: "Online store",
      codigo: "https://github.com/greghiapm/greghiapm.github.io/tree/main/projetos/cafe",
      imagem: "../assets/modelos/cafe.webp",
    },
    {
      titulo: "Morada Serra · Real estate website",
      modelo: "real estate website",
      ideal: "real estate agencies and agents",
      descricao:
        "Clients find a property by map and filters, simulate the mortgage and book a visit. Fictional agency.",
      tecnologias: ["HTML", "CSS", "JavaScript", "Web Crypto", "localStorage", "SVG"],
      demo: "../projetos/morada-serra/index.html",
      vitrine: "Real estate",
      codigo: "https://github.com/greghiapm/greghiapm.github.io/tree/main/projetos/morada-serra",
      imagem: "../assets/modelos/morada-serra.webp",
    },
    {
      titulo: "Brasa & Massa · Digital menu and delivery",
      modelo: "digital menu with delivery",
      ideal: "pizzerias, snack bars and meal delivery",
      descricao:
        "Get each order ready on WhatsApp, with delivery fee and change worked out, instead of writing it down item by item. Fictional pizzeria.",
      tecnologias: ["HTML", "CSS", "JavaScript", "localStorage", "Storage events", "SVG"],
      demo: "../projetos/delivery/index.html",
      vitrine: "Pizzeria",
      codigo: "https://github.com/greghiapm/greghiapm.github.io/tree/main/projetos/delivery",
      imagem: "../assets/modelos/delivery.webp",
    },
    {
      titulo: "Acolher · Clinic with online booking",
      modelo: "clinic website with booking",
      ideal: "psychology, physiotherapy and beauty clinics",
      descricao:
        "Patients book on their own and two never land on the same slot. Fictional clinic.",
      tecnologias: ["C#", ".NET 10", "Blazor WebAssembly", "ASP.NET Core", "EF Core", "xUnit", "Docker"],
      demo: "https://greghiapm.github.io/clinic-site/",
      codigo: "https://github.com/greghiapm/clinic-site",
      links: [
        { texto: "API docs ↗", url: "https://acolher-api-en-7ucm.onrender.com/docs" },
        { texto: "API code ↗", url: "https://github.com/greghiapm/clinic-api" },
      ],
      aviso: "Free hosting: the schedule may take about a minute to answer on the first visit.",
      imagem: "../assets/modelos/acolher-en.webp",
    },
    {
      titulo: "Tez · Beauty clinic",
      modelo: "beauty clinic website",
      ideal: "beauty clinics, salons and studios",
      descricao:
        "Clients combine treatments, see the time and price of the visit, and book a slot where everything fits. The WhatsApp reminder already includes how to prepare. Fictional clinic, in Portuguese.",
      tecnologias: ["HTML", "CSS", "JavaScript", "Google Agenda", "WhatsApp"],
      demo: "../projetos/estetica/index.html",
      codigo: "https://github.com/greghiapm/greghiapm.github.io/tree/main/projetos/estetica",
      imagem: "../assets/modelos/estetica.webp",
    },
    {
      titulo: "Prumo · Physiotherapy clinic",
      modelo: "physiotherapy clinic website",
      ideal: "physiotherapists, Pilates studios and recurring appointments",
      descricao:
        "Patients say where it hurts and book an assessment or the whole series of sessions. The site skips holidays and points out when a slot is taken. Fictional clinic, in Portuguese.",
      tecnologias: ["HTML", "CSS", "JavaScript", "Google Agenda", "WhatsApp"],
      demo: "../projetos/fisioterapia/index.html",
      codigo: "https://github.com/greghiapm/greghiapm.github.io/tree/main/projetos/fisioterapia",
      imagem: "../assets/modelos/fisioterapia.webp",
    },
    {
      titulo: "Trilha Aquarela · Course landing page and members area",
      modelo: "course page with a members area",
      ideal: "teachers and online courses",
      descricao:
        "One page to sell your course and an area where students watch lessons, track progress and get a certificate. Demo course and payments.",
      tecnologias: ["HTML", "CSS", "JavaScript", "Web Crypto", "localStorage", "SVG", "PDF"],
      demo: "../projetos/curso/index.html",
      vitrine: "Online course",
      codigo: "https://github.com/greghiapm/greghiapm.github.io/tree/main/projetos/curso",
      imagem: "../assets/modelos/curso.webp",
    },
    {
      titulo: "Telhado Claro · Solar energy landing page",
      modelo: "lead generation page",
      ideal: "solar energy and services sold by quote",
      descricao:
        "Visitors run the numbers with their own bill and leave their contact details. Fictional solar company.",
      tecnologias: ["HTML", "CSS", "JavaScript", "SVG"],
      demo: "../projetos/energia-solar/index.html",
      codigo: "https://github.com/greghiapm/greghiapm.github.io/tree/main/projetos/energia-solar",
      imagem: "../assets/modelos/energia-solar.webp",
    },
    {
      titulo: "Vão Livre · Architecture firm website",
      modelo: "architecture firm website",
      ideal: "architects, designers and builders",
      descricao:
        "Each project shows what the client asked for and what was done, and visitors put together a quote request for WhatsApp. Fictional firm, site in Portuguese.",
      tecnologias: ["HTML", "CSS", "JavaScript", "SVG", "Content Security Policy"],
      demo: "../projetos/arquitetura/index.html",
      codigo: "https://github.com/greghiapm/greghiapm.github.io/tree/main/projetos/arquitetura",
      imagem: "../assets/modelos/arquitetura.webp",
    },
    {
      titulo: "Queiroga & Amarante · Law firm website",
      modelo: "law firm website",
      ideal: "lawyers and accountants",
      descricao:
        "Clients reach the first meeting knowing which documents to bring, with the day and time already chosen. Fictional firm, in Portuguese.",
      tecnologias: ["HTML", "CSS", "JavaScript", "Content Security Policy"],
      demo: "../projetos/advocacia/index.html",
      vitrine: "Law firm",
      codigo: "https://github.com/greghiapm/greghiapm.github.io/tree/main/projetos/advocacia",
      imagem: "../assets/modelos/advocacia.webp",
    },
    {
      titulo: "Pousada Remanso · Room rates and booking requests",
      modelo: "inn website with booking requests",
      ideal: "inns, cabins and holiday homes",
      descricao:
        "Guests see the available dates, know what they will pay and send a ready-made booking request on WhatsApp. Fictional inn, in Portuguese.",
      tecnologias: ["HTML", "CSS", "JavaScript", "SVG", "Content Security Policy"],
      demo: "../projetos/pousada/index.html",
      vitrine: "Inn",
      codigo: "https://github.com/greghiapm/greghiapm.github.io/tree/main/projetos/pousada",
      imagem: "../assets/modelos/pousada.webp",
    },
    {
      titulo: "Jatobá Bar e Quintal · Weekly events page",
      modelo: "weekly events page for a bar",
      ideal: "bars, music venues and cultural centers",
      descricao:
        "Visitors see what is on today. You change the schedule from your phone. Fictional bar, in Portuguese.",
      tecnologias: ["HTML", "CSS", "JavaScript", "localStorage", "Content Security Policy"],
      demo: "../projetos/agenda/index.html",
      codigo: "https://github.com/greghiapm/greghiapm.github.io/tree/main/projetos/agenda",
      imagem: "../assets/modelos/agenda.webp",
    },
    {
      titulo: "Digital wallet · Transfers API",
      descricao: "API to hold a balance, transfer between users and read statements, with no repeated charges or double spending.",
      tecnologias: ["TypeScript", "Node.js", "Fastify", "PostgreSQL", "OpenAPI", "GitHub Actions"],
      demo: "https://api-carteira-cqqv.onrender.com/docs",
      codigo: "https://github.com/greghiapm/api-carteira",
      aviso: "Free hosting: the first load may take about a minute.",
      imagem: "../assets/api-carteira.jpg",
    },
    {
      titulo: "Papelada · Receipts, proposals and contracts in PDF",
      descricao: "API that takes the data, validates Brazilian tax IDs, calculates totals and returns a finished PDF in the brand's color.",
      tecnologias: ["Rust", "Typst", "OpenAPI", "Docker"],
      demo: "",
      codigo: "https://github.com/greghiapm/papelada",
      imagem: "../assets/papelada.jpg",
    },
    {
      titulo: "Restinga · WooCommerce online store",
      modelo: "WooCommerce store",
      ideal: "clothing and accessories stores",
      descricao:
        "A WordPress clothing store you can update yourself: color and size filters, delivery by postal code and an instant-payment discount. Fictional store, simulated payments.",
      tecnologias: ["WordPress", "WooCommerce", "PHP", "JavaScript", "CSS"],
      demo: "https://playground.wordpress.net/?mode=seamless&blueprint-url=https://raw.githubusercontent.com/greghiapm/loja-restinga/main/blueprint.json",
      codigo: "https://github.com/greghiapm/loja-restinga",
      aviso: "The store is built in your browser: the first load takes about a minute.",
      imagem: "../assets/modelos/restinga.webp",
    },
    {
      titulo: "Tribuna · Speaker search on Wix",
      modelo: "agency website with search",
      ideal: "talent, speaker and event agencies",
      descricao:
        "Clients describe the event and get the best-matching names, with a list they can share. Content is edited in Wix. Fictional speaker agency.",
      tecnologias: ["Wix Headless", "Wix CMS", "JavaScript", "HTML", "CSS"],
      demo: "https://headless-kthfjzqcqji-greghiapm-1409.wix-site-host.com",
      codigo: "https://github.com/greghiapm/greghiapm.github.io/tree/main/projetos/tribuna",
      imagem: "../assets/modelos/tribuna.webp",
    },
    {
      titulo: "Caixa Certa · B2B catalog with spreadsheet import",
      modelo: "product catalog",
      ideal: "manufacturers, wholesalers and distributors",
      descricao:
        "Clients enter a size, find the right product and build their own quote. Fictional packaging company.",
      tecnologias: ["HTML", "CSS", "JavaScript", "SVG", "CSV"],
      demo: "../projetos/embalagens/index.html",
      codigo: "https://github.com/greghiapm/greghiapm.github.io/tree/main/projetos/embalagens",
      imagem: "../assets/modelos/embalagens.webp",
    },
    {
      titulo: "Balancete · Financial dashboard",
      descricao: "Dashboard for small businesses, with fictional data: income, expenses by category and receivables.",
      tecnologias: ["HTML", "CSS", "JavaScript", "SVG", "CSV"],
      demo: "../projetos/painel/index.html",
      codigo: "https://github.com/greghiapm/greghiapm.github.io/tree/main/projetos/painel",
      imagem: "../assets/painel.jpg",
    },
    {
      titulo: "Folha Alta · Plant quiz",
      modelo: "website with a recommendation quiz",
      ideal: "stores whose customers need help choosing",
      descricao:
        "A four-question quiz points undecided visitors to the right product. Fictional plant shop.",
      tecnologias: ["HTML", "CSS", "JavaScript", "SVG"],
      demo: "../projetos/plantas/index.html",
      codigo: "https://github.com/greghiapm/greghiapm.github.io/tree/main/projetos/plantas",
      imagem: "../assets/modelos/plantas.webp",
    },
    {
      titulo: "Novelo · Yarn e-commerce",
      modelo: "online store",
      ideal: "craft, fabric and supply stores",
      descricao:
        "A complete store, from search to order confirmation, with a calculator that tells how much to buy for each project. Fictional yarn shop.",
      tecnologias: ["HTML", "CSS", "JavaScript", "localStorage", "<dialog>", "SVG"],
      demo: "../projetos/loja/index.html",
      codigo: "https://github.com/greghiapm/greghiapm.github.io/tree/main/projetos/loja",
      imagem: "../assets/modelos/loja.webp",
    },
    {
      titulo: "Oficina Ladrilho · Before and after gallery",
      modelo: "website with a before and after gallery",
      ideal: "renovation, restoration, car detailing and landscaping",
      descricao:
        "Show the results of your work: visitors drag the image to compare each job before and after. Fictional restoration workshop.",
      tecnologias: ["HTML", "CSS", "JavaScript", "SVG", "clip-path"],
      demo: "../projetos/ladrilho/index.html",
      codigo: "https://github.com/greghiapm/greghiapm.github.io/tree/main/projetos/ladrilho",
      imagem: "../assets/modelos/ladrilho.webp",
    },
    {
      titulo: "Ateliê Cedro · Guitar configurator",
      modelo: "website for made-to-order products",
      ideal: "woodworkers, studios and made-to-order products",
      descricao:
        "Clients build the product their way and see the drawing, price and lead time change right away. Fictional guitar workshop.",
      tecnologias: ["HTML", "CSS", "JavaScript", "SVG"],
      demo: "../projetos/luthier/index.html",
      codigo: "https://github.com/greghiapm/greghiapm.github.io/tree/main/projetos/luthier",
      imagem: "../assets/modelos/luthier.webp",
    },
    {
      titulo: "Prensa · Print customizer",
      modelo: "website for custom products",
      ideal: "print shops, stationers and custom gifts",
      descricao:
        "Clients type their text, see how the piece will look and leave with a quote for the quantity. Fictional print shop.",
      tecnologias: ["HTML", "CSS", "JavaScript", "Container queries"],
      demo: "../projetos/tipografia/index.html",
      codigo: "https://github.com/greghiapm/greghiapm.github.io/tree/main/projetos/tipografia",
      imagem: "../assets/modelos/tipografia.webp",
    },
    {
      titulo: "Guaraipo · Native honey shop",
      modelo: "online store for handmade products",
      ideal: "farm producers, artisans and small brands",
      descricao:
        "A showcase for a few products with a story: each has its own profile, and customers fill the bag on the same page. Fictional honey producer.",
      tecnologias: ["HTML", "CSS", "JavaScript", "SVG", "<dialog>"],
      demo: "../projetos/meliponario/index.html",
      codigo: "https://github.com/greghiapm/greghiapm.github.io/tree/main/projetos/meliponario",
      imagem: "../assets/modelos/meliponario.webp",
    },
    {
      titulo: "Lá 440 · Piano tuner booking",
      modelo: "website with booking",
      ideal: "technicians and professionals who visit customers at home",
      descricao:
        "Clients pick an available day and time and see the price including travel to their home. Fictional piano tuner.",
      tecnologias: ["HTML", "CSS", "JavaScript", "Web Audio API"],
      demo: "../projetos/piano/index.html",
      codigo: "https://github.com/greghiapm/greghiapm.github.io/tree/main/projetos/piano",
      imagem: "../assets/modelos/piano.webp",
    },
    {
      titulo: "Micélio · Mushroom growing magazine",
      modelo: "blog or online magazine",
      ideal: "blogs, magazines and brands that publish content",
      descricao:
        "Organize your articles so readers can find a topic, save it for later and come back. Fictional magazine.",
      tecnologias: ["HTML", "CSS", "JavaScript", "localStorage", "Hash routing"],
      demo: "../projetos/cogumelos/index.html",
      codigo: "https://github.com/greghiapm/greghiapm.github.io/tree/main/projetos/cogumelos",
      imagem: "../assets/modelos/cogumelos.webp",
    },
    {
      titulo: "Ponteio · Festival website",
      modelo: "event website",
      ideal: "festivals, concerts and events with a schedule",
      descricao:
        "Schedule by stage, a personal agenda that warns when two shows clash and ticket sales on the same page. Fictional festival, simulated sales.",
      tecnologias: ["HTML", "CSS Grid", "JavaScript", "localStorage", "SVG"],
      demo: "../projetos/festival/index.html",
      codigo: "https://github.com/greghiapm/greghiapm.github.io/tree/main/projetos/festival",
      imagem: "../assets/modelos/festival.webp",
    },
    {
      titulo: "Chamados · IT support for a hotel",
      modelo: "IT help desk system",
      ideal: "hotels and companies with a support team",
      descricao:
        "Staff open a ticket, technicians work through the queue and the administrator follows the summary. Enter any profile with one click. Fictional hotel.",
      // opens in a new tab only: the server refuses to be shown in an iframe, so don't use "vitrine" here
      demo: "https://chamados-vitrine.onrender.com",
      aviso: "Free hosting: the first visit may take about a minute to load. Test data resets every hour.",
      imagem: "../assets/modelos/chamados.webp",
    },
    {
      titulo: "Ponteiro · Customer portal",
      modelo: "customer area for a repair shop",
      ideal: "repair shops and workshops",
      descricao:
        "Customers follow the repair by code and approve the quote item by item, without having to call. Fictional watch repair shop.",
      tecnologias: ["HTML", "CSS", "JavaScript", "SVG"],
      demo: "../projetos/relojoaria/index.html",
      codigo: "https://github.com/greghiapm/greghiapm.github.io/tree/main/projetos/relojoaria",
      imagem: "../assets/modelos/relojoaria.webp",
    },
    {
      titulo: "OWASP Top 10 in C#",
      descricao: "Web security guide: for each OWASP Top 10 item, vulnerable C# code, the fix and the risk explained.",
      tecnologias: ["C#", "ASP.NET", "Security", "OWASP"],
      demo: "",
      codigo: "https://github.com/greghiapm/OWASP2023",
      imagem: "",
    },
    {
      titulo: "This portfolio",
      descricao: "Responsive personal website in Portuguese and English, with light and dark themes, built without frameworks.",
      tecnologias: ["HTML", "CSS", "JavaScript"],
      demo: "https://greghi.dev/en/",
      codigo: "https://github.com/greghiapm/greghiapm.github.io",
      imagem: "",
    },
  ],

  contato: {
    email: "greghiapm@gmail.com",
    telefone: "(14) 99804-3007",
    github: "https://github.com/greghiapm", // só nos dados para o Google
  },
};
