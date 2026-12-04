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

test("the setup documentation links to the exact server-side provider secret guide", () => {
  assert.match(readme, /FREE_PROVIDER_SETUP\\.md/);
  assert.match(readme, /Supabase project's \\*\\*Project Settings → Edge Functions → Secrets\\*\\*/);
  const setup = fs.readFileSync(require.resolve("../FREE_PROVIDER_SETUP.md"), "utf8");
  for (const secret of ["OPENROUTER_API_KEY", "OPENFERENCE_API_KEY", "ANONROUTER_API_KEY", "UNOROUTER_API_KEY", "AI_HORDE_API_KEY", "VENICE_API_KEY"]) {
    assert.ok(setup.includes(secret), "missing setup secret " + secret);
  }
});
