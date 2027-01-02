# greghi.dev: assinatura de sites

Página de venda, checkout (`/assinar`) e briefing (`/onboarding`). As páginas são HTML, CSS e JavaScript puros; o servidor é um Worker da Cloudflare.

**Ver online:** https://greghi.dev

## Editar o conteúdo
Tudo fica em **`dados.js`** (português) e **`en/dados.js`** (inglês): textos, modelos, planos, limites, prazos, dúvidas e contatos.
Só aparece na loja o projeto que tem `modelo`, e ele precisa de um `plano` e de um `nicho` que existam; o `gerar.mjs` avisa se faltar.
**Preços:** campos `mensal` e `anual` de cada plano no `dados.js`, em centavos (R$ 99,00 = `9900`). Depois: `npm run gerar` e `npm run banco:planos`.
**Prazos e limites:** enquanto `confirmado` for `false`, a página mostra o selo "a confirmar" e a publicação é barrada.
Ao mudar um, mude o outro também. A versão em inglês fica em `/en/` e as duas páginas têm o botão PT/EN no menu.
Depois de editar, inclusive o script de uma demonstração, rode `node gerar.mjs`. Ele grava o conteúdo dentro do `index.html`, para o Google e as IAs lerem sem
executar JavaScript, e atualiza o `sitemap.xml`. O `index.html` é gerado: não edite os trechos entre `<!-- gerado -->`.
Imagens (prints dos projetos) vão na pasta `assets/`.
As páginas por tipo de cliente (`site-para-pousada/`, `site-para-advogado/`, `agenda-para-bar/`) saem do **`servicos.js`**.
As páginas por serviço (`criacao-de-sites/`, `sites-wix/`, `criacao-de-loja-virtual/`, `desenvolvedora-web-freelancer/`) também, com `geral: true`.
O título de busca de cada demonstração e o link da faixa no fim dela saem do **`modelos.js`**.
Os sites de demonstração ficam em `projetos/<nome>/index.html`; o card de cada um aponta para lá em `demo`.

## Dois endereços: greghi.dev e modelos.greghi.dev
A loja, o checkout e o briefing abrem em `greghi.dev`; as demonstrações, em `modelos.greghi.dev`. O navegador isola um endereço do
outro, e assim uma falha em um modelo não alcança o checkout. É um Worker só: as regras ficam em `servidor/enderecos.js`, e os
endereços antigos (`greghi.dev/projetos/...`) redirecionam. No `dados.js`, `demo` continua `projetos/<nome>/index.html`.
**Antes da primeira publicação:** no painel da Cloudflare, abra o Worker `greghiapm-github-io` e, em Domains & Routes, adicione o
domínio `modelos.greghi.dev`. Espere `https://modelos.greghi.dev/projetos/cafe/` abrir. Se publicar antes disso, os modelos param de abrir.
Só as páginas de `/projetos/` passam pelo servidor (`run_worker_first`, nos dois arquivos do wrangler). Não inclua as da loja: o plano
grátis tem limite diário de pedidos ao servidor. Elas também respondem em `modelos.greghi.dev`, mas sem API, e o checkout leva ao `greghi.dev`.

## Ver no computador
Abra o `index.html` com dois cliques no navegador.

## Publicar no GitHub Pages (grátis)
1. Crie uma conta em https://github.com.
2. Crie um repositório **público** com o nome exato `SEU-USUARIO.github.io`.
3. Nesta pasta:
   ```bash
   git init -b main
   git add .
   git commit -m "feat(portfolio): versão inicial do portfólio"
   git remote add origin https://github.com/SEU-USUARIO/SEU-USUARIO.github.io.git
   git push -u origin main
   ```
4. No repositório: **Settings → Pages → Branch: main / (root) → Save**.
5. Em 1 a 2 minutos o site fica em `https://SEU-USUARIO.github.io`.

Para atualizar depois: edite, `git add .`, `git commit -m "..."`, `git push`.

## Módulos dos modelos (`projetos/comum/`)

- `pedido.js` e `pedido.css`: montam a mensagem, mostram para a pessoa conferir e abrem o WhatsApp. O site não guarda nem
  envia nada. No site de um cliente, ponha o número na etiqueta: `<script src="pedido.js" data-whats="55DDDNUMERO">`.
- `midia.js`: fotos enviadas por quem cuida do site, em modo de demonstração (IndexedDB). O contrato de cada foto está no
  início do arquivo e vale também para o modo cliente, em que `key` aponta para o armazenamento daquele cliente.

## Segurança das demonstrações com login
As demos com login ou acesso restrito (`projetos/cafe`, `projetos/curso`, `projetos/morada-serra` e o PIN do painel em
`projetos/delivery`) usam o mesmo arquivo `projetos/comum/seguranca.js`. Tudo roda só no navegador e os dados ficam no
`localStorage` de quem visita.

**O que vale na demonstração**
- Senha guardada só como hash PBKDF2-SHA256 com 600.000 iterações e salt aleatório de 16 bytes (WebCrypto). Contas criadas
  antes, com o SHA-256 antigo, migram sozinhas no próximo login certo.
- Senha nova com 15 a 128 caracteres, sem exigir maiúscula, número ou símbolo e sem troca periódica. Um medidor mostra o tamanho.
- Senha nova (cadastro, troca e recuperação) conferida no Have I Been Pwned pela API de faixa: só os 5 primeiros caracteres
  do SHA-1 saem do navegador, com `Add-Padding`. Se a consulta falhar, a senha é aceita e a pessoa é avisada.
- 5 tentativas erradas na mesma conta bloqueiam por 5 minutos; a mensagem é a mesma para e-mail inexistente e senha errada,
  e a recuperação de senha não revela se o e-mail tem conta.
- Sessão expira com 15 minutos parada ou 12 horas no total. Trocar senha ou e-mail e exportar CSV com dados de clientes pedem
  a senha de novo se o último login tiver mais de 10 minutos.
- Eventos de segurança (login, falha, bloqueio, troca de senha, exportação) num registro só de inclusão, encadeado por hash,
  sem senha e sem e-mail em texto.
- CSP em `<meta>` sem `unsafe-inline` (nem em script nem em estilo), `Referrer-Policy` e escape de todo texto digitado.
- As senhas de demonstração mostradas nas páginas são públicas de propósito.

**Limites (o que valeria em produção e não cabe aqui)**
- Passkey (WebAuthn) como entrada principal precisa de servidor para guardar a chave pública e conferir o desafio; sem servidor
  não há como fazer com segurança, por isso não está nas demos.
- Bloqueio por IP, permissão conferida no servidor por requisição, cookie `__Host-` HttpOnly, "encerrar todas as sessões",
  backup e log protegido de verdade dependem de servidor. Aqui quem visita pode apagar ou editar o próprio `localStorage`.
- `frame-ancestors`, HSTS e `X-Content-Type-Options` só funcionam como cabeçalho HTTP, e o GitHub Pages não deixa configurar
  cabeçalhos; a CSP em `<meta>` cobre o resto.
- O PIN do painel da cozinha (6 dígitos) destrava um terminal compartilhado; em produção cada pessoa teria login próprio.

## Pizzaria: ligação entre dois aparelhos
Em `projetos/delivery`, o mapa do entregador e os avisos de WhatsApp são simulados no navegador (`entrega.js`). Para um pedido feito
no celular aparecer no painel do computador, o site usa `servidor/pizzaria.js`, que só roda no greghi.dev (Cloudflare), com o banco D1
`pizzaria-demo`. A ligação com o banco está no `wrangler.jsonc`, e as tabelas são criadas sozinhas no primeiro uso. Sem o servidor
(no GitHub Pages, por exemplo) os botões de ligar aparelhos não aparecem e o resto funciona igual.

O servidor recebe só número do pedido, códigos dos itens, bairro, forma de pagamento, troco e horários. Nome, telefone, endereço e
observações não saem do aparelho. Cada código de ligação vale 6 horas; os dados vencidos são apagados quando alguém cria o próximo.
Testar no computador: `npx wrangler dev`.

## Publicação e segurança
O greghi.dev é um Worker da Cloudflare: cada envio ao `main` roda `npx wrangler deploy` com o `wrangler.jsonc`.
- **Antes de enviar:** `npm run gerar`. Ele atualiza as páginas, o `_headers` e o `servidor/alvos.js` (cliques que o contador aceita).
  Se algo ficar desatualizado, a publicação para com o erro "Desatualizado" e o site no ar continua como estava.
- **O que não vai para o ar:** está no `.assetsignore`. Todo arquivo novo que não estiver lá é publicado.
- **Segredos:** `npx wrangler secret put NOME`. Nunca em arquivo do projeto: este repositório é público.
- **Rotas do servidor:** usam `servidor/comum.js` para limite de repetição, limite de tamanho e cabeçalhos. O `_headers` só vale
  para arquivos, não para respostas do servidor.
- **Registros:** o registro de cada acesso fica desligado (`invocation_logs`), porque incluiria o IP de quem visita.
- **Versões:** `npm ci` instala o wrangler fixado no `package-lock.json`.

## Assinaturas: como ligar o pagamento
Enquanto faltar qualquer item abaixo, `/assinar` não pede dados e leva ao WhatsApp. Nada quebra.

| O que ligar | Onde | Como |
|---|---|---|
| Preços | `dados.js`, `planos.itens` | `mensal` e `anual` em centavos |
| Tabelas e preços no banco | `banco/` | `DATABASE_URL="postgres://..." npm run banco:migrar` e depois `banco:planos` |
| Usuário do site no banco | `banco/usuario.mjs` | `DATABASE_URL=... npm run banco:usuario`: cria `greghi_site`, que só lê e grava o que o site usa, e mostra o endereço dele uma vez. Rode de novo depois de cada `banco:migrar` |
| Ligação com o banco | `wrangler.jsonc`, `HYPERDRIVE` | `npx wrangler hyperdrive create greghi --connection-string="..."` com o endereço do `greghi_site`, nunca o do dono do banco, e tire o comentário com o id |
| Logos e fotos do briefing | `wrangler.jsonc`, `ARQUIVOS` | `npx wrangler r2 bucket create greghi-briefings` (privado, sem endereço público) e tire o comentário |
| Asaas | `servidor/asaas.js` | `npx wrangler secret put ASAAS_API_KEY` e `ASAAS_AMBIENTE: "producao"` no `wrangler.jsonc` |
| Aviso de pagamento | painel do Asaas, Webhooks | URL `https://greghi.dev/api/webhooks/payments`, com o mesmo texto de `npx wrangler secret put ASAAS_WEBHOOK_TOKEN` (32 ou mais caracteres sorteados) |
| Volta depois do cartão | painel do Asaas, dados comerciais | cadastre `https://greghi.dev` como site da conta |
| Acesso ao briefing | servidor | `npx wrangler secret put ONBOARDING_SECRET` (32 ou mais caracteres sorteados). Se mudar, links e acessos antigos param: rode `npm run banco:briefings -- --renovar todos` e mande os links novos |
| Aviso de privacidade | `lib/config.js`, `privacidade` | endereço da página publicada e depois `npm run gerar`; sem ele, o servidor também recusa pedidos |
| GA4 | `lib/config.js`, `ga4` | `G-...` e depois `npm run gerar`, que libera o Google na trava de segurança |

Eventos do webhook: `PAYMENT_CONFIRMED`, `PAYMENT_RECEIVED`, `PAYMENT_OVERDUE`, `PAYMENT_REFUNDED`, `PAYMENT_DELETED`,
`PAYMENT_CREDIT_CARD_CAPTURE_REFUSED`, `PAYMENT_REPROVED_BY_RISK_ANALYSIS`, `SUBSCRIPTION_DELETED`, `SUBSCRIPTION_INACTIVATED`,
`PAYMENT_CHARGEBACK_REQUESTED`, `PAYMENT_CHARGEBACK_DISPUTE`, `PAYMENT_AWAITING_CHARGEBACK_REVERSAL`.

**Caminho do pedido.** `lib/pagamentos.js` (navegador) chama `servidor/assinaturas.js`, que fala com o gateway só por `servidor/asaas.js`.
Para trocar de gateway, escreva outro arquivo com as mesmas funções. O cartão é digitado na página do Asaas: o Asaas não oferece
tokenização no navegador, e receber o número aqui faria ele passar pelo nosso servidor.

**No dia a dia.** `DATABASE_URL=... ONBOARDING_SECRET=... npm run banco:briefings` lista quem pagou, o link do briefing e as respostas.
- O link do briefing abre uma vez e vale 30 dias. Ele vira um acesso só daquele navegador, que dura até 30 dias, ou 7 dias parado, em até 5
  navegadores. O botão Sair encerra todos. Para mandar outro link: `npm run banco:briefings -- --renovar ID`.
- Os registros da Cloudflare mostram `recusado` (sem acesso, outra origem ou limite), `acesso: aberto` e `acesso: encerrado`, sem IP e sem dados do cliente.
- Estorno feito no Asaas cancela a assinatura aqui, mas não apaga a assinatura lá: apague também, ou ela gera a próxima cobrança.
- Contestação de cartão (chargeback) aparece em destaque no `banco:briefings` e não tira o acesso sozinha: resolva no Asaas.
- De hora em hora (`triggers.crons`), a limpeza encerra no Asaas os pedidos sem pagamento há 48 horas, liga os avisos de cobrança
  de quem pagou e apaga, aqui e no Asaas, os dados de quem não pagou, 30 dias depois do cancelamento.
- São aceitos até 5 pedidos por CPF ou CNPJ e 50 sem pagamento, no total, a cada 24 horas (`MAX_POR_DOCUMENTO` e `MAX_POR_DIA`).
- O cliente nasce no Asaas com `notificationDisabled: true`. Confira no sandbox se, depois do pagamento, o aviso do mês seguinte chega.
- A conta de teste do Asaas (`sandbox`) nunca funciona no greghi.dev, e a de produção só funciona nele.

**Testar.** `npm run testar` com `DATABASE_URL` de um banco local terminado em `teste` (ele é apagado). `npm run teste:local` sobe o site
inteiro com um Asaas falso. `lib/simulado.js` serve só para demonstração sem servidor e não vai para o greghi.dev.

**Medição** (`lib/medicao.js`): `select_template`, `preview_template`, `view_pricing_toggle`, `click_plan_cta`, `click_whatsapp_cta`,
`begin_checkout`, `purchase_subscription`, `complete_onboarding`. Nenhum evento leva nome, contato, CPF ou CNPJ.
