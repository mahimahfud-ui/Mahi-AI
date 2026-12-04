const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");

const edge = fs.readFileSync(require.resolve("../supabase/functions/mahi-ai-chat/index.ts"), "utf8");
const setup = fs.readFileSync(require.resolve("../FREE_PROVIDER_SETUP.md"), "utf8");

test("all seven requested server-side providers are enabled", () => {
  assert.match(edge, /const KNOWN_PROVIDERS = \["unorouter","openrouter","anonrouter","openference","venice","oneaiapikey","aihorde"\]/);
  const configured = edge.slice(edge.indexOf("function providerSecretConfigured"), edge.indexOf("type ProviderHealthSample"));
  for (const provider of ["unorouter","openrouter","anonrouter","openference","venice","oneaiapikey","aihorde"]) {
    assert.ok(configured.includes('name === "' + provider + '"'), "missing provider " + provider);
  }
  for (const removed of ["gemini","groq","cloudflare","shannon","deepseek","nvidia","mistral","anthropic","openai"]) {
    assert.ok(!configured.includes('name === "' + removed + '"'), "removed provider still configured: " + removed);
  }
  assert.match(edge, /if \(name === "aihorde"\) return true/);
});

test("every requested provider uses its private API key and correct OpenAI-compatible endpoint", () => {
  for (const secret of ["UNOROUTER_API_KEY","OPENROUTER_API_KEY","ANONROUTER_API_KEY","OPENFERENCE_API_KEY","VENICE_API_KEY","ONEAIAPIKEY_API_KEY","AI_HORDE_API_KEY"]) {
    assert.ok(edge.includes(secret), "missing secret " + secret);
  }
  for (const endpoint of [
    "https://api.unorouter.com/v1/chat/completions",
    "https://openrouter.ai/api/v1/chat/completions",
    "https://api.anonrouter.ai/v1/chat/completions",
    "https://api.openference.com/v1/chat/completions",
    "https://api.venice.ai/api/v1/chat/completions",
    "https://api.oneaiapikey.com/v1/chat/completions",
    "https://oai.aihorde.net/v1/chat/completions"
  ]) assert.ok(edge.includes(endpoint), "missing endpoint " + endpoint);
  assert.match(edge, /stream: true/);
  for (const page of [
    "https://unorouter.com/en/token",
    "https://openrouter.ai/workspaces/default/keys",
    "https://anonrouter.ai/home/api-keys",
    "https://openference.com/user/tokens",
    "https://venice.ai/settings/api?create_key=true",
    "https://oneaiapikey.com/console/keys",
    "https://aihorde.net/"
  ]) assert.ok(setup.includes(page), "missing provider key page " + page);
});

test("AI Horde uses live chat-worker discovery and does not impose a false kudos cap on anonymous/free fallback", () => {
  assert.match(edge, /function providerSecretConfigured/);
  assert.match(edge, /name === "aihorde"\) return configuredSecret\(\["AI_HORDE_API_KEY"\]\)/);
  assert.match(edge, /https:\/\/oai\.aihorde\.net\/v1\/models/);
  assert.match(edge, /https:\/\/oai\.aihorde\.net\/v1\/chat\/completions/);
  assert.match(edge, /envFirst\(selected\.keyNames\) \|\| "0000000000"/);
  assert.match(edge, /models: modelCandidates/);
  assert.match(edge, /max_tokens: maxTokens/);
  assert.match(edge, /name === "aihorde" \? 512/);
  assert.match(edge, /horde: \{ context_fit: "truncate_oldest" \}/);\n  assert.doesNotMatch(edge, /horde: \{[^}]*max_kudos:/);
  assert.match(edge, /api_key_present: providerSecretConfigured\(name\)/);
  assert.match(setup, /AI_HORDE_API_KEY/);
  assert.match(setup, /anonymous key/);
});

test("free model routes stay pinned to free IDs where the provider offers them", () => {
  assert.match(edge, /configured === "openrouter\/free" \|\| configured\.endsWith\(\":free\"\) \? configured : "openrouter\/free"/);
  assert.match(edge, /configured === "anonrouter\/free" \|\| configured\.endsWith\(\":free\"\) \? configured : "anonrouter\/free"/);
  assert.match(edge, /configured\.endsWith\(\":free\"\) \? configured : "glm-5\.3:free"/);
  assert.match(edge, /const allowed = \["DeepSeek-V4\.1-Flash-1017-Free"\]/);
  assert.match(edge, /"qwen-qwen3\.8-27b:free"/);
  assert.match(edge, /ONE_AI_FREE_MODELS/);
});

test("Venice is excluded unless its separately metered API route is explicitly enabled", () => {
  const configured = edge.slice(edge.indexOf("function providerSecretConfigured"), edge.indexOf("type ProviderHealthSample"));
  assert.match(configured, /name === "venice"\) return flagEnabled\("VENICE_API_ENABLED"\) && providerSecretConfigured\(name\)/);
  assert.match(edge, /if \(name === "venice" && !flagEnabled\("VENICE_API_ENABLED"\)\)/);
  assert.match(edge, /"deepseek-v4-1-flash-1017-uncensored"/);
  assert.match(setup, /Venice API usage is metered separately/);
});

test("normal mode tries providers sequentially and does not stream rejected drafts", () => {
  assert.match(edge, /for \(let index = 0; index < available\.length; index\+\+\)/);
  assert.match(edge, /const answerSystem = systemPrompt/);
  assert.match(edge, /MAHICLOUD_CANNOT_ANSWER/);
  assert.match(edge, /isProviderNonAnswer\(candidateText\)/);
  assert.match(edge, /Keep candidate drafts private until the answer is accepted/);
  assert.doesNotMatch(edge, /bestDraft/);
  assert.doesNotMatch(edge, /attemptStreamed/);
});

test("Think Mode checks each configured provider and synthesizes its independent answers", () => {
  const start = edge.indexOf("async function generateTaskModeAnswer");
  const end = edge.indexOf("async function streamChatResponse", start);
  const think = edge.slice(start, end);
  assert.match(think, /for \(let providerIndex = 0; providerIndex < available\.length; providerIndex\+\+\)/);
  assert.doesNotMatch(think, /Promise\.all/);
  assert.match(think, /CANDIDATE ANSWER/);
  assert.match(think, /FINAL SYNTHESIS/);
  assert.match(think, /for \(let synthesisIndex = 0; synthesisIndex < available\.length; synthesisIndex\+\+\)/);
  assert.match(think, /return null;/);
  assert.match(think, /Reviewing the answers and preparing one response/);
});

test("normal routing exhausts every configured provider, including cooldown routes, before final failure", () => {
  const order = edge.slice(edge.indexOf("function providerOrder("), edge.indexOf("function applyProviderPrefs("));
  const prefs = edge.slice(edge.indexOf("function applyProviderPrefs("), edge.indexOf("function openRouterModel("));
  assert.match(order, /includeCoolingDown = false/);
  assert.match(order, /const configured = preferred\.filter\(\(name\) => providerIsConfigured\(name\)\)/);
  assert.match(order, /if \(!includeCoolingDown\) return configured\.filter\(\(name\) => !providerIsCoolingDown\(name\)\)/);
  assert.match(order, /providerIsCoolingDown\(name\)/);
  assert.match(prefs, /Number\(a\.cooling\) - Number\(b\.cooling\)/);

  const routing = edge.slice(edge.indexOf("async function streamChatResponse"), edge.indexOf("return eventStreamResponse", edge.indexOf("async function streamChatResponse")));
  assert.match(routing, /providerOrder\(task, hasInlineAttachments, hasInlineImages, displayUserText, true\)/);
  assert.match(routing, /cooling_down_provider_count/);

  const main = edge.slice(edge.indexOf("async function streamChatResponse"), edge.indexOf("\nDeno.serve"));
  const attemptLoop = main.indexOf("for (let index = 0; index < available.length; index++)");
  const exhausted = main.indexOf("message: allProvidersFailedMessage");
  assert.ok(attemptLoop >= 0 && exhausted > attemptLoop, "final Try again is emitted after the provider loop");
  assert.match(main, /configured_provider_count: available\.length/);
  assert.equal(main.includes("if (remaining < 7000)"), false, "no time guard may skip the next provider");
});

test("Think Mode attempts every available route for candidates and synthesis before final failure", () => {
  const start = edge.indexOf("async function generateTaskModeAnswer");
  const end = edge.indexOf("function isProviderNonAnswer", start);
  const think = edge.slice(start, end);
  assert.match(think, /for \(let providerIndex = 0; providerIndex < available\.length; providerIndex\+\+\)/);
  assert.match(think, /for \(let synthesisIndex = 0; synthesisIndex < available\.length; synthesisIndex\+\+\)/);
  assert.doesNotMatch(think, /remaining <= synthesisReserveMs \+ 7000/);
  assert.match(think, /const candidateTimeoutMs = Math\.max\(1_000/);
  assert.match(think, /const synthesisTimeout = Math\.max\(1_000/);
  assert.match(think, /no_synthesis_route_completed/);
});

test("daily caps, retry-after, consent and concurrent-lane errors produce cooldowns", () => {
  assert.match(edge, /daily_usage_exceeded|daily_limit_free/);
  assert.match(edge, /free_lane_busy|too many concurrent/);
  assert.match(edge, /retryMatch/);
  assert.match(edge, /free_consent_required/);
  assert.match(edge, /providerCooldownUntilFromError\(reason, name\)/);
});

test("provider cooldowns persist beyond a warm Edge Function isolate", () => {
  assert.match(edge, /async function persistProviderCooldown/);
  assert.match(edge, /async function loadPersistedProviderCooldowns/);
  assert.match(edge, /async function clearPersistedProviderCooldown/);
  assert.match(edge, /mahi_ai_provider_cooldowns/);
  assert.match(edge, /await loadPersistedProviderCooldowns\(\)/);
});

test("provider failure messages stay generic and do not expose quota or provider details", () => {
  const start = edge.indexOf("function allProvidersFailedMessage");
  const end = edge.indexOf("\ntype TaskModeResult", start);
  const message = edge.slice(start, end);
  assert.match(message, /return "Try again/);
  const userFacingText = message.match(/return "([^"]+)"/)?.[1] || "";
  assert.equal(userFacingText, "Try again.");
  assert.doesNotMatch(userFacingText, /quota|credits|provider|API key|billing/i);
});
