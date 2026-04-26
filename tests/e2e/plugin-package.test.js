// ABOUTME: Verifies the plugin package has the files Obsidian loads directly.
// ABOUTME: Checks metadata and smoke-loads the CommonJS entrypoint.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

const root = path.resolve(__dirname, "../..");

test("ships Obsidian plugin files at the repository root", () => {
  for (const file of ["manifest.json", "main.js", "styles.css", "versions.json"]) {
    assert.equal(fs.existsSync(path.join(root, file)), true, `${file} is missing`);
  }
});

test("includes a license for public plugin distribution", () => {
  const license = fs.readFileSync(path.join(root, "LICENSE"), "utf8");

  assert.match(license, /MIT License/);
  assert.match(license, /Copyright/);
});

test("declares an installable Obsidian plugin manifest", () => {
  const manifest = JSON.parse(
    fs.readFileSync(path.join(root, "manifest.json"), "utf8"),
  );

  assert.equal(manifest.id, "wallet-blockies");
  assert.equal(manifest.name, "Wallet Blockies");
  assert.equal(manifest.author, "geeknees");
  assert.equal(manifest.isDesktopOnly, false);
  assert.match(manifest.description, /blockie/i);
});

test("maps the current plugin version to its minimum Obsidian version", () => {
  const manifest = JSON.parse(
    fs.readFileSync(path.join(root, "manifest.json"), "utf8"),
  );
  const versions = JSON.parse(
    fs.readFileSync(path.join(root, "versions.json"), "utf8"),
  );

  assert.equal(versions[manifest.version], manifest.minAppVersion);
});

test("documents the public GitHub repository for release and beta install", () => {
  const readme = fs.readFileSync(path.join(root, "README.md"), "utf8");
  const releaseGuide = fs.readFileSync(path.join(root, "RELEASE.md"), "utf8");

  assert.match(readme, /geeknees\/obsidian-blockie/);
  assert.match(releaseGuide, /"repo": "geeknees\/obsidian-blockie"/);
  assert.match(releaseGuide, /https:\/\/github\.com\/geeknees\/obsidian-blockie/);
});

test("includes Japanese README usage guidance", () => {
  const readme = fs.readFileSync(path.join(root, "README.md"), "utf8");

  assert.match(readme, /## 日本語/);
  assert.match(readme, /ウォレットアドレス/);
  assert.match(readme, /BRAT/);
});

test("entrypoint can be loaded by Node for pure helper testing", () => {
  const pluginModule = require("../../main.js");

  assert.equal(typeof pluginModule, "function");
  assert.equal(typeof pluginModule.__test__.findWalletAddresses, "function");
});
