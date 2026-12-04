const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");

const html = fs.readFileSync(require.resolve("../public/index.html"), "utf8");
const edge = fs.readFileSync(require.resolve("../supabase/functions/mahi-ai-chat/index.ts"), "utf8");

test("the current browser composer sends requests to the real Edge Function and reads its SSE stream", () => {
  const start = html.indexOf("async function send(text, edit)");
  const end = html.indexOf("\nfunction ", start + 20);
  const send = html.slice(start, end);
  assert.ok(start >= 0 && end > start, "current send() handler must exist");
  assert.match(send, /Api\.chat\(/);
  assert.match(send, /res\.body\.getReader\(\)/);
  assert.match(send, /TextDecoder/);
  assert.match(send, /type === "delta"|type === "delta"/);
  assert.match(send, /type === "done"|type === "done"/);
  assert.match(send, /type === "error"|type === "error"/);
});

test("the Edge Function streams answer deltas and a terminal completion event", () => {
  assert.match(edge, /async function streamChatResponse\(/);
  assert.match(edge, /sseEvent\(controller, encoder, \{ type: "delta"/);
  assert.match(edge, /type: "done"/);
  assert.match(edge, /type: "error"/);
  assert.match(edge, /new ReadableStream/);
});

test("the browser uses automatic routing and no longer exposes work-mode request fields", () => {
  const start = html.indexOf("async function send(text, edit)");
  const end = html.indexOf("\nfunction ", start + 20);
  const send = html.slice(start, end);
  assert.ok(start >= 0 && end > start);
  assert.doesNotMatch(send, /task_mode|taskMode/);
  assert.match(send, /think_mode: thinkModeEnabled/);
  assert.doesNotMatch(html, /TASK_MODES|taskModeMenu|id="tMode"/);
  assert.match(edge, /const requestedTaskMode: TaskMode =/);
  assert.match(edge, /: "auto"\);/);
});

test("response persistence failures are surfaced to the browser instead of silently succeeding", () => {
  assert.match(edge, /response_save_failed/);
  assert.match(edge, /MahiCloud could not finish or save the response/);
});
