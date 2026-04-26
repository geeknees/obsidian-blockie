// ABOUTME: Verifies deterministic blockie generation for wallet address seeds.
// ABOUTME: Covers address normalization and SVG output used by the plugin UI.
const assert = require("node:assert/strict");
const test = require("node:test");

const { __test__ } = require("../../main.js");

test("normalizes valid Ethereum wallet addresses to lowercase seeds", () => {
  assert.equal(
    __test__.normalizeWalletAddress("0xA0B86991C6218B36C1D19D4A2E9EB0CE3606EB48"),
    "0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48",
  );
});

test("rejects non-wallet address strings", () => {
  assert.equal(__test__.normalizeWalletAddress("0x1234"), null);
  assert.equal(
    __test__.normalizeWalletAddress("not0xA0B86991C6218B36C1D19D4A2E9EB0CE3606EB48"),
    null,
  );
});

test("creates stable blockie data for the same address", () => {
  const address = "0xA0B86991C6218B36C1D19D4A2E9EB0CE3606EB48";
  const first = __test__.createBlockie(address, { size: 8 });
  const second = __test__.createBlockie(address, { size: 8 });

  assert.deepEqual(first, second);
  assert.equal(first.cells.length, 64);
  assert.match(first.color, /^hsl\(\d+,\d+(?:\.\d+)?%,\d+(?:\.\d+)?%\)$/);
});

test("renders an accessible SVG string for a wallet blockie", () => {
  const svg = __test__.renderBlockieSvgString(
    "0xA0B86991C6218B36C1D19D4A2E9EB0CE3606EB48",
    { size: 8 },
  );

  assert.match(svg, /^<svg /);
  assert.match(svg, /role="img"/);
  assert.match(svg, /Wallet blockie/);
  assert.match(svg, /<rect /);
});
