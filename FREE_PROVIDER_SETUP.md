# MahiCloud provider API setup

MahiCloud keeps provider keys only in the new Supabase project's Edge Function secrets. The browser and Render frontend never receive provider keys. Ordinary chat tries one eligible provider at a time; Think mode gathers answers from every eligible configured provider and synthesizes one response. Quota, concurrency, authentication, and temporary provider failures are handled internally. When no route can complete the request, the user-facing message is simply **Try again.**

## Add these secrets

Open the target Supabase project:

https://supabase.com/dashboard/project/shwqsljicmhflnvjqjah/settings/functions

Add the following exact secret names and paste each matching API key as its value:

| Provider | Secret name | Active default route |
|---|---|---|
| UnoRouter | `UNOROUTER_API_KEY` | `glm-5.3:free` |
| OpenRouter | `OPENROUTER_API_KEY` | `openrouter/free` |
| AnonRouter | `ANONROUTER_API_KEY` | `anonrouter/free` |
| Openference | `OPENFERENCE_API_KEY` | `DeepSeek-V4.1-Flash-1017-Free` |
| Venice AI | `VENICE_API_KEY` | `deepseek-v4-1-flash-1017-uncensored`; disabled until owner enables it |
| One AI API Key | `ONEAIAPIKEY_API_KEY` | `deepseek-deepseek-v4.1-flash:free` |

Do not paste keys into this chat, the GitHub repository, `public/config.js`, HTML/JavaScript, Render environment variables, or a public issue. Use Supabase Secrets directly. Supabase automatically supplies its own project URL and keys to Edge Functions; do not manually replace those.

## Your six key pages and important setup

1. **UnoRouter** — [Open your Tokens page](https://unorouter.com/en/token). Copy the inference API key (the key typically begins with `sk-`). Do not use the separate account-access token from Settings → Security → API access; that token is for account management and cannot send chat completions. Use only model IDs ending in `:free`. UnoRouter's free-model catalog currently lists `glm-5.3:free`. Some free model routes require you to grant model-provider consent in your UnoRouter account before first use. The free pool is shared and commonly limits a model to about one request per minute; an exhausted route is cooled down and skipped.

2. **OpenRouter** — [OpenRouter API keys](https://openrouter.ai/workspaces/default/keys). The router uses `openrouter/free`, which selects from free routes; it does not silently switch to paid models. OpenRouter documents free-variant limits of 20 requests per minute and 50 requests per day per account (the daily cap can change with account eligibility/credit history). A limit response is remembered so that subsequent requests use another route.

3. **AnonRouter** — [AnonRouter API keys](https://anonrouter.ai/home/api-keys). Create an inference key with OpenAI-compatible access. Then enable the Free Models / Anonymous routing option in the AnonRouter account Privacy settings. The app uses `anonrouter/free`. Its free allowance is shared across keys and currently has account-level request and concurrency limits. **Privacy note:** AnonRouter's free Anonymous route passes prompt content to the upstream model provider, which may retain or use it; do not send sensitive personal or confidential information through this route. The app keeps provider names out of its chat UI, but the product privacy notice must still explain that messages can be processed by external AI services.

4. **Openference** — [Openference API tokens](https://openference.com/user/tokens). The default free route is `DeepSeek-V4.1-Flash-1017-Free` and requires `stream: true`. Openference currently lists the free promotion through **December 31, 2026 (UTC)**; after that, the model may stop being served. The router never substitutes a paid Openference model. If the free offer expires, that provider will fail over to the next configured route until its model setting is updated.

5. **Venice AI** — [Create a Venice API key](https://venice.ai/settings/api?create_key=true). Venice's API usage is metered separately from the Venice web/mobile plan; a free web-plan does not mean unlimited free API calls. The API page currently advertises a free tier, but model rates and daily free access are account-dependent. For cost safety, adding `VENICE_API_KEY` alone does **not** activate Venice. Do not add `VENICE_API_ENABLED=true` until the Venice dashboard confirms that the selected API model and the intended request allowance are free for this account. This provider remains excluded from routing by default.

6. **One AI API Key** — [OneAI API keys](https://oneaiapikey.com/console/keys). Use the inference key shown by the console (typically starts with `sk-`) and save it as `ONEAIAPIKEY_API_KEY`. The router calls `https://api.oneaiapikey.com/v1/chat/completions` using `deepseek-deepseek-v4.1-flash:free`. The provider currently documents a shared daily free-lane allowance (100 requests per account per day) and one concurrent free request per account. A second simultaneous request can be rejected with `free_lane_busy`; the router cools that route and proceeds with the others. Do not set a paid model override.

## Provider order and request behavior

- **Normal mode:** UnoRouter → OpenRouter → AnonRouter → Openference → Venice (only when explicitly enabled) → One AI API Key. Only one provider receives a given attempt. A failed, rate-limited, unavailable, empty, or self-reported-unanswerable attempt is discarded before the next provider is tried.
- **Think mode:** all configured providers that are not in a known cooldown are queried in parallel. MahiCloud compares the candidate answers and asks an eligible provider to synthesize one best answer. If that synthesis attempt fails, another successful candidate's provider is tried as synthesizer. Only one final answer is shown.
- **Quota handling:** rate-limit and daily-quota cooldowns are stored in Supabase, not just in a warm function instance, so a daily limit does not cause every new request to hit the same exhausted route. Exact reset times are used when a provider returns them.
- **No paid fallback:** the configured model IDs are restricted to the named free routes. A provider key must never be configured with a paid model override for this integration.
- **No provider disclosure in the chat:** provider names, quota reasons, model IDs and backend errors are not emitted in user-facing status messages. After all eligible routes fail, the response says **Try again.**

## Optional existing features

| Feature | Secret | Notes |
|---|---|---|
| Live Voice | `GEMINI_API_KEY` | Only for the separate Gemini Live Voice endpoint |
| Owner controls | `MAHI_AI_ADMIN_PIN`, `MAHI_AI_ADMIN_SESSION_SECRET` | Only if owner-only admin controls are used |

Image generation is a separate feature and is not included in this six-provider text-chat pool.

## Deployment

Both Edge Functions were previously deployed to the target project. The new router source must be deployed to `mahi-ai-chat` after merge. The automatic GitHub Actions deploy still requires a Supabase Personal Access Token with Edge Functions read/write access in the repository secret `SUPABASE_ACCESS_TOKEN`:

https://github.com/mahimahfud-ui/Mahi-AI/settings/secrets/actions

Create or manage that deployment token here:

https://supabase.com/dashboard/account/tokens

The workflow's previous token received HTTP 403. This token is only for deployment; never use it as an AI provider key or place it in frontend files.
