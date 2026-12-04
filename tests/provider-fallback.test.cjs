const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");

const edge = fs.readFileSync(
  require.resolve("../supabase/functions/mahi-ai-chat/index.ts"),
  "utf8"
);

test("only the selected server-side free providers are in the active allowlist", () => {
  assert.match(edge, /const KNOWN_PROVIDERS = \["openrouter","openference","anonrouter","unorouter","aihorde","venice"\]/);
  const configured = edge.slice(edge.indexOf("function providerIsConfigured"), edge.indexOf("type ProviderHealthSample"));
  for (const provider of ["openrouter","openference","anonrouter","unorouter","aihorde","venice"]) {
    assert.ok(configured.includes('name === "' + provider + '"'), "missing provider " + provider);
  }
  for (const legacy of ["gemini","groq","cloudflare","shannon","deepseek","nvidia","mistral","anthropic","openai"]) {
    assert.ok(!configured.includes('name === "' + legacy + '"'), "legacy provider still configured: " + legacy);
  }
  assert.match(edge, /const PUBLIC_MODEL_PROVIDERS: Record<string, string> = \{\}/);
});

test("each provider uses its intended server key and OpenAI-compatible endpoint", () => {
  for (const secret of ["OPENROUTER_API_KEY","OPENFERENCE_API_KEY","ANONROUTER_API_KEY","UNOROUTER_API_KEY","AI_HORDE_API_KEY","VENICE_API_KEY"]) {
    assert.ok(edge.includes(secret), "missing secret " + secret);
  }
  for (const endpoint of [
    "https://openrouter.ai/api/v1/chat/completions",
    "https://api.openference.com/v1/chat/completions",
    "https://api.anonrouter.ai/v1/chat/completions",
    "https://api.unorouter.com/v1/chat/completions",
    "https://oai.aihorde.net/v1/chat/completions",
    "https://api.venice.ai/api/v1/chat/completions"
  ]) assert.ok(edge.includes(endpoint), "missing endpoint " + endpoint);
  assert.match(edge, /stream: true/);
});

test("model overrides cannot switch the shared free routers to paid models", () => {
  assert.match(edge, /configured === "openrouter\/free" \|\| configured\.endsWith\(":free"\) \? configured : "openrouter\/free"/);
  assert.match(edge, /configured === "anonrouter\/free" \|\| configured\.endsWith\(":free"\) \? configured : "anonrouter\/free"/);
  assert.match(edge, /configured\.endsWith\(":free"\) \? configured : "agnes-2\.0-flash:free"/);
  assert.match(edge, /const allowed = \["DeepSeek-V4\.1-Flash-1017-Free"\]/);
});

test("AI Horde discovers a model that currently has an online chat worker", () => {
  assert.match(edge, /https:\/\/oai\.aihorde\.net\/v1\/models/);
  assert.match(edge, /AI Horde currently has no online chat model/);
});

test("Venice must be explicitly enabled after free-tier eligibility is confirmed", () => {
  assert.match(edge, /flagEnabled\("VENICE_FREE_ACCESS_ENABLED"\)/);
  assert.match(edge, /Venice is disabled until free API access is confirmed/);
});

test("administrative disable-all settings do not silently re-enable a provider", () => {
  assert.match(edge, /Do not silently re-enable providers when the owner has disabled them all/);
  const prefs = edge.slice(edge.indexOf("function applyProviderPrefs"), edge.indexOf("function openRouterModel"));
  assert.doesNotMatch(prefs, /if \(!list\.length\) list = order/);
});

test("ordinary chat failover is bounded while research and attachments receive longer attempts", () => {
  assert.ok(edge.includes('const taskNeedsLongToolExecution = task === "web_research" || task === "code_execution" || hasInlineAttachments;'));
  assert.ok(edge.includes("const maxAttemptMs = taskNeedsLongToolExecution ? 24000 : index === 0 ? 11000 : 8500;"));
  assert.ok(edge.includes("const providerBudget = Math.max(5000, Math.min(maxAttemptMs, remaining - 6000));"));
});
