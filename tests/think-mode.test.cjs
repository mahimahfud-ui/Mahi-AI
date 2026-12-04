const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");

const html = fs.readFileSync(require.resolve("../public/index.html"), "utf8");
const edge = fs.readFileSync(require.resolve("../supabase/functions/mahi-ai-chat/index.ts"), "utf8");

test("the production composer exposes a standalone Think toggle without a work-mode selector", () => {
  assert.match(html, /id="thinkMode"/);
  assert.match(html, /aria-pressed="false"/);
  assert.match(html, /#thinkMode>span,#attach>\.tool-label,#mic>\.tool-label,#voiceMode>span\{display:none!important\}/);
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

test("Think and voice controls are icon-only, accessible, and use matching icon dimensions", () => {
  assert.match(html, /id="thinkMode" aria-label="Think Mode"/);
  assert.match(html, /id="mic" aria-label="Voice input"/);
  assert.match(html, /id="voiceMode" aria-label="Start voice conversation"/);
  assert.match(html, /#thinkMode>span,#attach>\.tool-label,#mic>\.tool-label,#voiceMode>span\{display:none!important\}/);
  assert.match(html, /#thinkMode,#attach,#savePrompt,#mic,#voiceMode\{[^}]*width:36px!important[^}]*height:36px!important/);
  assert.match(html, /#thinkMode svg,#attach svg,#savePrompt svg,#mic svg,#voiceMode svg\{width:18px!important;height:18px!important/);
});

test("composer utility actions live inside one expandable icon menu", () => {
  assert.match(html, /id="composerToolMenu"/);
  assert.match(html, /id="toolMenuToggle"[^>]*aria-expanded="false"[^>]*aria-controls="composerToolActions"/);
  assert.match(html, /id="composerToolActions" aria-hidden="true" inert/);
  const actionsStart = html.indexOf('id="composerToolActions"');
  const actionsEnd = html.indexOf("</div>", actionsStart);
  const actions = html.slice(actionsStart, actionsEnd);
  for (const id of ["thinkMode", "attach", "savePrompt", "mic", "voiceMode"]) {
    assert.ok(actions.includes('id="' + id + '"'), "missing composer menu option " + id);
  }
  assert.match(html, /\.composer-tool-menu\.is-open \.composer-tool-actions\{max-width:200px/);
  assert.match(html, /nth-child\(5\)\{transition-delay:175ms\}/);
  assert.match(html, /setComposerToolMenuOpen\(!composerToolMenu\.classList\.contains\("is-open"\)\)/);
  assert.match(html, /composerToolActions\.inert = !isOpen/);
  assert.match(html, /event\.key === "Escape"/);
  assert.match(html, /!composerToolMenu\.contains\(event\.target\)/);
});

test("selecting any composer tool closes the expanded menu without replacing its action", () => {
  assert.match(html, /composerToolActions\.addEventListener\("click"/);
  assert.match(html, /setComposerToolMenuOpen\(false, true\)/);
  assert.match(html, /\$\("#attach"\)\.onclick = \(\) => \$\("#file"\)\.click\(\)/);
  assert.match(html, /\$\("#mic"\)\.onclick = toggleMic/);
  assert.match(html, /\$\("#voiceMode"\)\.onclick = toggleVoiceMode/);
});
