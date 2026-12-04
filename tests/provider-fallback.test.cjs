const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");

const edge = fs.readFileSync(require.resolve("../supabase/functions/mahi-ai-chat/index.ts"), "utf8");

test("only the six requested server-side providers are enabled", () => {
  assert.match(edge, /const KNOWN_PROVIDERS = \["unorouter","openrouter","anonrouter","openference","venice","oneaiapikey"\]/);
  const configured = edge.slice(edge.indexOf("function providerIsConfigured"), edge.indexOf("type ProviderHealthSample"));
  for (const provider of ["unorouter","openrouter","anonrouter","openference","venice","oneaiapikey"]) {
    assert.ok(configured.includes('name === "' + provider + '"'), "missing provider " + provider);
  }
  for (const removed of ["aihorde","gemini","groq","cloudflare","shannon","deepseek","nvidia","mistral","anthropic","openai"]) {
    assert.ok(!configured.includes('name === "' + removed + '"'), "removed provider still configured: " + removed);
  }
});

test("every requested provider uses its private API key and correct OpenAI-compatible endpoint", () => {
  for (const secret of ["UNOROUTER_API_KEY","OPENROUTER_API_KEY","ANONROUTER_API_KEY","OPENFERENCE_API_KEY","VENICE_API_KEY","ONEAIAPIKEY_API_KEY"]) {
    assert.ok(edge.includes(secret), "missing secret " + secret);
  }
  for (const endpoint of [
    "https://api.unorouter.com/v1/chat/completions",
    "https://openrouter.ai/api/v1/chat/completions",
    "https://api.anonrouter.ai/v1/chat/completions",
    "https://api.openference.com/v1/chat/completions",
    "https://api.venice.ai/api/v1/chat/completions",
    "https://api.oneaiapikey.com/v1/chat/completions"
  ]) assert.ok(edge.includes(endpoint), "missing endpoint " + endpoint);
  assert.match(edge, /stream: true/);
});

test("free model routes stay pinned to free IDs where the provider offers them", () => {
  assert.match(edge, /configured === "openrouter\/free" \|\| configured\.endsWith\(":free"\) \? configured : "openrouter\/free"/);
  assert.match(edge, /configured === "anonrouter\/free" \|\| configured\.endsWith\(":free"\) \? configured : "anonrouter\/free"/);
  assert.match(edge, /configured\.endsWith\(":free"\) \? configured : "agnes-2\.0-flash:free"/);
  assert.match(edge, /const allowed = \["DeepSeek-V4\.1-Flash-1017-Free"\]/);
  assert.match(edge, /"qwen-qwen3\.8-27b:free"/);
  assert.match(edge, /ONE_AI_FREE_MODELS/);
});

test("Venice is available only when its API key exists, without a false free-tier gate", () => {
  const configured = edge.slice(edge.indexOf("function providerIsConfigured"), edge.indexOf("type ProviderHealthSample"));
  assert.match(configured, /name === "venice"\) return configuredSecret\(\["VENICE_API_KEY"\]\)/);
  assert.doesNotMatch(edge, /VENICE_FREE_ACCESS_ENABLED/);
  assert.match(edge, /"venice-uncensored"/);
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

test("Think Mode checks configured providers sequentially, then synthesizes their independent answers", () => {
  const start = edge.indexOf("async function generateTaskModeAnswer");
  const end = edge.indexOf("async function streamChatResponse", start);
  const think = edge.slice(start, end);
  assert.match(think, /for \(const provider of available\)/);
  assert.doesNotMatch(think, /Promise\.all/);
  assert.match(think, /CANDIDATE ANSWER/);
  assert.match(think, /FINAL SYNTHESIS/);
  assert.match(think, /Reviewing the answers and preparing one response/);
});

test("daily caps and temporary capacity errors trigger a provider cooldown", () => {
  assert.match(edge, /daily_usage_exceeded|daily_limit_free/);
  assert.match(edge, /free_lane_busy|too many concurrent/);
  assert.match(edge, /providerCooldownMs\(reason, name\)/);
});

test("provider failure messages stay generic and do not expose quotas or provider details", () => {
  const start = edge.indexOf("function allProvidersFailedMessage");
  const end = edge.indexOf("\ntype TaskModeResult", start);
  const message = edge.slice(start, end);
  assert.match(message, /আবার চেষ্টা করো/);
  assert.match(message, /Please try again/);
  assert.doesNotMatch(message, /"[^"]*(?:quota|credits|provider|API key|billing)[^"]*"/i);
});
