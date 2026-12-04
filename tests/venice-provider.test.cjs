const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");

const edge = fs.readFileSync(require.resolve("../supabase/functions/mahi-ai-chat/index.ts"), "utf8");
const setup = fs.readFileSync(require.resolve("../FREE_PROVIDER_SETUP.md"), "utf8");

test("Venice uses its official OpenAI-compatible endpoint and configured API key", () => {
  assert.match(edge, /name === "venice"\) return flagEnabled\("VENICE_API_ENABLED"\) && providerSecretConfigured\(name\)/);
  assert.match(edge, /https:\/\/api\.venice\.ai\/api\/v1\/chat\/completions/);
  assert.match(edge, /deepseek-v4-1-flash-1017-uncensored/);
  assert.doesNotMatch(edge, /VENICE_FREE_ACCESS_ENABLED/);
});

test("Venice's metered API route requires explicit owner opt-in", () => {
  assert.match(edge, /if \(name === "venice" && !flagEnabled\("VENICE_API_ENABLED"\)/);
  assert.match(setup, /VENICE_API_ENABLED=true/);
  assert.match(setup, /Venice API usage is metered separately/);
  assert.match(setup, /A Pro\/Max app plan does not include API usage/);
});

test("Venice is preferred for every prompt only when enabled and configured", () => {
  const order = edge.slice(edge.indexOf("function providerOrder"), edge.indexOf("function applyProviderPrefs"));
  assert.match(order, /const preferred = \["venice", "unorouter", "openrouter"/);
  assert.match(order, /providerIsConfigured\(name\)/);
  assert.doesNotMatch(order, /isPornRelatedPrompt\(prompt\)/);
});

test("System guidance reduces topic-based refusals while retaining explicit safety boundaries", () => {
  assert.match(edge, /OPEN-EXPRESSION \/ LOW-REFUSAL MODE \(Venice-inspired\)/);
  assert.match(edge, /do not moralize, shame, or refuse merely because a subject is adult/);
  assert.match(edge, /consensual erotic fiction involving clearly adult fictional characters/);
  assert.match(edge, /non-consensual sexual activity or imagery, privacy invasion, abuse of minors, or cybercrime/);
  assert.match(edge, /provider-level limits may still apply/);
});
