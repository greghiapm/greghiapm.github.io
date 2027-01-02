---
name: design-greghi
description: Design system e regras de conversão do greghi.dev (paleta, tipografia, proibições visuais, hero, planos, /assinar e /onboarding). Use antes de criar, alterar ou auditar visual, texto ou conversão do site.
---

# Design System e regras de conversão: greghi.dev

Regra obrigatória para o **greghi.dev**. Consolida a identidade visual, a eliminação de clichês de IA e os padrões de conversão por assinatura para PMEs brasileiras.

O site usa CSS próprio, sem Tailwind: as classes citadas abaixo são referência de medida. As cores ficam em variáveis no topo do `style.css`; use sempre as variáveis, nunca um valor solto.

## 1. Identidade e tokens (obrigatórios)

- **Marca:** `greghi.dev`, engenharia de software e desenvolvimento web full-stack por assinatura, com SLA claro, termos de assinatura e cancelamento explícitos e prova operacional.
- **Autoria visível de Ana Paula Mourão Greghi:** PENDENTE de confirmação. Até lá, não crie seção nem assinatura nova com o nome.
- **Paleta (papéis estritos, sem inversão aleatória):** os papéis já valem. Os valores da coluna "Proposta" estão PENDENTES de confirmação; até lá, use os da coluna "Em uso".

| Papel | Variável | Em uso | Proposta (PENDENTE) |
| --- | --- | --- | --- |
| Fundo base, respiro principal | `--fundo` | `#faf9f6` | `#FAF8F5` |
| Contraste alto: texto principal e faixas de autoridade | `--texto`, `--caixa` | `#1f1d1a` | `#21182B` |
| Ação primária: só CTA dominante e estados ativos | `--acao` | `#eaa827` | `#7545A5` |
| Superfície secundária: faixas de respiro e callouts discretos | `--superficie-2` | `#efece5` | `#F3EAF7` |
| Acento editorial: linhas finas, números, bordas de ênfase | `--acento` | `#865a14` (no escuro, `#d9a95a`) | `#D9A36A` |

- Ao trocar uma cor, confira o contraste nos temas claro e escuro: no mínimo 4,5:1 em texto. `#D9A36A` sobre fundo claro serve para linhas, não para texto.
- **Tipografia:**
  - Títulos: `Manrope` (`600` a `800`, `tracking-tight`, `leading-[1.08]` nos títulos principais).
  - Corpo e interface: `DM Sans` (`400` a `500`, `max-w-[65ch]` em parágrafos, legibilidade alta no celular).

## 2. Proibições visuais (eliminar aparência de template ou IA)

- **Proibido:** `rounded-2xl`/`rounded-3xl` em excesso, sombras difusas (`shadow-lg`, `shadow-xl`), gradientes saturados, blobs decorativos, glassmorphism gratuito e ícones genéricos dentro de círculos.
- **Proibido:** grades repetitivas de cards idênticos em sequência e animações artificiais (`bounce`, `scale-105` em tudo, entradas lentas). Use bordas finas (cor do texto a cerca de 12%), geometria seca (`rounded-sm` ou `rounded-md`), layouts assimétricos (ex.: 4/8 colunas) e transições rápidas (150 a 200 ms).
- **Proibido:** vender por jargão isolado de stack sem tradução de negócio, ou esconder regras de contratação.

## 3. Arquitetura de conversão e rotas

- **Hero (acima da dobra):** proposta direta para PMEs, contraste tipográfico nítido, **um único CTA dominante** para `/assinar`, com link secundário discreto para os exemplos, e leitura imediata no celular.
- **Prova e confiança antes do preço:** blocos de *antes e depois* comentados (o problema resolvido, não só a imagem), seletor de nichos com prévia real e quebra de objeções (autoria do domínio e do código, textos, suporte, cancelamento, SLA).
- **Escada de planos (`Essencial`, `Profissional`, `Sob Medida`):** diga *para quem* é cada plano, com alternador mensal/anual de leitura imediata e destaque contido no plano recomendado, por borda na cor de acento.
- **Compra e pós-compra:** rotas `/assinar` (Pix e cartão tokenizado, preço validado no servidor) e `/onboarding` (briefing estruturado), com alvos de toque de pelo menos 44px e eventos do funil (ex.: GA4) sem degradar o desempenho.
  - "Cartão tokenizado" aqui é a página segura do Asaas: nenhum dado de cartão passa por este site nem fica guardado nele.
  - A versão em inglês não tem checkout: o CTA leva aos planos, e os planos, ao WhatsApp.

## 4. Regra de execução para o agente

- Em auditorias ou refatorações, liste primeiro os desvios visuais e de conversão encontrados, aplique alterações incrementais preservando segurança e rotas existentes, e sinalize lacunas de conteúdo real (cases, métricas, prints) em vez de inventar provas.

O `README.md` explica como editar o conteúdo, gerar as páginas e testar.
