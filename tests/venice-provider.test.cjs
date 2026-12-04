const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");

const edge = fs.readFileSync(require.resolve("../supabase/functions/mahi-ai-chat/index.ts"), "utf8");
const setup = fs.readFileSync(require.resolve("../FREE_PROVIDER_SETUP.md"), "utf8");

test("Venice uses its requested API key and OpenAI-compatible endpoint", () => {
  assert.match(edge, /name === "venice"\) return configuredSecret\(\["VENICE_API_KEY"\]\)/);
  assert.match(edge, /https:\/\/api\.venice\.ai\/api\/v1\/chat\/completions/);
  assert.match(edge, /"venice-uncensored"/);
  assert.doesNotMatch(edge, /VENICE_FREE_ACCESS_ENABLED/);
});

test("Venice is preferred for adult-sensitive requests but remains an explicit metered provider", () => {
  const order = edge.slice(edge.indexOf("function providerOrder"), edge.indexOf("function applyProviderPrefs"));
  assert.match(order, /isPornRelatedPrompt\(prompt\)/);
  assert.match(order, /\["venice", "unorouter", "openrouter"/);
  assert.match(setup, /each API call consumes API credits at the model's rate/);
  assert.match(setup, /A Venice Pro\/Max web plan does not include API usage/);
});
