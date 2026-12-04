const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");

const edge = fs.readFileSync(require.resolve("../supabase/functions/mahi-ai-chat/index.ts"), "utf8");
const setup = fs.readFileSync(require.resolve("../FREE_PROVIDER_SETUP.md"), "utf8");

test("Venice uses its official OpenAI-compatible endpoint and configured API key", () => {
  assert.match(edge, /name === "venice"\) return configuredSecret\(\["VENICE_API_KEY"\]\)/);
  assert.match(edge, /https:\/\/api\.venice\.ai\/api\/v1\/chat\/completions/);
  assert.match(edge, /deepseek-v4-1-flash-1017-uncensored/);
  assert.doesNotMatch(edge, /VENICE_API_ENABLED/);
});

test("Venice participates whenever its secret exists and its metered status is documented", () => {
  assert.match(edge, /const preferred = \["venice"/);
  assert.match(setup, /Venice is automatically eligible when `VENICE_API_KEY` exists/);
  assert.match(setup, /separately metered/);
});

test("Venice is included for every prompt when configured", () => {
  const order = edge.slice(edge.indexOf("function providerOrder"), edge.indexOf("function applyProviderPrefs"));
  assert.match(order, /providerIsConfigured\(name\)/);
  assert.match(order, /"venice"/);
});
