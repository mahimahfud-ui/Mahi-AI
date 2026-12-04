# MahiCloud API provider setup

MahiCloud routes requests through every configured and admin-enabled provider in the restored Supabase project. Provider API keys stay server-side in **Supabase → Edge Functions → Secrets**; they are never sent to the browser or Render frontend.

## Restored Supabase project

- Project ref: `husydmiujigyonlxbuuj`
- API URL: `https://husydmiujigyonlxbuuj.supabase.co`
- Edge Function: `mahi-ai-chat`
- Secrets dashboard: https://supabase.com/dashboard/project/husydmiujigyonlxbuuj/settings/functions

Enable **Authentication → Sign In / Providers → Allow anonymous sign-ins** so guest sessions can be created. Configure Google OAuth callback and Site URL in this same project if Google sign-in is used.

## Provider registry

The router supports the union of provider names already present in the older project's admin configuration and the newer provider routes. Add each API key under the exact secret name. A provider only joins routing when its required key is present; Cloudflare also needs an account ID (or a token that can identify one account). AI Horde can use its official anonymous key when no personal key is set.

| Provider | Secret name(s) | Default model / endpoint |
|---|---|---|
| UnoRouter | `UNOROUTER_API_KEY` | `glm-5.3:free` |
| OpenRouter | `OPENROUTER_API_KEY` | `openrouter/free` |
| AnonRouter | `ANONROUTER_API_KEY` | `anonrouter/free` |
| Openference | `OPENFERENCE_API_KEY` | `DeepSeek-V4.1-Flash-1017-Free` |
| Venice AI | `VENICE_API_KEY` | `deepseek-v4-1-flash-1017-uncensored` |
| One AI API Key | `ONEAIAPIKEY_API_KEY` | `qwen-qwen3.8-27b:free` |
| Gemini | `GEMINI_API_KEY` or `GOOGLE_GEMINI_API_KEY` | `GEMINI_CHAT_MODEL` or `gemini-2.5-flash` |
| Groq | `GROQ_API_KEY` | `GROQ_MODEL` or `llama-3.3-70b-versatile` |
| NVIDIA NIM | `NVIDIA_API_KEY` or `NVIDIA_NIM_API_KEY` | `NVIDIA_MODEL` or `meta/llama-3.3-70b-instruct` |
| OpenAI | `OPENAI_API_KEY` | `OPENAI_MODEL` or `gpt-4.1-mini` |
| Mistral | `MISTRAL_API_KEY` | `MISTRAL_MODEL` or `mistral-small-latest` |
| Shannon AI | `SHANNON_API_KEY` | `SHANNON_MODEL` or `shannon-3-lite` |
| DeepSeek | `DEEPSEEK_API_KEY` | `DEEPSEEK_MODEL` or `deepseek-chat` |
| Anthropic | `ANTHROPIC_API_KEY` | `ANTHROPIC_MODEL` or `claude-3-5-haiku-latest` |
| Cloudflare Workers AI | `CLOUDFLARE_API_TOKEN` or `CLOUDFLARE_API_KEY`, plus `CLOUDFLARE_ACCOUNT_ID` | `CLOUDFLARE_MODEL` or `@cf/meta/llama-3.3-70b-instruct-fp8-fast` |
| AI Horde | `AI_HORDE_API_KEY` (optional) | online worker models discovered dynamically; anonymous fallback is available |

Optional model overrides are read only on the Edge Function: `UNOROUTER_MODEL`, `OPENROUTER_MODEL`, `ANONROUTER_MODEL`, `OPENFERENCE_MODEL`, `VENICE_MODEL`, `ONEAIAPIKEY_MODEL`, and the provider-specific model variables shown above.

## Provider endpoint compatibility

- UnoRouter, OpenRouter, AnonRouter, Openference, Venice, One AI API Key, Gemini OpenAI-compatible API, Groq, NVIDIA NIM, OpenAI, Mistral, Shannon, DeepSeek, and Cloudflare Workers AI use streaming OpenAI-compatible chat completions.
- Anthropic uses its native Messages streaming endpoint and is adapted to the same internal stream format.
- Provider credentials are read from Edge Function environment variables only. Never paste API keys into chat, GitHub source, Render environment variables, HTML, or `public/config.js`.
- Cloudflare account ID can be read from `CLOUDFLARE_ACCOUNT_ID` or discovered when the token has access to exactly one account. For multiple accounts, set the account ID explicitly.
- Venice is automatically eligible when `VENICE_API_KEY` exists. Its API is separately metered, so calls can incur charges. The user explicitly requested all configured providers to participate.
- OpenAI, Anthropic, NVIDIA, Mistral, DeepSeek, Groq, Gemini, Shannon, and Cloudflare may use paid quotas depending on the account and selected model. Review each provider's pricing and model availability.

## Provider key sources

- [UnoRouter Tokens](https://unorouter.com/en/token)
- [OpenRouter API keys](https://openrouter.ai/workspaces/default/keys)
- [AnonRouter API keys](https://anonrouter.ai/home/api-keys)
- [Openference tokens](https://openference.com/user/tokens)
- [Venice API keys](https://venice.ai/settings/api?create_key=true)
- [One AI API Key](https://oneaiapikey.com/console/keys)
- [Gemini API keys](https://aistudio.google.com/app/apikey)
- [Groq API keys](https://console.groq.com/keys)
- [NVIDIA API keys](https://build.nvidia.com/)
- [OpenAI API keys](https://platform.openai.com/api-keys)
- [Mistral API keys](https://console.mistral.ai/api-keys/)
- [Shannon API docs](https://shannon-ai.com/docs/api/authentication)
- [DeepSeek API keys](https://platform.deepseek.com/api_keys)
- [Anthropic API keys](https://console.anthropic.com/settings/keys)
- [Cloudflare Workers AI docs](https://developers.cloudflare.com/workers-ai/configuration/open-ai-compatibility/)
- [AI Horde](https://aihorde.net/)

## Routing behaviour

- **Normal mode:** tries one eligible provider at a time. A failed, timed-out, empty, incomplete, or non-answer draft is discarded before trying the next configured provider.
- **Think mode:** asks every configured and admin-enabled provider for an independent answer, one after another, within the Edge Function's bounded request budget. It compares the returned candidates, rejects unsupported claims and contradictions, and asks an eligible provider to synthesize one final answer. If synthesis fails, it tries another eligible route.
- **Cooldowns:** rate-limit, daily-limit, and temporary failures are stored in the service-role-only `mahi_ai_provider_cooldowns` table. Cooling-down routes are tried after healthy routes rather than silently disappearing from Think Mode.
- **Privacy:** provider names, model names, quota details, backend errors, and partial drafts stay out of the chat UI. If no route can finish the request, the user sees only **Try again.**

## Runtime verification

The owner-only Admin Settings runtime response exposes a boolean `api_key_present` and `configured` value for each provider without exposing the key itself. Use it to verify which of these secrets actually exist in the restored project. A code route cannot use a missing key, and a configured key does not guarantee that the upstream account has quota or access to the chosen model.

## GitHub Actions deployment

Automatic Edge Function deployments target `husydmiujigyonlxbuuj` and require the repository Actions secret `SUPABASE_ACCESS_TOKEN`:

https://github.com/mahimahfud-ui/Mahi-AI/settings/secrets/actions

Create a Supabase Personal Access Token with permission to deploy Edge Functions to the restored project. Do not store provider API keys in GitHub Actions.
