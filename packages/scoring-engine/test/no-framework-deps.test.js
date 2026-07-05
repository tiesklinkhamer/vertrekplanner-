/**
 * Guards the core promise of this package: it must stay importable and
 * runnable with plain Node, no React/DOM, no bundler, no framework of
 * any kind. This is what makes it safe to drop into a future React
 * Native app unchanged. If this test ever fails, something got coupled
 * to the web app that shouldn't have been.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const srcDir = path.join(__dirname, "..", "src");
const forbidden = /\breact\b|\breact-dom\b|\bdocument\.|\bwindow\.|useState|useEffect|\bJSX\b/i;

test("no framework or DOM references anywhere in src/", () => {
  const files = fs.readdirSync(srcDir).filter((f) => f.endsWith(".js"));
  assert.ok(files.length > 0, "expected source files to check");
  for (const file of files) {
    const content = fs.readFileSync(path.join(srcDir, file), "utf-8");
    assert.doesNotMatch(content, forbidden, `${file} contains a framework/DOM reference`);
  }
});

test("package.json declares zero runtime dependencies", () => {
  const pkg = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "package.json"), "utf-8"));
  assert.deepEqual(pkg.dependencies ?? {}, {}, "scoring-engine must stay dependency-free");
});
