const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");

const edge = fs.readFileSync(
  require.resolve("../supabase/functions/mahi-ai-chat/index.ts"),
  "utf8"
);

const streamStart = edge.indexOf("async function* readOpenAIEventStream(");
const streamEnd = edge.indexOf("\nasync function* readGeminiEventStream", streamStart);
assert.ok(streamStart >= 0 && streamEnd > streamStart, "OpenAI SSE reader must exist");
const streamSource = edge.slice(streamStart, streamEnd)
  .replace(": AsyncGenerator<string, void, unknown>", "")
  .replace("response: Response", "response")
  .replace("(raw: string): string", "(raw)")
  .replace(/: any\b/g, "");
const readOpenAIEventStream = vm.runInNewContext("(" + streamSource + ")", {
  TextDecoder,
  Response
});

async function collectStream(payload) {
  let output = "";
  for await (const chunk of readOpenAIEventStream(new Response(payload))) output += chunk;
  return output;
}

test("accepts a complete OpenAI-compatible stream ending in [DONE]", async () => {
  const body = [
    'data: {"choices":[{"delta":{"content":"A healthy "},"finish_reason":null}]}',
    'data: {"choices":[{"delta":{"content":"answer."},"finish_reason":null}]}',
    "data: [DONE]"
  ].join("\n\n");
  assert.equal(await collectStream(body), "A healthy answer.");
});

test("rejects a stream that closes without [DONE] instead of accepting partial text", async () => {
  const body = 'data: {"choices":[{"delta":{"content":"partial answer"},"finish_reason":"stop"}]}';
  await assert.rejects(
    collectStream(body),
    (error) => /ended before completion marker/i.test(error.message)
  );
});

test("accepts [DONE] in the final unterminated SSE line", async () => {
  const body = [
    'data: {"choices":[{"delta":{"content":"complete"},"finish_reason":"stop"}]}',
    "data: [DONE]"
  ].join("\n\n");
  assert.equal(await collectStream(body), "complete");
});

test("rejects provider-declared output truncation", async () => {
  const body = [
    'data: {"choices":[{"delta":{"content":"short"},"finish_reason":"length"}]}',
    "data: [DONE]"
  ].join("\n\n");
  await assert.rejects(
    collectStream(body),
    (error) => /truncated at its output limit/i.test(error.message)
  );
});

test("rejects an explicit error event in a provider stream", async () => {
  const body = [
    'data: {"error":{"message":"upstream failed"}}',
    "data: [DONE]"
  ].join("\n\n");
  await assert.rejects(
    collectStream(body),
    (error) => /stream returned an error/i.test(error.message)
  );
});

const cooldownStart = edge.indexOf("function providerCooldownUntilFromError(");
const cooldownEnd = edge.indexOf("\nasync function persistProviderCooldown", cooldownStart);
assert.ok(cooldownStart >= 0 && cooldownEnd > cooldownStart, "provider cooldown classifier must exist");
const cooldownSource = edge.slice(cooldownStart, cooldownEnd)
  .replace("reason: string, _provider = \"\"", "reason, _provider = \"\"")
  .replace(/: (?:string|number|unknown)\b/g, "")
  .replace(/: any\b/g, "");
const providerCooldownUntilFromError = vm.runInNewContext("(" + cooldownSource + ")", { Date });

test("honours OpenRouter's exact free-tier per-minute reset timestamp", () => {
  const resetAt = Date.now() + 120_000;
  const reason = '429 {"error":{"metadata":{"limit_source":"openrouter_free_tier_per_minute","headers":{"X-RateLimit-Reset":' + resetAt + '}}}}';
  const cooldown = providerCooldownUntilFromError(reason, "openrouter");
  assert.ok(cooldown >= resetAt && cooldown <= resetAt + 2_000);
});

test("recognizes OpenRouter's free-tier daily limit as a daily cooldown", () => {
  const reason = '429 {"error":{"message":"Rate limit exceeded: free-models-per-day","metadata":{"limit_source":"openrouter_free_tier_daily"}}}';
  const cooldown = providerCooldownUntilFromError(reason, "openrouter");
  const now = new Date();
  const nextUtcMidnight = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1, 0, 2, 0);
  assert.ok(cooldown >= nextUtcMidnight - 2_000);
});

test("preserves provider stream error details for cooldown classification", () => {
  assert.match(edge, /Provider stream returned an error: /);
  const before = Date.now();
  const cooldown = providerCooldownUntilFromError(
    'Provider stream returned an error: {"code":"daily_limit_free"}',
    "oneaiapikey"
  );
  const nextUtcMidnight = Date.UTC(new Date(before).getUTCFullYear(), new Date(before).getUTCMonth(), new Date(before).getUTCDate() + 1, 0, 2, 0);
  assert.ok(cooldown >= nextUtcMidnight - 2_000);
});

test("honours numeric Retry-After values", () => {
  const before = Date.now();
  const cooldown = providerCooldownUntilFromError("429 upstream busy Retry-After: 12", "unorouter");
  assert.ok(cooldown >= before + 11_000);
});

test("recognizes AnonRouter free-model account eligibility failures", () => {
  const before = Date.now();
  const cooldown = providerCooldownUntilFromError("403 free_models_not_enabled", "anonrouter");
  assert.ok(cooldown >= before + 5.9 * 60 * 60_000);
});

test("keeps UnoRouter fallback restricted to documented free model IDs", () => {
  assert.match(edge, /function unoRouterModelCandidates\(\)/);
  assert.match(edge, /"gemma-4-26b:free"/);
  assert.match(edge, /"gemma-4-31b:free"/);
  assert.match(edge, /"minimax-m3\.1-flash:free"/);
  assert.match(edge, /"step-5-preview:free"/);
  assert.match(edge, /"gemini-3\.6-flash:free"/);
  assert.match(edge, /retryableUnoModelError/);
  assert.match(edge, /status === 429/);
});

test("optional Cloudflare Gateway network failures fall back to the direct provider endpoint", () => {
  assert.match(edge, /const activeControllers = new Set<AbortController>\(\)/);
  assert.match(edge, /cloudflare_gateway_connection_fallback/);
  assert.match(edge, /attempt = await request\(directUrl, currentModel\)/);
  assert.match(edge, /Math\.min\(10_000, remaining\)/);
});

test("Auto and Think modes fairly budget every provider attempt and preserve finalization time", () => {
  assert.match(edge, /const finalizationReserveMs = Math\.min\(8_000, Math\.floor\(remaining \* 0\.08\)\)/);
  assert.match(edge, /const attemptBudgetMs = Math\.max\(1_000, remaining - finalizationReserveMs\)/);
  assert.match(edge, /const reserveForFallbacks = Math\.min\(3500 \* Math\.max\(0, providersLeft - 1\), Math\.floor\(attemptBudgetMs \* 0\.18\)\)/);
  assert.match(edge, /const fairShareMs = Math\.floor\(\(attemptBudgetMs - reserveForFallbacks\) \/ providersLeft\)/);
  assert.match(edge, /const synthesisReserveMs = Math\.min\(45_000, Math\.max\(18_000, Math\.floor\(totalBudgetMs \* 0\.25\)\)\)/);
  assert.match(edge, /const candidateReserve = Math\.min\(synthesisReserveMs, Math\.floor\(remaining \* 0\.25\)\)/);
  assert.match(edge, /remaining - candidateReserve - finalizationReserveMs/);
  assert.match(edge, /const synthesisTimeout = Math\.max\(1_000/);
  assert.doesNotMatch(edge, /index === 0 \? 11000 : 8500/);
});
