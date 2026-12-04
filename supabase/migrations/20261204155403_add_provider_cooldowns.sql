-- Durable cooldown state for every registered provider. Client roles cannot read or mutate it.
create table if not exists public.mahi_ai_provider_cooldowns (
  provider text primary key
    check (provider in (
      'unorouter', 'openrouter', 'anonrouter', 'openference', 'venice', 'oneaiapikey',
      'gemini', 'groq', 'nvidia', 'openai', 'mistral', 'shannon', 'deepseek',
      'anthropic', 'cloudflare', 'aihorde'
    )),
  cooldown_until timestamptz not null,
  cooldown_reason text not null default 'temporary'
    check (cooldown_reason in ('daily_limit', 'rate_limit', 'authentication', 'temporary')),
  updated_at timestamptz not null default now()
);

alter table public.mahi_ai_provider_cooldowns enable row level security;
revoke all on table public.mahi_ai_provider_cooldowns from anon, authenticated;
grant select, insert, update, delete on table public.mahi_ai_provider_cooldowns to service_role;

create index if not exists mahi_ai_provider_cooldowns_until_idx
  on public.mahi_ai_provider_cooldowns (cooldown_until);
