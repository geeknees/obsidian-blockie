// ABOUTME: Tests wallet address discovery and reading-mode replacement helpers.
// ABOUTME: Keeps DOM-free integration behavior verifiable in Node's test runner.
const assert = require("node:assert/strict");
const test = require("node:test");

const { __test__ } = require("../../main.js");

test("finds standalone wallet addresses without consuming surrounding text", () => {
  const note = [
    "Treasury: 0xA0B86991C6218B36C1D19D4A2E9EB0CE3606EB48.",
    "Too short: 0x1234.",
    "Embedded: x0xA0B86991C6218B36C1D19D4A2E9EB0CE3606EB48x.",
  ].join(" ");

  assert.deepEqual(__test__.findWalletAddresses(note), [
    {
      address: "0xA0B86991C6218B36C1D19D4A2E9EB0CE3606EB48",
      from: 10,
      to: 52,
    },
  ]);
});

test("wraps reading-mode HTML with blockie markup while preserving text", () => {
  const html = __test__.decorateTextWithBlockies(
    "Pay 0xA0B86991C6218B36C1D19D4A2E9EB0CE3606EB48 today",
    { size: 8 },
  );

  assert.match(html, /^Pay /);
  assert.match(html, /class="wallet-blockie-reading-address"/);
  assert.match(html, /0xA0B86991C6218B36C1D19D4A2E9EB0CE3606EB48/);
  assert.match(html, /<\/span> today$/);
});

test("puts the address text after the blockie by default", () => {
  const html = __test__.decorateTextWithBlockies(
    "0xA0B86991C6218B36C1D19D4A2E9EB0CE3606EB48",
  );
  const iconIndex = html.indexOf("wallet-blockie-reading-icon");
  const textIndex = html.indexOf("wallet-blockie-reading-text");

  assert.notEqual(iconIndex, -1);
  assert.notEqual(textIndex, -1);
  assert.equal(iconIndex < textIndex, true);
});

test("places Live Preview widgets at a point so matched address text remains visible", () => {
  assert.deepEqual(__test__.getLivePreviewWidgetRange(5, 47, { iconSide: "before" }), {
    from: 5,
    to: 5,
  });
  assert.deepEqual(__test__.getLivePreviewWidgetRange(5, 47, { iconSide: "after" }), {
    from: 47,
    to: 47,
  });
});

test("escapes text when creating reading-mode markup", () => {
  const html = __test__.decorateTextWithBlockies(
    "< 0xA0B86991C6218B36C1D19D4A2E9EB0CE3606EB48 >",
    { size: 8 },
  );

  assert.match(html, /^&lt; /);
  assert.match(html, / &gt;$/);
});
