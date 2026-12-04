const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");

const html = fs.readFileSync(require.resolve("../public/index.html"), "utf8");
const edge = fs.readFileSync(require.resolve("../supabase/functions/mahi-ai-chat/index.ts"), "utf8");

test("the production composer exposes a standalone Think toggle without a work-mode selector", () => {
  assert.match(html, /id="thinkMode"/);
  assert.match(html, /aria-pressed="false"/);
  assert.match(html, /<span>Think<\/span>/);
  assert.doesNotMatch(html, /Choose a work mode|id="tMode"|id="taskModeMenu"|data-task-mode=/);
});

test("Think Mode is included in the chat request and user message state", () => {
  assert.match(html, /think_mode: thinkModeEnabled/);
  assert.match(html, /think: thinkModeEnabled/);
  assert.match(html, /setThinkModeEnabled\(!thinkModeEnabled\)/);
  assert.match(html, /button\.classList\.toggle\("on", thinkModeEnabled\)/);
});

test("Think Mode is available through Auto routing and compares every available route", () => {
  assert.match(edge, /const requestedTaskMode: TaskMode =/);
  assert.match(edge, /requestedTaskMode === "think"/);
  assert.match(edge, /generateTaskModeAnswer\(taskMode, available/);
  assert.match(edge, /for \(let providerIndex = 0; providerIndex < available\.length; providerIndex\+\+\)/);
  assert.match(edge, /CANDIDATE ANSWER/);
  assert.match(edge, /FINAL SYNTHESIS/);
});

test("Think UI stays disabled while a request is running", () => {
  assert.match(html, /\["#attach", "#mic", "#tTemp", "#thinkMode"\]/);
});
