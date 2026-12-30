-- Assinaturas do greghi.dev (PostgreSQL 14 ou mais novo).
-- Valores sempre em centavos (integer). Nenhuma coluna guarda dado de cartão: o cartão é digitado na página do Asaas.
-- CPF/CNPJ não fica aqui: vai para o Asaas na criação do cliente. Guardamos o tipo, os 4 últimos caracteres e um código
-- (HMAC com segredo do servidor) que só serve para contar tentativas com o mesmo documento.

CREATE TABLE plans (
  id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug                text NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9-]{1,40}$'),
  name                text NOT NULL,
  monthly_price_cents integer CHECK (monthly_price_cents > 0), -- por mês
  yearly_price_cents  integer CHECK (yearly_price_cents > 0),  -- total cobrado uma vez por ano
  active              boolean NOT NULL DEFAULT true,
  created_at          timestamptz NOT NULL DEFAULT now(),
  updated_at          timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE customers (
  id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name                text NOT NULL,
  company_name        text NOT NULL,
  email               text NOT NULL,
  whatsapp            text NOT NULL CHECK (whatsapp ~ '^[0-9]{10,11}$'),
  tax_id_type         text NOT NULL CHECK (tax_id_type IN ('cpf', 'cnpj')),
  tax_id_last4        text NOT NULL CHECK (tax_id_last4 ~ '^[0-9A-Z]{4}$'),
  tax_id_hmac         text NOT NULL,
  gateway             text NOT NULL,
  gateway_customer_id text,
  notifications_enabled boolean NOT NULL DEFAULT false, -- avisos de cobrança do gateway: só depois do primeiro pagamento
  created_at          timestamptz NOT NULL DEFAULT now(),
  updated_at          timestamptz NOT NULL DEFAULT now(),
  UNIQUE (gateway, gateway_customer_id)
);
CREATE INDEX customers_tax_id_idx ON customers (tax_id_hmac, created_at);

CREATE TABLE subscriptions (
  id                      uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id             uuid NOT NULL REFERENCES customers (id),
  plan_id                 uuid NOT NULL REFERENCES plans (id),
  billing_cycle           text NOT NULL CHECK (billing_cycle IN ('monthly', 'yearly')),
  payment_method          text NOT NULL CHECK (payment_method IN ('pix', 'credit_card')),
  amount_cents            integer NOT NULL CHECK (amount_cents > 0), -- preço do plano no momento da compra
  template_slug           text,
  status                  text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'active', 'past_due', 'canceled')),
  gateway                 text NOT NULL,
  gateway_subscription_id text,
  idempotency_key         uuid NOT NULL UNIQUE,      -- clique duplo não cria duas assinaturas
  checkout_token_hash     text NOT NULL UNIQUE,      -- SHA-256; o token em si só existe no cookie de quem comprou
  checkout_expires_at     timestamptz NOT NULL,
  activated_at            timestamptz,
  canceled_at             timestamptz,
  created_at              timestamptz NOT NULL DEFAULT now(),
  updated_at              timestamptz NOT NULL DEFAULT now(),
  UNIQUE (gateway, gateway_subscription_id)
);
CREATE INDEX subscriptions_customer_idx ON subscriptions (customer_id);
CREATE INDEX subscriptions_status_idx ON subscriptions (status, created_at);

CREATE TABLE payments (
  id                 uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  subscription_id    uuid NOT NULL REFERENCES subscriptions (id),
  gateway            text NOT NULL,
  gateway_payment_id text NOT NULL,
  amount_cents       integer NOT NULL CHECK (amount_cents > 0),
  status             text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'paid', 'past_due', 'canceled')),
  due_date           date,
  paid_at            timestamptz,
  created_at         timestamptz NOT NULL DEFAULT now(),
  updated_at         timestamptz NOT NULL DEFAULT now(),
  UNIQUE (gateway, gateway_payment_id)
);
CREATE INDEX payments_subscription_idx ON payments (subscription_id, status);

CREATE TABLE onboarding_briefings (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  subscription_id   uuid NOT NULL UNIQUE REFERENCES subscriptions (id),
  project_status    text NOT NULL DEFAULT 'awaiting_briefing'
                    CHECK (project_status IN ('awaiting_briefing', 'in_production', 'in_review', 'published', 'canceled')),
  token_nonce       text NOT NULL,                   -- sorteado; o token = HMAC(ONBOARDING_SECRET, id + nonce)
  token_hash        text NOT NULL UNIQUE,            -- SHA-256 do token
  token_expires_at  timestamptz NOT NULL,
  draft             jsonb NOT NULL DEFAULT '{}'::jsonb,
  data              jsonb,
  submitted_at      timestamptz,
  created_at        timestamptz NOT NULL DEFAULT now(),
  updated_at        timestamptz NOT NULL DEFAULT now(),
  CHECK ((submitted_at IS NULL) = (data IS NULL))
);

CREATE TABLE webhook_events (
  id                 uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  gateway            text NOT NULL,
  external_event_id  text NOT NULL,
  event_type         text NOT NULL,
  gateway_object_id  text,                           -- id da cobrança ou da assinatura; o corpo recebido não é guardado
  result             text NOT NULL CHECK (result IN ('processed', 'ignored')),
  detail             text,
  received_at        timestamptz NOT NULL DEFAULT now(),
  UNIQUE (gateway, external_event_id)                -- idempotência
);
