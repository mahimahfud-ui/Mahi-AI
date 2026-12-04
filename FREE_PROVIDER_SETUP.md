# Free API provider setup

MahiCloud's server-side provider fallback is restricted to the providers below. It never changes a free model ID into a paid model, and the router does not fall back to the old Gemini, Groq, DeepSeek direct API, OpenAI, Anthropic, NVIDIA, Mistral, Cloudflare AI, or Shannon routes.

## Add keys

Open the Supabase project that hosts the `mahi-ai-chat` Edge Function, then go to **Project Settings → Edge Functions → Secrets**:

https://supabase.com/dashboard/project/shwqsljicmhflnvjqjah/settings/functions

Add these secret names exactly as written. Keep keys in Supabase secrets only; do not put them in `public/config.js`, HTML, JavaScript, Render environment variables, or GitHub source.

| Provider | Supabase secret | Default free route |
|---|---|---|
| OpenRouter | `OPENROUTER_API_KEY` | `openrouter/free`; any custom override must end in `:free` |
| Openference | `OPENFERENCE_API_KEY` | `DeepSeek-V4.1-Flash-1017-Free`; calls stream because free models require `stream: true` |
| AnonRouter | `ANONROUTER_API_KEY` | `anonrouter/free`; enable Anonymous/free models in the AnonRouter dashboard first |
| UnoRouter | `UNOROUTER_API_KEY` | `glm-5.3:free`; custom model overrides must end in `:free` |
| AI Horde | `AI_HORDE_API_KEY` | Automatically selects a currently listed online chat model from the Horde API |
| Venice AI | `VENICE_API_KEY` | `deepseek-v4-1-flash-1017-uncensored`; also requires `VENICE_FREE_ACCESS_ENABLED=true` |

Live Voice is a separate optional feature: add `GEMINI_API_KEY` only if you want the existing Gemini Live voice-token endpoint enabled. It is not part of the text-chat provider fallback.\n\nVenice stays disabled unless the owner adds `VENICE_FREE_ACCESS_ENABLED=true`. Venice currently advertises a no-card free tier, but API eligibility/billing may depend on the account. Enable it only after the Venice dashboard confirms this exact model is free for that account. The flag prevents it from being silently tried before that check.

Free access can still have daily quotas, request caps, shared queues, model changes, or temporary unavailability. A failed provider is skipped and the next configured provider is tried, but every fallback stays inside this free-only provider/model allowlist. No paid model is used as an emergency fallback.

## Optional non-chat secrets\n\n| Feature | Secret | When needed |\n|---|---|---|\n| Live Voice | `GEMINI_API_KEY` | Only for the existing Gemini Live voice feature |\n| Owner controls | `MAHI_AI_ADMIN_PIN`, `MAHI_AI_ADMIN_SESSION_SECRET` | Only if the owner-only admin controls are used; use a strong random session secret |\n\n`SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, and the newer Supabase key variables are injected by Supabase into Edge Functions; do not add them manually.\n\n## Provider key pages

- Venice AI: https://venice.ai/settings/api?create_key=true
- Openference: https://openference.com/dashboard
- AI Horde: https://aihorde.net/register
- AnonRouter: https://docs.anonrouter.ai/free-models
- OpenRouter: https://openrouter.ai/settings/keys
- UnoRouter: https://unorouter.com/en

## Puter is different

Puter does not issue a server API key for this integration. Its AI SDK uses an end-user browser session and the user's own Puter allowance/billing. That makes it a separate client-side, user-authorized integration rather than a shared server provider; it is not in MahiCloud's automatic server fallback list and does not silently charge MahiCloud's owner.

Puter docs: https://docs.puter.com/AI/

## After adding keys

Deploy both `mahi-ai-chat` and `mahi-ai-live-token` Supabase Edge Functions after the branch changes are merged. No provider API keys are required in the frontend. A provider is eligible for automatic routing only after its matching secret exists (and Venice's opt-in flag is true).
