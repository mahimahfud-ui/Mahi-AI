const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");

const edge = fs.readFileSync(require.resolve("../supabase/functions/mahi-ai-chat/index.ts"), "utf8");
const readme = fs.readFileSync(require.resolve("../README.md"), "utf8");
const setup = fs.readFileSync(require.resolve("../FREE_PROVIDER_SETUP.md"), "utf8");

test("removed providers are not in the active chat route", () => {
  const configured = edge.slice(edge.indexOf("function providerIsConfigured"), edge.indexOf("type ProviderHealthSample"));
  assert.doesNotMatch(configured, /shannon|gemini|groq|cloudflare|deepseek|mistral|anthropic|openai/i);\n  assert.match(configured, /name === "aihorde"/);
});

test("the provider setup guide contains all seven selected API secrets", () => {
  for (const secret of ["UNOROUTER_API_KEY","OPENROUTER_API_KEY","ANONROUTER_API_KEY","OPENFERENCE_API_KEY","VENICE_API_KEY","ONEAIAPIKEY_API_KEY","AI_HORDE_API_KEY"]) {
    assert.ok(setup.includes(secret), "missing setup secret " + secret);
  }
  assert.doesNotMatch(setup, /SHANNON_API_KEY|VENICE_FREE_ACCESS_ENABLED/);
  assert.match(readme, /FREE_PROVIDER_SETUP\.md/);
});
