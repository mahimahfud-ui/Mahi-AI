const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");

const edge = fs.readFileSync(require.resolve("../supabase/functions/mahi-ai-chat/index.ts"), "utf8");
const setup = fs.readFileSync(require.resolve("../FREE_PROVIDER_SETUP.md"), "utf8");

const providers = [
  "unorouter", "openrouter", "anonrouter", "openference", "venice", "oneaiapikey",
  "gemini", "groq", "nvidia", "openai", "mistral", "shannon", "deepseek",
  "anthropic", "cloudflare", "aihorde"
];

test("the router registers every legacy and current Supabase provider", () => {
  const registry = edge.match(/const KNOWN_PROVIDERS = \[([^\]]+)\]/)?.[1] || "";
  for (const name of providers) assert.ok(registry.includes('"' + name + '"'), "missing " + name);
  const configured = edge.slice(edge.indexOf("function providerSecretConfigured"), edge.indexOf("type ProviderHealthSample"));
  for (const name of providers) assert.ok(configured.includes('name === "' + name + '"'), "missing configured check for " + name);
  assert.match(configured, /name === "aihorde"\) return true/);
});

test("all provider secrets and official chat endpoints are registered server-side", () => {
  const secrets = [
    "UNOROUTER_API_KEY","OPENROUTER_API_KEY","ANONROUTER_API_KEY","OPENFERENCE_API_KEY",
    "VENICE_API_KEY","ONEAIAPIKEY_API_KEY","GEMINI_API_KEY","GROQ_API_KEY","NVIDIA_API_KEY",
    "OPENAI_API_KEY","MISTRAL_API_KEY","SHANNON_API_KEY","DEEPSEEK_API_KEY",
    "ANTHROPIC_API_KEY","CLOUDFLARE_API_TOKEN","AI_HORDE_API_KEY"
  ];
  for (const secret of secrets) assert.ok(edge.includes(secret), "missing " + secret);
  for (const endpoint of [
    "https://api.unorouter.com/v1/chat/completions",
    "https://openrouter.ai/api/v1/chat/completions",
    "https://api.anonrouter.ai/v1/chat/completions",
    "https://api.openference.com/v1/chat/completions",
    "https://api.venice.ai/api/v1/chat/completions",
    "https://api.oneaiapikey.com/v1/chat/completions",
    "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions",
    "https://api.groq.com/openai/v1/chat/completions",
    "https://integrate.api.nvidia.com/v1/chat/completions",
    "https://api.openai.com/v1/chat/completions",
    "https://api.mistral.ai/v1/chat/completions",
    "https://api.shannon-ai.com/v1/chat/completions",
    "https://api.deepseek.com/chat/completions",
    "https://api.anthropic.com/v1/messages",
    "https://api.cloudflare.com/client/v4/accounts/",
    "https://oai.aihorde.net/v1/chat/completions"
  ]) assert.ok(edge.includes(endpoint), "missing endpoint " + endpoint);
  assert.match(edge, /readAnthropicEventStream\(attempt\.response\)/);
  assert.match(edge, /anthropic-version/);
  assert.match(setup, /CLOUDFLARE_ACCOUNT_ID/);
});

test("provider order includes all routes and uses Supabase admin preferences", () => {
  const order = edge.slice(edge.indexOf("function providerOrder("), edge.indexOf("function applyProviderPrefs("));
  for (const name of providers) assert.ok(order.includes('"' + name + '"'), "missing route " + name);
  assert.match(order, /providerIsConfigured\(name\)/);
  assert.match(edge, /prefs\[name\]\?\.enabled !== false/);
});

test("normal mode uses sequential fallback and Think Mode collects every available answer before synthesis", () => {
  assert.match(edge, /for \(let index = 0; index < available\.length; index\+\+\)/);
  const start = edge.indexOf("async function generateTaskModeAnswer");
  const end = edge.indexOf("function isProviderNonAnswer", start);
  const think = edge.slice(start, end);
  assert.match(think, /for \(let providerIndex = 0; providerIndex < available\.length; providerIndex\+\+\)/);
  assert.match(think, /CANDIDATE ANSWER/);
  assert.match(think, /FINAL SYNTHESIS/);
  assert.match(think, /for \(let synthesisIndex = 0; synthesisIndex < available\.length; synthesisIndex\+\+\)/);
  assert.match(think, /Reviewing the answers and preparing one response/);
});

test("Venice is included whenever its API key exists without requiring a separate flag", () => {
  assert.match(edge, /if \(name === "venice"\) return configuredSecret\(\["VENICE_API_KEY"\]\)/);
  assert.doesNotMatch(edge, /name === "venice" && !flagEnabled\("VENICE_API_ENABLED"\)/);
});


test("normal chat prioritizes low-latency direct providers without removing fallback routes", () => {
  const start = edge.indexOf("function providerOrder(");
  const end = edge.indexOf("function applyProviderPrefs(", start);
  const order = edge.slice(start, end);
  const preferred = order.match(/const preferred = \[([^\]]+)\]/)?.[1] || "";
  assert.ok(preferred.indexOf('"groq"') < preferred.indexOf('"gemini"'));
  assert.ok(preferred.indexOf('"gemini"') < preferred.indexOf('"deepseek"'));
  for (const name of providers) assert.ok(preferred.includes('"' + name + '"'), "fallback route removed: " + name);
});

test("normal chat streams tokens as they arrive and clears partial output before fallback", () => {
  assert.match(edge, /sseEvent\(controller, encoder, \{ type: "delta", text: next\.value \}\)/);
  assert.match(edge, /if \(liveStreamText\) \{\s*sseEvent\(controller, encoder, \{ type: "reset" \}\);\s*liveStreamText = "";/);
  assert.match(edge, /const \[, routingConfig\] = await Promise\.all\(\[/);
});

test("normal chat gives its first route a responsive startup window and keeps Think Mode separate", () => {
  assert.match(edge, /index === 0 \? 18000 : 10000/);
  assert.match(edge, /index === 0 && !taskNeedsLongToolExecution \? 18_000 : fairShareMs/);
  const start = edge.indexOf("async function generateTaskModeAnswer");
  const end = edge.indexOf("function isProviderNonAnswer", start);
  const think = edge.slice(start, end);
  assert.match(think, /for \(let providerIndex = 0; providerIndex < available\.length; providerIndex\+\+\)/);
});
