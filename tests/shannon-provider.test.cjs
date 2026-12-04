const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");

const edge = fs.readFileSync(
  require.resolve("../supabase/functions/mahi-ai-chat/index.ts"),
  "utf8"
);
const readme = fs.readFileSync(require.resolve("../README.md"), "utf8");

test("Shannon is no longer an active provider route", () => {
  const configured = edge.slice(edge.indexOf("function providerIsConfigured"), edge.indexOf("type ProviderHealthSample"));
  const preferred = edge.slice(edge.indexOf("function providerOrder"), edge.indexOf("function applyProviderPrefs"));
  const activeSetup = edge.slice(edge.indexOf("async function startProviderStream"), edge.indexOf("function sseEvent"));
  assert.doesNotMatch(configured + preferred + activeSetup, /shannon/i);
  assert.doesNotMatch(readme, /SHANNON_API_KEY|Shannon API docs|Shannon usage/i);
});

test("the setup documentation lists only the chosen free server-side providers", () => {
  assert.match(readme, /FREE_PROVIDER_SETUP\.md/);
  assert.match(readme, /OPENROUTER_API_KEY/);
  assert.match(readme, /OPENFERENCE_API_KEY/);
  assert.match(readme, /ANONROUTER_API_KEY/);
  assert.match(readme, /UNOROUTER_API_KEY/);
  assert.match(readme, /AI_HORDE_API_KEY/);
  assert.match(readme, /VENICE_API_KEY/);
});
