const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");

const edge = fs.readFileSync(
  require.resolve("../supabase/functions/mahi-ai-chat/index.ts"),
  "utf8"
);
const setup = fs.readFileSync(require.resolve("../FREE_PROVIDER_SETUP.md"), "utf8");

test("the live allowlist contains exactly the six selected providers", () => {
  assert.match(edge, /const KNOWN_PROVIDERS = \["unorouter","openrouter","anonrouter","openference","venice","oneaiapikey"\]/);
  const configured = edge.slice(edge.indexOf("function providerIsConfigured"), edge.indexOf("type ProviderHealthSample"));
  for (const provider of ["unorouter","openrouter","anonrouter","openference","venice","oneaiapikey"]) {
    assert.ok(configured.includes('name === "' + provider + '"'), "missing provider " + provider);
  }
  for (const removed of ["aihorde","gemini","groq","cloudflare","shannon","deepseek","nvidia","mistral","anthropic","openai"]) {
    assert.ok(!configured.includes('name === "' + removed + '"'), "unexpected provider still configured: " + removed);
  }
  assert.match(edge, /const PUBLIC_MODEL_PROVIDERS: Record<string, string> = \{\}/);
});

test("all six providers use their server-side keys and OpenAI-compatible endpoints", () => {
  for (const secret of [
    "UNOROUTER_API_KEY","OPENROUTER_API_KEY","ANONROUTER_API_KEY",
    "OPENFERENCE_API_KEY","VENICE_API_KEY","ONEAIAPIKEY_API_KEY"
  ]) assert.ok(edge.includes(secret), "missing secret " + secret);
  for (const endpoint of [
    "https://api.unorouter.com/v1/chat/completions",
    "https://openrouter.ai/api/v1/chat/completions",
    "https://api.anonrouter.ai/v1/chat/completions",
    "https://api.openference.com/v1/chat/completions",
    "https://api.venice.ai/api/v1/chat/completions",
    "https://api.oneaiapikey.com/v1/chat/completions"
  ]) assert.ok(edge.includes(endpoint), "missing endpoint " + endpoint);
  assert.match(edge, /stream: true/);
  assert.match(setup, /ONEAIAPIKEY_API_KEY/);
});

test("the selected models remain on free-only routes", () => {
  assert.match(edge, /configured === "openrouter\/free" \|\| configured\.endsWith\(\":free\"\) \? configured : "openrouter\/free"/);
  assert.match(edge, /configured === "anonrouter\/free" \|\| configured\.endsWith\(\":free\"\) \? configured : "anonrouter\/free"/);
  assert.match(edge, /configured\.endsWith\(\":free\"\) \? configured : "glm-5\.3:free"/);
  assert.match(edge, /const allowed = \["DeepSeek-V4\.1-Flash-1017-Free"\]/);
  assert.match(edge, /deepseek-deepseek-v4\.1-flash:free/);
  assert.match(edge, /VENICE_API_ENABLED/);
  assert.doesNotMatch(edge, /VENICE_FREE_ACCESS_ENABLED/);
});

test("ordinary chat tries providers sequentially and does not stream an unaccepted draft", () => {
  assert.match(edge, /for \(let index = 0; index < available\.length; index\+\+\)/);
  assert.match(edge, /singleProviderSystem/);
  assert.match(edge, /MAHICLOUD_NO_RELIABLE_ANSWER/);
  assert.match(edge, /function allProvidersFailedMessage\(_prompt: string, _failures: string\[\] = \[\]\): string \{\s*return "Try again\.";\s*\}/);
  assert.match(edge, /message: index === 0[\s\S]*?"Preparing your answer…"[\s\S]*?"Checking the answer…"/);
  assert.doesNotMatch(edge, /Finding a model that can complete your request|Trying another model/);
});

test("quota cooldowns survive Edge Function isolate restarts", () => {
  assert.match(edge, /async function persistProviderCooldown/);
  assert.match(edge, /async function loadPersistedProviderCooldowns/);
  assert.match(edge, /mahi_ai_provider_cooldowns/);
  assert.match(edge, /daily_limit_free/);
  assert.match(edge, /resets_at/);
});

test("Think mode gathers every eligible provider in parallel and synthesizes a single answer", () => {
  const start = edge.indexOf("async function generateTaskModeAnswer(");
  const end = edge.indexOf("\nasync function streamChatResponse(", start);
  assert.ok(start >= 0 && end > start);
  const think = edge.slice(start, end);
  assert.match(think, /Promise\.all\(available\.map\(/);
  assert.match(think, /CANDIDATE ANSWER/);
  assert.match(think, /critically comparing the independent candidate answers/);
  assert.match(think, /for \(const candidate of candidates\)/);
  assert.match(think, /Think mode ·/);
  assert.doesNotMatch(think, /available\.length \+ " available AI providers/);
});

test("Venice stays off unless explicitly enabled, avoiding accidental metered API usage", () => {
  const configured = edge.slice(edge.indexOf("function providerIsConfigured"), edge.indexOf("type ProviderHealthSample"));
  assert.match(configured, /name === "venice"\) return flagEnabled\("VENICE_API_ENABLED"\)/);
  assert.match(setup, /Venice API usage is metered separately/);
});

test("admin disable-all settings cannot silently re-enable providers", () => {
  assert.match(edge, /Do not silently re-enable providers when the owner has disabled them all/);
  const prefs = edge.slice(edge.indexOf("function applyProviderPrefs"), edge.indexOf("function openRouterModel"));
  assert.doesNotMatch(prefs, /if \(!list\.length\) list = order/);
});
