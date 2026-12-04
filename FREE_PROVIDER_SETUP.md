# MahiCloud API provider setup

MahiCloud accepts exactly these six server-side chat providers for now. Other providers are not enabled; add them only when the owner requests them.

## Add the six API keys

Open the new Supabase project’s Edge Function secrets page:

https://supabase.com/dashboard/project/shwqsljicmhflnvjqjah/settings/functions

Add each key using the exact secret name below.

| Order | Provider | Supabase secret | Default route |
|---:|---|---|---|
| 1 | UnoRouter | `UNOROUTER_API_KEY` | `agnes-2.0-flash:free` |
| 2 | OpenRouter | `OPENROUTER_API_KEY` | `openrouter/free` |
| 3 | AnonRouter | `ANONROUTER_API_KEY` | `anonrouter/free` |
| 4 | Openference | `OPENFERENCE_API_KEY` | `DeepSeek-V4.1-Flash-1017-Free` |
| 5 | Venice AI | `VENICE_API_KEY` | `venice-uncensored` |
| 6 | One AI API Key | `ONEAIAPIKEY_API_KEY` | `qwen-qwen3.8-27b:free` |

Provider key pages:

- UnoRouter: https://unorouter.com/en/token
- OpenRouter: https://openrouter.ai/workspaces/default/keys
- AnonRouter: https://anonrouter.ai/home/api-keys
- Openference: https://openference.com/user/tokens
- Venice AI: https://venice.ai/settings/api?create_key=true
- One AI API Key: https://oneaiapikey.com/console/keys

Do not paste provider keys into this chat, GitHub, Render environment variables, `public/config.js`, HTML, or browser JavaScript. Only the Edge Function needs the keys. Supabase injects its own `SUPABASE_URL`, `SUPABASE_ANON_KEY`, and service-role credentials into the function runtime; do not copy those into provider secrets.

## Provider-specific notes

- **UnoRouter:** uses the OpenAI-compatible chat-completions endpoint `https://api.unorouter.com/v1/chat/completions`. The default model is the documented `agnes-2.0-flash:free`; optional overrides must end in `:free`.
- **OpenRouter:** uses `openrouter/free`. Its current Free plan lists 50 requests/day and 20 requests/minute for free models. Failed attempts may also count toward the daily limit.
- **AnonRouter:** uses `anonrouter/free`. Sign in to the dashboard and explicitly enable Anonymous/Free Models for this account first. Its free route is shared capacity and can return a temporary limit or daily-cap response.
- **Openference:** free models require streaming. The current default `DeepSeek-V4.1-Flash-1017-Free` is advertised as free through December 31, 2026; model availability and future promotions can change.
- **Venice AI:** the API is metered separately from the Venice web/mobile app. A Venice Pro/Max web plan does not include API usage; each API call consumes API credits at the model's rate. The provider is included because you requested it, but it must not be treated as free. Check the model pricing and available API balance before relying on it.
- **One AI API Key:** uses `https://api.oneaiapikey.com/v1/chat/completions` with the exact free model id `qwen-qwen3.8-27b:free`. Its current Free Models page lists a shared allowance of 100 requests and 5,000,000 tokens per day, refilling at 00:00 UTC (06:00 Bangladesh time). All free model IDs share that account allowance. The code keeps the default on a `:free` model and skips the provider after a daily-limit response until the reset window.

## How requests are routed

- Normal chat: one provider receives the request at a time. If it errors, times out, returns an empty response, or explicitly cannot answer, MahiCloud tries the next available provider in the priority order above.
- Think Mode: every configured and currently available provider is asked independently, one after another. MahiCloud compares their candidate answers and produces one final response. A provider that is currently cooling down is skipped until its quota or temporary limit resets.
- Provider names, model names, quotas, and failed attempts are kept out of the user's chat. No partial provider draft is shown. If all available routes fail, the user sees only a generic “Try again” message.
- The system never changes a free model ID into a paid model as an emergency fallback. Venice is the exception to the free-only routes: because its API is credit-metered, only add a key after checking the model's price and your balance.

## Optional secrets for separate features

| Feature | Secret | When needed |
|---|---|---|
| Live Voice | `GEMINI_API_KEY` | Only if you want to enable the existing Gemini Live voice-token feature |
| Owner-only admin controls | `MAHI_AI_ADMIN_PIN` | Only if admin PIN login is used |
| Owner-only admin controls | `MAHI_AI_ADMIN_SESSION_SECRET` | Use a long, random secret when admin PIN login is used |

## GitHub Actions deployment

Future automatic Edge Function deployments also require the GitHub Actions secret `SUPABASE_ACCESS_TOKEN`:

https://github.com/mahimahfud-ui/Mahi-AI/settings/secrets/actions

Create a Supabase Personal Access Token from https://supabase.com/dashboard/account/tokens and ensure it has the permissions required to read and deploy Edge Functions in project `shwqsljicmhflnvjqjah`. The current repository token previously returned HTTP 403 for function deployment. The chat and voice functions have already been deployed directly to the new Supabase project; this token is needed for later automatic GitHub deployments.
