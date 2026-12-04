const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");

const html = fs.readFileSync(require.resolve("../public/index.html"), "utf8");
const edge = fs.readFileSync(require.resolve("../supabase/functions/mahi-ai-chat/index.ts"), "utf8");

test("the production composer no longer renders a task/work-mode selector", () => {
  assert.doesNotMatch(html, /id="tMode"|id="taskModeMenu"|data-task-mode=|Choose a work mode|TASK_MODES/);
  assert.doesNotMatch(html, /Think mode/);
  assert.doesNotMatch(html, /S\.taskMode|task_mode:|think_mode:/);
});

test("normal browser chat requests use automatic provider selection", () => {
  const start = html.indexOf("async function send(text, edit)");
  const end = html.indexOf("\nfunction ", start + 20);
  assert.ok(start >= 0 && end > start, "send() must exist");
  const body = html.slice(start, end);
  assert.match(body, /Api\.chat\(/);
  assert.doesNotMatch(body, /task_mode|think_mode|taskMode/);
});

test("the Edge Function defaults requests without a work-mode field to automatic routing", () => {
  assert.match(edge, /const requestedTaskMode: TaskMode =/);
  assert.match(edge, /: "auto"\);/);
  assert.match(edge, /const available = selectedModel/);
});
