const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");

const html = fs.readFileSync(require.resolve("../public/index.html"), "utf8");
const edge = fs.readFileSync(require.resolve("../supabase/functions/mahi-ai-chat/index.ts"), "utf8");

test("the current composer exposes search, temporary chat, attachments and voice without work modes", () => {
  for (const id of ["newChat", "search", "tTemp", "in", "send", "attach", "file", "mic", "jumpLatest"]) {
    assert.ok(html.includes('id="' + id + '"'), "missing current chat control: " + id);
  }
  assert.doesNotMatch(html, /id="tMode"|taskModeMenu|Choose a work mode|TASK_MODES/);
  assert.doesNotMatch(html, /task_mode:/);
  assert.match(html, /think_mode: thinkModeEnabled/);
  assert.match(html, /searchMessages: q => Api\.rest/);
  assert.match(html, /function toggleTemp\(\)/);
  assert.match(html, /temporary_chat: S\.temp/);
});

test("the markdown renderer creates Copy and Run actions and delegates both actions", () => {
  assert.match(html, /data-run aria-label="Run code in preview"/);
  assert.match(html, /data-copy>Copy/);
  assert.match(html, /MAIN\.addEventListener\("click", e => \{/);
  assert.match(html, /closest\("\[data-run\]"\)/);
  assert.match(html, /closest\("\[data-copy\]"\)/);
  assert.match(html, /navigator\.clipboard\.writeText\(text\)/);
  assert.match(html, /function openCodePreview\(box\)/);
});

test("temporary chats are excluded from durable history and long-term memory", () => {
  assert.match(edge, /const temporaryChat = input\?\.temporary_chat === true/);
  assert.match(edge, /temporaryChat/);
  assert.match(edge, /persistConversation/);
  assert.match(edge, /userMemoryContext = \{ enabled: false, memories: \[\], recent_messages: \[\] \}/);
});

test("provider routing and credentials remain server-side", () => {
  assert.match(edge, /configuredSecret\(/);
  assert.match(edge, /providerIsConfigured\(/);
  assert.match(edge, /KNOWN_PROVIDERS/);
  assert.doesNotMatch(html, /GEMINI_API_KEY|OPENROUTER_API_KEY|GROQ_API_KEY|service_role/i);
});



test("the plus menu exposes all five actions in a body-level responsive popover", () => {
  for (const id of ["toolCamera", "toolMedia", "attach", "toolConnectors", "toolSkills"]) {
    assert.ok(html.includes('id="' + id + '"'), "missing composer tool: " + id);
  }
  assert.ok(html.includes("document.body.appendChild(composerToolActions)"));
  assert.ok(html.includes('composerToolActions.classList.add("is-portal-open")'));
  assert.ok(html.includes("function positionComposerToolActions()"));
  assert.ok(html.includes("window.visualViewport"));
  assert.ok(html.includes('composerToolActions.style.overflowY = fullHeight > availableHeight ? "auto" : "visible"'));
  assert.ok(html.includes("!composerToolActions.contains(event.target)"));
  assert.ok(html.includes("body > .composer-tool-actions.is-portal-open"));
});


test("composer tool actions use a consistent premium icon system and staggered entrance motion", () => {
  for (const id of ["toolCamera", "toolMedia", "attach", "toolConnectors", "toolSkills"]) {
    const index = html.indexOf('id="' + id + '"');
    const buttonStart = html.lastIndexOf("<button", index);
    const buttonEnd = html.indexOf("</button>", index) + "</button>".length;
    const button = html.slice(buttonStart, buttonEnd);
    assert.match(button, /class="composer-tool-icon"/, id + " has a dedicated icon well");
    assert.match(button, /<svg viewBox="0 0 24 24" fill="none" stroke="currentColor"/, id + " uses a consistent outline SVG");
  }
  assert.match(html, /composerToolActions\.dataset\.placement = openAbove \? "above" : "below"/);
  assert.match(html, /composerToolPopoverInAbove/);
  assert.match(html, /composerToolPopoverInBelow/);
  assert.match(html, /composerToolActionIn/);
  assert.match(html, /nth-child\(5\).*animation-delay: 215ms/s);
  assert.match(html, /prefers-reduced-motion: reduce/);
  assert.match(html, /#composerToolMenu\.is-open #toolMenuToggle svg/);
});
