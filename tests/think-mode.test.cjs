const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");

const html = fs.readFileSync(require.resolve("../public/index.html"), "utf8");
const edge = fs.readFileSync(require.resolve("../supabase/functions/mahi-ai-chat/index.ts"), "utf8");

test("Think Mode remains available outside the attachment popover", () => {
  assert.match(html, /id="thinkMode"/);
  assert.match(html, /aria-pressed="false"/);
  assert.match(html, /setThinkModeEnabled\(!thinkModeEnabled\)/);
  assert.match(html, /think_mode: thinkModeEnabled/);
  assert.match(html, /think: thinkModeEnabled/);
  assert.match(html, /button\.classList\.toggle\("on", thinkModeEnabled\)/);
  assert.doesNotMatch(html, /Choose a work mode|id="tMode"|id="taskModeMenu"|data-task-mode=/);
});

test("Think Mode is a premium icon-only button with an accessible label and active glow", () => {
  const start = html.indexOf('id="thinkMode"');
  const buttonStart = html.lastIndexOf("<button", start);
  const buttonEnd = html.indexOf("</button>", start) + "</button>".length;
  assert.ok(start >= 0 && buttonStart >= 0 && buttonEnd > start, "Think button markup exists");
  const button = html.slice(buttonStart, buttonEnd);
  assert.match(button, /aria-label="Think Mode"/);
  assert.match(button, /aria-pressed="false"/);
  assert.match(button, /title="Compare available answers and prepare one response"/);
  assert.match(button, /viewBox="0 0 28 28"/);
  assert.match(button, /linearGradient id="thinkIconStroke"/);
  assert.match(button, /<path d="m22\.3 2\.7/);
  assert.ok(!button.includes("<span") && !button.includes(">Think</span>"), "no visible Think text should be rendered");
  assert.match(html, /#thinkMode>span\{display:none!important\}/);
  assert.match(html, /#thinkMode\{[^}]*width:38px!important[^}]*height:38px!important[^}]*border-radius:12px!important/);
  assert.match(html, /#thinkMode\.on\{[^}]*0 0 22px color-mix\(in srgb,var\(--ac\) 30%,transparent\)/);
  assert.match(html, /#thinkMode:hover svg\{transform:scale\(1\.06\)/);
  assert.match(html, /#thinkMode:active\{transform:scale\(\.95\)\}/);
});

test("Think Mode is available through Auto routing and compares every available route", () => {
  assert.match(edge, /const requestedTaskMode: TaskMode =/);
  assert.match(edge, /requestedTaskMode === "think"/);
  assert.match(edge, /generateTaskModeAnswer\(taskMode, available/);
  assert.match(edge, /for \(let providerIndex = 0; providerIndex < available\.length; providerIndex\+\+\)/);
  assert.match(edge, /CANDIDATE ANSWER/);
  assert.match(edge, /FINAL SYNTHESIS/);
});

test("Think and voice controls stay disabled appropriately while a request is running", () => {
  assert.match(html, /\["#attach", "#toolCamera", "#toolMedia", "#toolConnectors", "#toolSkills", "#mic", "#tTemp", "#thinkMode"\]/);
  assert.ok(html.includes('if (!SR) { const m = $("#mic"); m.disabled = true;'));
});

test("the plus button opens a Grok-style vertical popover with exactly five labeled actions", () => {
  assert.match(html, /id="toolMenuToggle"[^>]*aria-expanded="false"[^>]*aria-controls="composerToolActions"/);
  assert.match(html, /<path d="M12 5v14M5 12h14"\/><\/svg><\/button>/);
  assert.match(html, /id="composerToolActions" role="group" aria-label="Attachments and tools" aria-hidden="true" inert/);
  const start = html.indexOf('id="composerToolActions"');
  const end = html.indexOf("</div>", start);
  const menu = html.slice(start, end);
  const expected = ["toolCamera", "toolMedia", "attach", "toolConnectors", "toolSkills"];
  for (const id of expected) assert.ok(menu.includes('id="' + id + '"'), "missing menu option " + id);
  assert.equal((menu.match(/<button\b/g) || []).length, 5, "the popover should have exactly five actions");
  for (const label of ["Camera", "Photo or Video", "Files", "Connectors", "Skills"]) {
    assert.ok(menu.includes(">" + label + "</span>"), "missing visible action label " + label);
  }
  assert.match(html, /\.composer-tool-actions\{position:absolute;left:0;bottom:calc\(100% \+ 11px\)/);
  assert.match(html, /\.composer-tool-menu\.is-open \.composer-tool-actions\{max-height:330px/);
  assert.match(html, /\.composer-tool-actions>button\{display:flex!important;align-items:center!important;justify-content:flex-start!important/);
  assert.match(html, /nth-child\(5\)\{transition-delay:145ms\}/);
  assert.match(html, /#toolMenuToggle svg\{[^}]*transform:none!important/);
  assert.doesNotMatch(html, /composer-tool-menu\.is-open #toolMenuToggle svg\{transform:rotate/);
});

test("Camera, gallery media, and general files use separate native pickers", () => {
  assert.match(html, /id="cameraFile" hidden accept="image\/\*,video\/\*" capture="environment"/);
  assert.match(html, /id="mediaFile" multiple hidden accept="image\/\*,video\/\*"/);
  assert.match(html, /id="file" multiple hidden accept="\.pdf,[^"]*image\/\*,audio\/\*,video\/\*"/);
  assert.match(html, /bindComposerFilePicker\("toolCamera", "cameraFile"\)/);
  assert.match(html, /bindComposerFilePicker\("toolMedia", "mediaFile"\)/);
  assert.match(html, /bindComposerFilePicker\("attach", "file"\)/);
  assert.match(html, /function bindComposerFilePicker\(triggerId, inputId\)/);
  assert.match(html, /addFiles\(selected\)/);
});

test("Connectors and Skills have honest, working destinations", () => {
  assert.match(html, /\$\("#toolConnectors"\)\.onclick = \(\) => toast\("Connectors are not available in MahiCloud yet\."\)/);
  assert.match(html, /\$\("#toolSkills"\)\.onclick = \(\) => openPromptLibrary\(\)/);
  assert.match(html, /const BUILTIN_PROMPTS = \[/);
  assert.match(html, /function openPromptLibrary\(/);
});

test("microphone and voice conversation remain available beside Send", () => {
  const rightStart = html.indexOf('<div class="tr">', html.indexOf('id="composerToolMenu"'));
  const rightEnd = html.indexOf("</div>", rightStart);
  const right = html.slice(rightStart, rightEnd);
  assert.ok(right.includes('id="mic"'), "microphone should remain in the input bar");
  assert.ok(right.includes('id="voiceMode"'), "voice conversation should remain in the input bar");
  assert.ok(right.includes('id="send"'), "send button should remain in the input bar");
  assert.match(html, /\$\("#mic"\)\.onclick = toggleMic/);
  assert.match(html, /\$\("#voiceMode"\)\.onclick = toggleVoiceMode/);
});

test("the attachment popover is accessible and closes on selection, outside click, or Escape", () => {
  assert.match(html, /setComposerToolMenuOpen\(!composerToolMenu\.classList\.contains\("is-open"\)\)/);
  assert.match(html, /composerToolActions\.inert = !isOpen/);
  assert.match(html, /composerToolActions\.setAttribute\("aria-hidden", String\(!isOpen\)\)/);
  assert.match(html, /composerToolActions\.addEventListener\("click"/);
  assert.match(html, /setComposerToolMenuOpen\(false, true\)/);
  assert.match(html, /!composerToolMenu\.contains\(event\.target\)/);
  assert.match(html, /event\.key === "Escape" && composerToolMenu\.classList\.contains\("is-open"\)/);
  assert.match(html, /#composer \.tools,#composer \.tl\{overflow:visible!important\}/);
  assert.match(html, /#composer \.composer-tool-menu\{position:relative;z-index:90/);
  assert.match(html, /#composer \.composer-tool-menu\.is-open \.composer-tool-actions\{max-height:280px;overflow:visible\}/);
  assert.match(html, /\[data-device=mobile\] #composer \.tl\{overflow:visible!important;overflow-x:visible!important;overflow-y:visible!important\}/);
  assert.match(html, /@media\(prefers-reduced-motion:reduce\)\{\.composer-tool-actions/);
});
