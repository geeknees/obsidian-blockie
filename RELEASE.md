# Release Checklist

Use this checklist before publishing a GitHub release or submitting the plugin to the Obsidian community plugin list.

## Local Verification

1. Run `npm test`.
2. Run `node --check main.js`.
3. Install the plugin manually in a test vault.
4. Confirm Live Preview shows `[blockie] address` without hiding the address text.
5. Confirm Reading mode shows `[blockie] address` without hiding the address text.
6. Confirm settings changes persist after reloading Obsidian.

## GitHub Release

1. Confirm `manifest.json` and `package.json` have the same `version`.
2. Confirm `versions.json` maps the release version to `manifest.json` `minAppVersion`.
3. Create a GitHub release with a tag that exactly matches `manifest.json` `version`.
4. Do not prefix the tag with `v`.
5. Upload these release assets:
   - `main.js`
   - `manifest.json`
   - `styles.css`

## BRAT Beta

Ask testers to install BRAT and add the GitHub repository path:

```text
geeknees/obsidian-blockie
```

Repository URL: https://github.com/geeknees/obsidian-blockie

## Obsidian Community Plugin Submission

Add an entry to `obsidianmd/obsidian-releases` `community-plugins.json`:

```json
{
  "id": "wallet-blockies",
  "name": "Wallet Blockies",
  "author": "geeknees",
  "description": "Shows inline blockie identicons for Ethereum wallet addresses.",
  "repo": "geeknees/obsidian-blockie"
}
```

Use the PR title:

```text
Add plugin: Wallet Blockies
```
