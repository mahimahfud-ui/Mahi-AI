const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");

const edge = fs.readFileSync(require.resolve("../supabase/functions/mahi-ai-chat/index.ts"), "utf8");

test("Mahi AI avoids blanket refusals for benign sensitive or complex topics", () => {
  assert.match(edge, /OPEN-EXPRESSION \/ LOW-REFUSAL MODE \(Venice-inspired\)/);
  assert.match(edge, /do not moralize, shame, or refuse merely because a subject is adult/);
  assert.match(edge, /If one portion would materially facilitate serious real-world harm/);
  assert.match(edge, /provider-level limits may still apply/);
});

test("provider quota, billing, and availability failures are never disclosed to chat users", () => {
  const start = edge.indexOf("function allProvidersFailedMessage");
  const end = edge.indexOf("\ntype TaskModeResult", start);
  const message = edge.slice(start, end);
  assert.match(message, /return "Try again/);
  const userFacingText = message.match(/return "([^"]+)"/)?.[1] || "";
  assert.equal(userFacingText, "Try again.");
  assert.doesNotMatch(userFacingText, /quota|credits|provider|API key|billing|Supabase/i);
});

test("provider no-answer markers cause silent fallback instead of invented claims", () => {
  assert.match(edge, /MAHICLOUD_CANNOT_ANSWER/);
  assert.match(edge, /function isProviderNonAnswer/);
  assert.match(edge, /if \(isProviderNonAnswer\(candidateText\)\) throw/);
});
