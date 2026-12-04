const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");

const html = fs.readFileSync(require.resolve("../public/index.html"), "utf8");
const app = fs.readFileSync(require.resolve("../public/app.js"), "utf8");
const edge = fs.readFileSync(require.resolve("../supabase/functions/mahi-ai-chat/index.ts"), "utf8");

test("the production composer exposes a working Think toggle", () => {
  assert.match(html, /id="thinkModeButton"/);
  assert.match(app, /thinkModeButton: \$\("thinkModeButton"\)/);
  assert.match(app, /setThinkModeEnabled\(!thinkModeEnabled\)/);
  assert.match(app, /classList\.toggle\("on", thinkModeEnabled\)/);
});

test("Think mode is sent to the server even when a model picker selection exists", () => {
  assert.match(app, /think_mode: useThinkMode,/);
  assert.match(app, /selected_model: useThinkMode \|\| selectedModel === "auto" \? "" : selectedModel/);
  assert.match(edge, /const requestedTaskMode: TaskMode = input\?\.think_mode === true/);
  assert.match(edge, /const thinkMode = requestedTaskMode === "think"/);
});

test("Think mode requests every eligible configured provider and keeps one combined answer", () => {
  assert.match(edge, /const orderedProviders = providerOrder\(task, hasInlineAttachments, hasInlineImages, displayUserText, false\)/);
  assert.match(edge, /const configuredProviders = applyProviderPrefs\(orderedProviders, routingConfig\)/);
  assert.match(edge, /Promise\.all\(available\.map\(/);
  assert.match(edge, /FINAL SYNTHESIS/);
  assert.match(edge, /Produce one best answer to the user's actual request/);
  assert.match(edge, /Think mode · comparing possible answers/);
});

test("provider identities and quota errors are not sent in user-facing chat messages", () => {
  assert.match(edge, /return "Try again\."/);
  assert.doesNotMatch(edge, /configured AI providers have reached|provider quota\/rate limit|add another working provider API key/);
  assert.doesNotMatch(app, /OpenRouter|Openference|AnonRouter|UnoRouter|Venice AI|OneAI API/i);
});
