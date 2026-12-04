# MahiCloud API provider setup

MahiCloud currently uses seven server-side chat routes. Add API keys only in Supabase Edge Function Secrets. Provider keys never enter the browser or Render frontend. AI Horde can also run with its public anonymous key when no personal key is configured.

## MahiCloud guest-session prerequisite

MahiCloud creates a temporary Supabase Auth user with the official `signInAnonymously()` flow. In the project dashboard, open [Authentication → Sign In / Providers](https://supabase.com/dashboard/project/shwqsljicmhflnvjqjah/auth/providers) and enable **Allow anonymous sign-ins**. Without that project-level toggle, Supabase returns HTTP 422 `anonymous_provider_disabled`; changing CORS or Edge Function secrets cannot fix that response. The app reports this exact error instead of showing a misleading origin warning.

## Add the provider API keys

Open the target Supabase project's Edge Function secrets page:

https://supabase.com/dashboard/project/shwqsljicmhflnvjqjah/settings/functions

Add each key using the exact secret name below.

| Priority | Provider | Supabase secret | Default model route |
|---:|---|---|---|
| 1 (opt-in) | Venice AI | `VENICE_API_KEY` + `VENICE_API_ENABLED=true` | `deepseek-v4-1-flash-1017-uncensored` |
| 2 | UnoRouter | `UNOROUTER_API_KEY` | `glm-5.3:free` |
| 3 | OpenRouter | `OPENROUTER_API_KEY` | `openrouter/free` |
| 4 | AnonRouter | `ANONROUTER_API_KEY` | `anonrouter/free` |
| 5 | Openference | `OPENFERENCE_API_KEY` | `DeepSeek-V4.1-Flash-1017-Free` |
| 6 | One AI API Key | `ONEAIAPIKEY_API_KEY` | `qwen-qwen3.8-27b:free` |
| 7 | AI Horde | `AI_HORDE_API_KEY` (optional) | Up to five online chat-worker models, discovered dynamically |

When `VENICE_API_ENABLED=true` and `VENICE_API_KEY` is present, Venice is tried first for every prompt, then the remaining configured providers are used as fallbacks. The Venice API is separately metered; keep the opt-in disabled until you have reviewed the account's current API pricing.

**Keep these keys private.** Do not paste them into this chat, GitHub, Render environment variables, `public/config.js`, HTML, or browser JavaScript. Supabase injects its own `SUPABASE_URL`, `SUPABASE_ANON_KEY`, and service-role credentials into the Edge Function runtime; do not copy those into provider secrets.

## Provider key sources

1. [UnoRouter Tokens](https://unorouter.com/en/token) — copy the inference API key, not the separate account-access token. The account-access token is intended for account management and cannot submit chat-completion requests.
2. [OpenRouter API keys](https://openrouter.ai/workspaces/default/keys) — the app uses the free model router. Only free model IDs are accepted.
3. [AnonRouter API keys](https://anonrouter.ai/home/api-keys) — sign in and enable Anonymous / Free Models in the account's Privacy settings before using the free lane.
4. [Openference tokens](https://openference.com/user/tokens) — the free model requires streaming. The current free promotion for `DeepSeek-V4.1-Flash-1017-Free` is listed through **December 31, 2026 UTC**; availability after that date is not guaranteed.
5. [One AI API Key](https://oneaiapikey.com/console/keys) — the router uses the exact model ID `qwen-qwen3.8-27b:free`. The free allowance is account-wide and shared across free model IDs; its documented limits include a daily request allowance and one concurrent free-lane request. A busy/free-lane or daily-limit response makes the route cool down before the next attempt.
6. AI Horde — a personal key is optional. Sign in at [AI Horde](https://aihorde.net/) and use the account's API key if you want account attribution and its priority. Without `AI_HORDE_API_KEY`, MahiCloud automatically uses the official anonymous key `0000000000`. Anonymous requests have the lowest queue priority. The server keeps output generation bounded to 512 tokens but does not impose a one-Kudos `max_kudos` ceiling; AI Horde applies its own anonymous free allowance and queue limits. Requests beyond the public free allowance may still require an account with Kudos.
7. [Venice API key](https://venice.ai/settings/api?create_key=true) — Venice API usage is metered separately from the Venice web/mobile plan. A Pro/Max app plan does not include API usage. Adding `VENICE_API_KEY` alone does not activate the route. The owner must separately add `VENICE_API_ENABLED=true` in Supabase only after confirming the model's current API price and free/paid allowance for this account. It remains disabled by default to avoid accidental API charges.

## Provider-specific free-tier and privacy notes

- **UnoRouter:** the completion endpoint is `https://api.unorouter.com/v1/chat/completions`. The default free model is `glm-5.3:free`. Free capacity is shared and may be limited per model; some routes require first-time provider consent. The inference key is the API key from the Tokens page, not the separate account-management token.
- **OpenRouter:** the completion endpoint is `https://openrouter.ai/api/v1/chat/completions`; default route `openrouter/free`. Free variants commonly have account-level request caps (currently documented as 20 requests/minute and 50/day, subject to account eligibility and provider changes). A quota response triggers a cooldown; the app does not switch to paid models.
- **AnonRouter:** the completion endpoint is `https://api.anonrouter.ai/v1/chat/completions`; default route `anonrouter/free`. Enable Anonymous/Free Models for the account first. The free route is shared capacity and may return daily-cap or temporary-capacity errors. **Privacy:** AnonRouter's free Anonymous route sends prompt content to upstream model providers, which may retain or use it. Do not send passwords, private keys, confidential work, or sensitive personal information through that route.
- **Openference:** the completion endpoint is `https://api.openference.com/v1/chat/completions`; the default free route needs `stream: true`. Its current free promotion is time-limited and may change.
- **Venice AI:** the completion endpoint is `https://api.venice.ai/api/v1/chat/completions`. API calls consume separately metered API credits at the selected model's rate. The route is opt-in via `VENICE_API_ENABLED=true`; leave that flag unset for now unless the account's pricing is confirmed.
- **One AI API Key:** the completion endpoint is `https://api.oneaiapikey.com/v1/chat/completions`; the default model is `qwen-qwen3.8-27b:free`. All free models share the same account quota, and only one free request can run concurrently. The router respects daily-limit and concurrency responses and moves to another configured route.
- **AI Horde:** the OpenAI-compatible chat endpoint is `https://oai.aihorde.net/v1/chat/completions`. MahiCloud discovers the current model cards from `GET /v1/models`, filters to online chat workers (and image-capable workers for image attachments), then submits up to five model alternatives. It uses a 512-token output cap and `horde.max_kudos=1` so an over-free-limit request is capped at at most one Kudos; it may still be refused when the anonymous/free allowance is too low. If `AI_HORDE_API_KEY` is absent, it falls back to the official anonymous key. Anonymous jobs receive the lowest queue priority and can take longer. Community worker models and their content behavior vary; no particular model or “uncensored” output is guaranteed.

## How requests are routed

- **Normal mode:** one provider receives a request at a time. If it times out, errors, returns an empty/incomplete response, or explicitly cannot answer, that draft is discarded and the next eligible provider is tried.
- **Think mode:** every configured provider that is not in cooldown is asked independently, one after another. MahiCloud collects the candidate answers, compares them critically, and uses an eligible candidate provider to produce one final synthesized answer. If synthesis fails, it tries another candidate provider for synthesis. Think mode does not stop after the first candidate answer.
- **Private status:** provider names, model names, quotas, limits, and backend errors are not shown in the chat UI. Partial or rejected drafts are not shown. If no route can finish the task, the user sees only **Try again.**
- **Free-only fallback:** OpenRouter, UnoRouter, AnonRouter, Openference, OneAI, and AI Horde use their free routes or capped anonymous/free service. No paid model is used as an emergency fallback. Venice is the separately metered exception and remains disabled unless explicitly enabled by the owner.

## Optional secrets for separate features

| Feature | Secret | When needed |
|---|---|---|
| Live Voice | `GEMINI_API_KEY` | Only for the existing Gemini Live voice-token feature |
| Owner-only admin controls | `MAHI_AI_ADMIN_PIN` | Only if owner admin PIN login is used |
| Owner-only admin controls | `MAHI_AI_ADMIN_SESSION_SECRET` | Use a long, random secret when admin PIN login is used |

## Runtime secret visibility

The owner-only Admin Settings runtime response exposes a boolean `api_key_present` per provider (never the key value), alongside whether the route is usable. AI Horde can be usable with `api_key_present=false` because its anonymous fallback is built in. This is the supported way to confirm secret presence without exposing provider credentials.

## Cooldown persistence

Quota/rate-limit cooldowns are persisted in the service-role-only Supabase table `public.mahi_ai_provider_cooldowns`. This prevents a newly started Edge Function instance from immediately retrying a route that recently reached a daily limit. Expired cooldowns are cleared automatically when routing checks the table.

## GitHub Actions deployment

Future automatic Edge Function deployments also require the repository Actions secret `SUPABASE_ACCESS_TOKEN`:

https://github.com/mahimahfud-ui/Mahi-AI/settings/secrets/actions

Create a Supabase Personal Access Token from https://supabase.com/dashboard/account/tokens with the permissions needed to read and deploy Edge Functions in project `shwqsljicmhflnvjqjah`. The previous repository token returned HTTP 403. The chat and voice functions were previously deployed directly to the new Supabase project; the PAT is needed for future automatic GitHub deployments.
