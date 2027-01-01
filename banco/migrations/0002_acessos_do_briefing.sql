-- O link do briefing vale uma vez e vira um acesso próprio de cada navegador, que dá para encerrar.

ALTER TABLE onboarding_briefings ADD COLUMN link_used_at timestamptz;

CREATE TABLE briefing_sessions (
  token_hash   text PRIMARY KEY,                 -- HMAC do código do cookie com o ONBOARDING_SECRET; o código só existe no cookie
  briefing_id  uuid NOT NULL REFERENCES onboarding_briefings (id) ON DELETE CASCADE,
  created_at   timestamptz NOT NULL DEFAULT now(),
  last_seen_at timestamptz NOT NULL DEFAULT now(),
  expires_at   timestamptz NOT NULL
);
CREATE INDEX briefing_sessions_briefing_idx ON briefing_sessions (briefing_id, created_at);
