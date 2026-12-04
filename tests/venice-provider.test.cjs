const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");

const edge = fs.readFileSync(
  require.resolve("../supabase/functions/mahi-ai-chat/index.ts"),
  "utf8"
);

test("Venice uses the selected OpenAI-compatible endpoint and a free-tier model", () => {
  assert.match(edge, /if \(name === "venice"\) return flagEnabled\("VENICE_FREE_ACCESS_ENABLED"\)/);
  assert.match(edge, /https:\/\/api\.venice\.ai\/api\/v1\/chat\/completions/);
  assert.match(edge, /deepseek-v4-1-flash-1017-uncensored/);
});

test("Venice can only enter fallback after owner opt-in, and is prioritized for uncensored text prompts", () => {
  assert.match(edge, /flagEnabled\("VENICE_FREE_ACCESS_ENABLED"\)/);
  assert.match(edge, /isPornRelatedPrompt\(prompt\) && !hasInlineAttachments/);
  assert.match(edge, /\? \["venice", "openrouter", "openference", "anonrouter", "unorouter", "aihorde"\]/);
});

test("the router does not use old paid providers as fallback", () => {
  const configured = edge.slice(edge.indexOf("function providerIsConfigured"), edge.indexOf("type ProviderHealthSample"));
  const order = edge.slice(edge.indexOf("function providerOrder"), edge.indexOf("function applyProviderPrefs"));
  assert.doesNotMatch(configured + order, /gemini|groq|cloudflare|shannon|deepseek|mistral|anthropic|openai/);
});

test("default OpenRouter uses the free router and existing usage protections remain enforced", () => {
  assert.match(edge, /: "openrouter\/free"/);
  assert.match(edge, /function isAllowedOrigin\(origin: string\): boolean/);
  assert.match(edge, /const MAX_BODY_BYTES = 8_000_000/);
  assert.match(edge, /const UNLIMITED_PER_USER_REQUEST_LIMIT = 2_147_483_647/);
  assert.match(edge, /async function reserveUsageRequest\(userId: string, requestId: string\): Promise<UsageReservation>/);
  assert.match(edge, /rest\("rpc\/mahi_ai_reserve_request"/);
});
