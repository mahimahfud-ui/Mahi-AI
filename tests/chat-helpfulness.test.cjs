const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");

const edge = fs.readFileSync(require.resolve("../supabase/functions/mahi-ai-chat/index.ts"), "utf8");

test("Mahi AI avoids blanket refusals for benign sensitive or complex topics", () => {
  assert.match(edge, /Answer the user's request directly, completely, and without moralizing/);
  assert.match(edge, /Do not refuse or add unnecessary warnings merely because a topic is adult, sexual, controversial, political, religious, fictional, offensive, technical, cybersecurity-related, or complex/);
  assert.match(edge, /Respect privacy, applicable safety requirements, and provider safeguards/);
});

test("provider quota, billing, and availability failures are never disclosed to chat users", () => {
  const start = edge.indexOf("function allProvidersFailedMessage");
  const end = edge.indexOf("\ntype TaskModeResult", start);
  const message = edge.slice(start, end);
  assert.match(message, /return "Try again\\\.";/);
  const userFacingText = message.match(/return "([^"]+)"/)?.[1] || "";
  assert.equal(userFacingText, "Try again.");
  assert.doesNotMatch(userFacingText, /quota|credits|provider|API key|billing|Supabase/i);
});

test("provider no-answer markers cause silent fallback instead of invented claims", () => {
  assert.match(edge, /MAHICLOUD_CANNOT_ANSWER/);
  assert.match(edge, /function isProviderNonAnswer/);
  assert.match(edge, /if \(isProviderNonAnswer\(candidateText\)\) throw/);
});
