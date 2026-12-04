const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");

const edge = fs.readFileSync(require.resolve("../supabase/functions/mahi-ai-chat/index.ts"), "utf8");
const readme = fs.readFileSync(require.resolve("../README.md"), "utf8");
const setup = fs.readFileSync(require.resolve("../FREE_PROVIDER_SETUP.md"), "utf8");

test("Shannon is a supported server-side provider, not a removed route", () => {
  assert.match(edge, /name === "shannon"\) return configuredSecret\(\["SHANNON_API_KEY"\]\)/);
  assert.match(edge, /https:\/\/api\.shannon-ai\.com\/v1\/chat\/completions/);
  assert.match(edge, /SHANNON_MODEL/);
  assert.match(setup, /SHANNON_API_KEY/);
  assert.match(setup, /https:\/\/shannon-ai\.com\/docs\/api\/authentication/);
  assert.match(readme, /Shannon/);
});

test("Shannon joins the same normal fallback and Think synthesis pipeline", () => {
  assert.match(edge, /const KNOWN_PROVIDERS = .*"shannon"/);
  assert.match(edge, /const preferred = .*"shannon"/);
  assert.match(edge, /async function generateTaskModeAnswer/);
  assert.match(edge, /FINAL SYNTHESIS/);
});
