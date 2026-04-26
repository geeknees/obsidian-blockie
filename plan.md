# Wallet Blockies Plugin Plan

## High-Level Solution

Build an Obsidian plugin that detects Ethereum-style wallet addresses and displays deterministic inline blockie identicons beside them in Live Preview and Reading mode. Keep the first version dependency-light by shipping a directly loadable `main.js` and porting the small blockies algorithm instead of depending on the archived `ethereum/blockies` package.

## Impacted Files

- `manifest.json`
- `main.js`
- `styles.css`
- `package.json`
- `README.md`
- `tests/unit/blockies.test.js`
- `tests/integration/address-decoration.test.js`
- `tests/e2e/plugin-package.test.js`

## Implementation Steps

1. Add Obsidian plugin metadata and package scripts.
2. Implement deterministic wallet address matching and blockie SVG rendering.
3. Register CodeMirror decorations for Live Preview.
4. Register a Markdown post processor for Reading mode.
5. Add focused unit, integration, and end-to-end tests using Node's built-in test runner.
6. Run all tests and fix issues until output is clean.
