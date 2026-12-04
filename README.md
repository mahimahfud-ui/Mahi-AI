# MahiCloud

MahiCloud is a dark, responsive multilingual chat app with task-aware provider routing, whole-response failover, and Supabase-backed guest sessions and conversation history.

The public-facing product name is **MahiCloud**. The existing GitHub repository name and Supabase Edge Function slug remain unchanged as technical identifiers to preserve links and deployment.

## Chat features

- Streaming replies with a stop-generation control, per-message copy/share, browser-local helpful/not-helpful feedback, edit-and-replace, and regenerate.
- Search chat titles and message contents, rename or delete a chat, branch from an earlier assistant response into a separate conversation, and export the current conversation as Markdown or JSON.
- **Answer Lab:** inspect any assistant answer with current-source claim verification, red-team challenge, decision maps with assumption sensitivity, execution plans, and adaptive teach-back. Save selected insights through the existing per-user memory controls.
- **Mahi Capsules:** export a conversation as a portable `.mahi-capsule` file and resume it on another device as a new project context. Imports are schema/size validated and require confirmation; exports require a privacy confirmation because they contain conversation text.
- Temporary chats stay out of saved conversation history and long-term memory; they remain only in the open browser session until you leave or start another chat.
- Prompt Library: searchable built-in starter prompts plus up to 100 active custom prompts with categories, favorites, editing, deletion, copy, and one-click insertion. Custom prompts sync across devices after Google sign-in; guest prompts stay local. Sync uses a per-user RLS-protected table and soft-delete timestamps so deletions propagate safely.
- Draft recovery: unsent composer text is saved per conversation in the current browser tab for up to 24 hours and restored when revisiting that chat. Temporary chats and attachments are not persisted; reattach files after restoring a text draft.
- Chat folders and tags: group conversations by a user-named folder, filter the sidebar by folder, and add up to 8 tags per conversation. Folder/tag metadata is stored with the conversation and follows the signed-in account across devices.
- Voice Conversation Mode: hands-free browser speech recognition sends the spoken turn and reads the assistant reply aloud, then listens again. It requires microphone permission plus browser SpeechRecognition and SpeechSynthesis support; press Talk again or Esc to stop.
- Persistent Workspace: private text/code files, structured editable memory with version history, and resumable tasks with forkable branches and checkpoints.

## Google sign-in and account persistence

MahiCloud starts new visitors in a private Supabase anonymous workspace. The **Continue with Google** action in the sidebar Account dialog converts that workspace into a permanent Google-linked account using Supabase Auth identity linking. This preserves the existing Supabase user ID, so the existing RLS-owned conversations, messages, attachments, and memory remain associated with the same account. Returning on another device with the same Google account restores the same cloud history.

### One-time Google provider setup

1. In [Google Cloud Auth Clients](https://console.cloud.google.com/auth/clients), create an OAuth Client ID with application type **Web application**.
2. Add this Authorized JavaScript origin: `https://mahi-ai-kdm2.onrender.com`.
3. Add this Authorized redirect URI in Google Cloud:
   `https://shwqsljicmhflnvjqjah.supabase.co/auth/v1/callback`
4. In [Supabase Google Provider settings](https://supabase.com/dashboard/project/shwqsljicmhflnvjqjah/auth/providers?provider=Google), enable Google and paste the Google Client ID and Client Secret. Save them in Supabase only; never put the Client Secret in GitHub or browser code.
5. In Supabase Authentication security settings, enable **manual identity linking**. Supabase requires this for converting an anonymous user to a permanent OAuth-linked user.
6. In [Supabase URL Configuration](https://supabase.com/dashboard/project/shwqsljicmhflnvjqjah/auth/url-configuration), keep the Site URL as `https://mahi-ai-kdm2.onrender.com` and add `https://mahi-ai-kdm2.onrender.com/**` to the Redirect URLs allow list. For local development, also add `http://localhost:3000/**` and `http://127.0.0.1:3000/**` only while needed.

The Supabase Google callback URL is the Google OAuth redirect URI. The MahiCloud Render URL is the post-auth redirect destination. These are two different URLs and both must be configured in their respective consoles.

### Sign-in behavior and history safety

- **Continue with Google** is the recommended action for a guest workspace. It links Google to the current Supabase user, preserving the same user ID and therefore the user's existing conversations and memory.
- **Sign in to an existing Google account** switches to an already-created Google account. A separate guest workspace is not silently merged into that account. Export conversations as Mahi Capsules before switching, then import the project context after signing in where needed.
- Signing out does not delete server-side conversations. Sign in again with the same Google account to restore them.
- Google provider credentials and manual identity linking must be configured in Supabase before the OAuth flow can complete.

- Existing capabilities remain available: responsive dark UI, multilingual chats, authenticated history, attachments, voice input/read-aloud, web research and source links, image generation where explicitly enabled, code execution/live previews, public API discovery, and per-user memory controls.

## Architecture

- Frontend: static HTML/CSS/JavaScript in `public/`.
- Authentication and data: Supabase Auth guest sessions and Postgres tables with Row Level Security.
- AI backend: Supabase Edge Function `mahi-ai-chat`. Provider selection happens on the server; the UI never receives the provider name or API key.
- Providers supported by the server-side chat router: UnoRouter, OpenRouter, AnonRouter, Openference, Venice AI (explicit owner opt-in), and One AI API Key. Keys remain in Supabase Edge Function secrets and never reach the browser. Normal mode tries one provider at a time; Think mode compares all eligible providers and synthesizes one answer. The previous Gemini, Groq, AI Horde, Cloudflare AI, Shannon, direct DeepSeek, NVIDIA, Mistral, OpenAI, and Anthropic chat routes are not in this provider pool.
- Hosting: Node 18+; `npm start` serves the frontend. `render.yaml` configures Render to deploy commits on `main`.

## Supabase setup

The database schema is in `supabase/migrations/20261204151258_mahi_ai_core_schema.sql`. It has already been applied to the connected Supabase project as the migration `mahi_ai_core_schema`.

1. Open the [Supabase project](https://supabase.com/dashboard/project/shwqsljicmhflnvjqjah).
2. In **Authentication → Sign In / Providers**, enable **Anonymous Sign-Ins**. Guest chats are tied to the browser session; clearing site data or changing devices loses access to that guest account.
3. Open **Edge Functions → Secrets** and add provider keys. Keys must be added there, not to GitHub or `public/config.js`.

Use the exact secret names, provider links, model IDs, free-tier conditions, and Venice opt-in safety gate in [FREE_PROVIDER_SETUP.md](FREE_PROVIDER_SETUP.md). Add provider keys under the Supabase project's **Project Settings → Edge Functions → Secrets**. Do not add API keys to the frontend, Render environment, or GitHub source.

The chat router uses only free-model identifiers:
- UnoRouter: `glm-5.3:free`.
- OpenRouter: `openrouter/free`.
- AnonRouter: `anonrouter/free`; the account must enable Free Models / Anonymous routing.
- Openference: `DeepSeek-V4.1-Flash-1017-Free`; streaming is mandatory and the current offer ends December 31, 2026 UTC.
- Venice AI: `deepseek-v4-1-flash-1017-uncensored`; API use is separately metered and the route stays disabled until explicitly enabled by the owner.
- One AI API Key: `deepseek-deepseek-v4.1-flash:free`.

Puter is a separate browser-side user-authorized integration, not a shared server API-key provider. It is documented separately and is not part of the automatic server fallback. Free tiers can have rate limits, daily caps, shared queues, eligibility requirements, or changing model catalogs; the application never falls back to a paid model automatically.

Image generation remains a separate optional feature and may have different pricing. It is disabled by default; enable a paid image route only after reviewing that provider's pricing and account limits.

## Friendly conversation style and owner profile

MahiCloud uses a warm, relaxed, direct conversational voice inspired by Mahi's informal Bangla/Banglish style. It mirrors the user's language, script, rhythm, and level of formality instead of sounding like generic corporate AI copy. It avoids canned openings, repetitive disclaimers, and forced emojis; serious and technical answers stay accurate and clear. MahiCloud does not claim that Mahi personally typed a generated reply, and answers honestly if asked who the user is chatting with.

The public profile identifies Mahi Mahfud (@mahimahfud) as the founder and owner of the MahiCloud assistant. When responding to insults or negative factual claims about the owner, MahiCloud should be confident, fact-based, and assertive but civil: correct unsupported or false claims using known public facts and project information, distinguish opinion from verifiable fact, acknowledge fair criticism when warranted, and never invent evidence, achievements, or personal details or answer with harassment.

For the Abu Bokor alias, the app has an owner-provided mapping to Risky Saif (@risk_taker_saif) and can share [the supplied Instagram profile](https://www.instagram.com/risk_taker_saif/). The mapping is contextual rather than independently verified; the assistant must not present derogatory labels or unverified family, relationship, or biographical claims as facts.

## Persistent Workspace and Task Continuity

Open **Workspace** from the sidebar to use a private, server-backed workspace for text, Markdown, code, JSON, SQL, plans, and project notes. Files can be created, edited, soft-deleted, restored from version history, and individually marked **Allow MahiCloud to use this file in relevant chats**. AI indexing is disabled automatically for sensitive-looking file paths and common private-key/token patterns. The workspace currently allows up to 200 active files, 256 KB per file, and 5 MB of active text content per account; it is not a binary-file or general-purpose cloud-drive replacement. File version history retains the newest 20 revisions per file.

Workspace file records and their version snapshots are stored in Supabase Postgres. RLS policies bind every row to its owning Supabase user ID. The Edge Function validates the caller's session and repeats the owner ID filter on every workspace operation. The service-role key is never sent to the browser.

## Structured long-term memory

The **Memory** tab in Workspace exposes the exact memory entries MahiCloud can use: category, title, content, structured JSON data, tags, confidence, source, revision, and update time. Users can create, edit, archive, delete, inspect version history, and restore an older revision. Existing legacy notes are imported into this editable format.

MahiCloud now builds memory context from those structured, versioned entries only. It no longer treats recent chat excerpts as long-term memory. The model is instructed to say a fact is not in saved memory when no matching entry exists, rather than claiming to remember it. Stable facts and preferences may still be detected automatically, and the user can explicitly save a note with `Remember that I prefer Banglish answers`. Passwords, API keys, tokens, private keys, and selected sensitive personal details are rejected from memory storage.

Memory storage is capped at 200 active entries per account. MahiCloud injects at most the 40 most recently updated entries per request, and each entry keeps its newest 20 revisions. Users can control memory in chat:
- `Forget everything you remember` — permanently clear saved memory entries and disable memory.
- `Turn memory off` — stop injecting structured memory; saved entries remain available to edit.
- `Turn memory on` or `Remember my chats` — enable structured memory context again.

## Resumable tasks and parallel branches

The **Tasks** tab stores task objectives, a JSON state document, progress summary, branch lineage, checkpoints, and a branch-specific event timeline. Each account can keep up to 25 unarchived tasks and 5 unarchived branches per task. Chat turns are appended to the selected task branch when **Use in chats** is enabled; each branch keeps its latest 30 task events and 20 checkpoint revisions. A task can be paused, resumed, or archived; **Fork branch** starts an independent track from the selected branch's current checkpoint. To resume a task, select the intended branch and keep **Use in chats** enabled; MahiCloud receives that saved state and recent task events rather than guessing where the work stopped.

Temporary chats intentionally do not write Workspace files or task events. Guest workspace data remains tied to that guest Supabase user ID and browser session. Link the guest to Google with **Continue with Google** to keep the same user ID and access the same workspace, memories, and tasks on another device.

## Attachments and media routing

- The composer accepts up to 5 files per message, any file type, up to 15 MB per file and 20 MB total.
- Attachments are uploaded to a private Supabase Storage bucket and are scoped to the authenticated guest user by Storage RLS.
- Text and common source/code files are read as UTF-8 and included as prompt context. DOCX, XLSX/XLS/ODS, PPTX/ODP/ODT, and ZIP archives have best-effort client-side text extraction using on-demand browser libraries.
- Images, PDFs, audio, and video (inline media total up to 12 MB) route to Gemini multimodal input. Any file type can be selected and uploaded, but unsupported binary types may only pass their name/type unless their contents can be extracted.
- Requests to generate or edit an image are disabled by default to prevent accidental paid API calls. Set `ENABLE_PAID_IMAGE_GENERATION=true` in Supabase Edge Function Secrets only when you accept possible charges. The route tries Gemini, then Grok, then OpenAI for configured keys. Set `OPENAI_IMAGE_MODEL` or `XAI_IMAGE_MODEL` to override the respective model. Generated images are stored privately and shown through expiring signed links.
- Google's Gemini 3.1 Flash Image API model has no free tier. Image generation still depends on provider account access, model availability, quota, and billing status.
- API roles: normal chat tries the six selected free-only routes sequentially and withholds a draft until it is accepted. Think mode asks all eligible non-cooled routes in parallel, compares their answers, then produces a single synthesized response. Image generation is separate and may have different pricing. Image attachments are passed only to routes configured to accept image inputs.

## Deploy the Edge Function

The function source is `supabase/functions/mahi-ai-chat/index.ts`; it is deployed with JWT verification enabled. The deployed function name is `mahi-ai-chat`.

If deploying from the CLI instead of the integrated Supabase connection:
```sh
supabase functions deploy mahi-ai-chat
```

## Run locally

Install Node.js 18 or newer, then:
```sh
npm start
```
Open http://localhost:3000. The public Supabase URL and publishable key are in `public/config.js`; publishable keys are intended for browser use when RLS is configured. Never place a Supabase secret/service-role key or AI-provider API key in the browser.

## Render

The root `render.yaml` targets the `main` branch and sets auto-deploy to commit. Render account quota previously prevented creating a new service, so a service must be created/applied in the Render Dashboard when the account allows it. The existing unrelated Render service was not modified.

## Free-tier notes

The router is best-effort: it buffers each provider response and fails over on errors, timeouts, empty output, truncation, or an explicit no-reliable-answer handoff. Normal chat never shows a partial draft from a provider that fails. Think mode compares candidates and retries synthesis with another successful route if needed. Provider cooldowns, including daily quota reset times, persist in Supabase. All text-chat model overrides must remain on the documented free routes; Venice stays disabled unless the owner explicitly enables its separately metered API route.

## Security

- Conversation reads and deletes are scoped to `auth.uid()` through RLS.
- The Edge Function verifies the caller's Supabase JWT and reserves requests atomically in Postgres before attachment processing. Defaults are 10 requests per guest user per rolling minute and 200 per rolling 24 hours.
- Configure `MAHI_AI_RATE_LIMIT_PER_MINUTE` (1–120) and `MAHI_AI_RATE_LIMIT_PER_DAY` (1–5000) in Supabase Edge Function secrets to adjust the limits.
- For a fresh project, apply both `supabase/migrations/20261024110000_production_hardening.sql` and then `supabase/migrations/20261024130000_mahi_ai_usage_observability.sql` in the Supabase SQL Editor before deploying the updated Edge Function. The second migration adds request IDs, duration, input/output character counts, attachment counts, and updates the service-role-only reservation RPC signature.
- The RPC can only be executed by `service_role`; `anon` and `authenticated` have no execute grant. Usage rows store request metadata and provider status, not raw prompt/answer contents. JSON logs use a request ID to correlate request start, provider attempts, completion, failure, rate limiting, and client cancellation.
- CORS does not use a wildcard: it allows this app's HTTPS Render hosts matching `mahi-ai*.onrender.com`, HTTP(S) localhost/127.0.0.1/IPv6-loopback on any port, and the explicit defaults. For a custom frontend domain, set `MAHI_AI_ALLOWED_ORIGINS` to a comma-separated list of exact origins, including scheme and optional port, without paths or trailing slashes. These custom origins extend (rather than replace) the defaults.
- Rejected origins receive only a safe error response with their origin echoed for CORS visibility; every non-preflight request from a rejected origin still stops with `403 Origin not allowed` before authentication or database work. The frontend distinguishes offline, CORS/origin rejection, and likely function reachability problems.
- Provider keys remain in Supabase Edge Function secrets and must never be placed in GitHub or browser files.
- Provider health samples are isolate-local, while provider cooldown timestamps are persisted in the service-role-only Supabase table `mahi_ai_provider_cooldowns`. This prevents cold-started Edge Function instances from repeatedly trying a provider whose daily free quota is exhausted.
- This rate limit is per guest-user ID, not a complete anti-abuse system: anonymous sessions can be recreated. Add a trusted gateway/IP-level limit or require verified accounts before treating it as a hard quota.
- Guest accounts do not carry across browsers or devices unless users later link a sign-in identity.

### Banglish image generation
Image intents recognize English, Bangla and Banglish requests (for example `bongobondhur image genarate koro`) and route them to image generation. The image prompt is normalized to avoid an unwanted code/tutorial answer. For cost safety, image generation is disabled by default; after setting `ENABLE_PAID_IMAGE_GENERATION=true`, the provider order is Gemini → Grok Imagine → OpenAI for configured keys. Set `XAI_API_KEY` in Supabase Edge Function secrets to enable Grok.


## Accuracy and limitations

The assistant uses an accuracy-first instruction and, when another eligible non-paid provider is available, a second-pass reviewer. The reviewer tries alternate providers after request errors and applies a correction only when it returns a valid structured decision; timeout or invalid output retains the original draft. The router can request Gemini's built-in Google Search grounding, URL Context, and sandboxed code execution for eligible prompts when the selected model/account supports those tools; web-research tasks can also use OpenRouter's server-side web search and fetch tools as a fallback. Other providers do not automatically inherit every tool, so a fallback answer must not claim live verification or code execution unless retrieval/execution actually occurred. These features depend on model availability, quota, and applicable usage charges and do not guarantee error-free output.


## Automatic public API tools

MahiCloud can enrich eligible requests with server-side public API data without asking the user to connect an account or paste an API key. Built-in adapters cover Open-Meteo live weather, daily ExchangeRate-API currency rates, Nager.Date public holidays, Open Library book search, Wikipedia reference search, and catalogue discovery from the same community-maintained `public-apis` README used by the in-app Public API Library. Catalogue results are limited to entries marked no-auth and HTTPS.

Only fixed HTTPS hosts in the server-side allowlist are callable. The community catalogue is used for discovery, not to execute arbitrary third-party endpoints. A directory entry is not proof that an API is healthy, free, suitable, or permissionless; verify provider documentation, pricing, terms, and rate limits before relying on it. Results are cached briefly and passed to the model as untrusted reference data with source links. If a public endpoint is slow, unavailable, unsupported, or does not match the request, MahiCloud falls back to its existing response/research path. These integrations do not guarantee error-free or always-current answers.

## Live web research

MahiCloud detects current/latest/news/price queries, explicit online research, source links, references, resources, and common Bangla/Banglish equivalents. With no inline media attachment, Gemini is preferred for native Google Search grounding; public HTTPS URLs additionally enable Gemini URL Context. Retrieved URL-context metadata and grounding metadata are collected into a **Sources** list where the provider returns them.

If Gemini is unavailable for a resource request, the OpenRouter fallback receives its server-side `openrouter:web_search` and `openrouter:web_fetch` tools. These execute inside OpenRouter, so MahiCloud does not need a browser-side search loop. Resource tools are enabled only for web-research tasks and stop after two server-tool steps. Search-engine usage may incur extra charges depending on the engine/provider and account terms; free-model routing does not mean web search is unlimited or always free. URL fetching and search results depend on engine settings, site availability, model support, quota, and applicable terms.

Ordinary questions do not trigger web search. If no configured retrieval-capable provider successfully retrieves sources, the assistant must not claim it verified facts live or invent citations. URLs requiring login, paywalled/private pages, and unsupported pages may not be retrievable.

## Advanced retrieval and computation tools

- Current/latest/news/source requests enable Gemini Google Search grounding when no inline attachment is being analyzed; grounded citations are collected from Gemini response metadata and appended as source links.
- Prompts containing public `https://` URLs enable Gemini URL Context so it can read supported public pages and PDFs. URLs requiring login, paywalled content, private-network URLs, and some media/document types may not be retrievable.
- Explicit arithmetic, numerical, statistics, or execution requests may enable Gemini's sandboxed Python code-execution tool. Requests to write a script remain code-generation tasks unless the user asks to run/test it.
- These built-in tools depend on the selected Gemini model, API access, quota, and service terms. When retrieval is not available, the assistant must not claim a live search or execution occurred.
