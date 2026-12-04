const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");

const edge = fs.readFileSync(require.resolve("../supabase/functions/mahi-ai-chat/index.ts"), "utf8");
const setup = fs.readFileSync(require.resolve("../FREE_PROVIDER_SETUP.md"), "utf8");

test("Venice uses the configured API key and official OpenAI-compatible endpoint", () => {
  assert.match(edge, /name === "venice"\) return flagEnabled\("VENICE_API_ENABLED"\) && configuredSecret\(\["VENICE_API_KEY"\]\)/);
  assert.match(edge, /https:\/\/api\.venice\.ai\/api\/v1\/chat\/completions/);
  assert.match(edge, /deepseek-v4-1-flash-1017-uncensored/);
  assert.doesNotMatch(edge, /VENICE_FREE_ACCESS_ENABLED/);
});

test("Venice cannot generate API traffic until the owner explicitly enables the metered route", () => {
  assert.match(edge, /if \(name === "venice" && !flagEnabled\("VENICE_API_ENABLED"\)/);
  assert.match(setup, /VENICE_API_ENABLED=true/);
  assert.match(setup, /Venice API usage is metered separately/);
  assert.match(setup, /A Pro\/Max app plan does not include API usage/);
});

test("Venice remains first for adult-sensitive requests only after it is enabled", () => {
  const order = edge.slice(edge.indexOf("function providerOrder"), edge.indexOf("function applyProviderPrefs"));
  assert.match(order, /isPornRelatedPrompt\(prompt\)/);
  assert.match(order, /\["venice", "unorouter", "openrouter"/);
  assert.match(order, /providerIsConfigured\(name\)/);
});
