// ABOUTME: Obsidian plugin entrypoint for inline wallet address blockie icons.
// ABOUTME: Provides deterministic blockie rendering helpers and editor decorations.
const obsidian = optionalRequire("obsidian");
const codeMirrorView = optionalRequire("@codemirror/view");

const PluginBase = obsidian?.Plugin ?? class {};
const PluginSettingTabBase = obsidian?.PluginSettingTab ?? class {};
const MarkdownRenderChildBase = obsidian?.MarkdownRenderChild ?? class {
  constructor(containerEl) {
    this.containerEl = containerEl;
  }
};
const Setting = obsidian?.Setting;
const Decoration = codeMirrorView?.Decoration;
const MatchDecorator = codeMirrorView?.MatchDecorator;
const ViewPlugin = codeMirrorView?.ViewPlugin;
const WidgetType = codeMirrorView?.WidgetType ?? class {};

const WALLET_ADDRESS_PATTERN = "\\b0x[a-fA-F0-9]{40}\\b";
const DEFAULT_SETTINGS = {
  showInLivePreview: true,
  showInReadingMode: true,
  iconSizeRem: 1,
  iconSide: "before",
};

function optionalRequire(moduleName) {
  try {
    return require(moduleName);
  } catch (_error) {
    return null;
  }
}

class WalletBlockiesPlugin extends PluginBase {
  async onload() {
    await this.loadSettings();

    if (this.settings.showInLivePreview && canUseCodeMirrorDecorations()) {
      this.registerEditorExtension(createWalletBlockieExtension(() => this.settings));
    }

    if (this.settings.showInReadingMode && this.registerMarkdownPostProcessor) {
      this.registerMarkdownPostProcessor((element, context) => {
        context.addChild(new WalletBlockieRenderChild(element, this.settings));
      });
    }

    if (this.addSettingTab && obsidian?.PluginSettingTab && Setting) {
      this.addSettingTab(new WalletBlockiesSettingTab(this.app, this));
    }
  }

  async loadSettings() {
    const loaded = this.loadData ? await this.loadData() : {};
    this.settings = { ...DEFAULT_SETTINGS, ...loaded };
  }

  async saveSettings() {
    if (this.saveData) {
      await this.saveData(this.settings);
    }
    if (this.app?.workspace?.updateOptions) {
      this.app.workspace.updateOptions();
    }
  }
}

class WalletBlockieRenderChild extends MarkdownRenderChildBase {
  onload() {
    replaceTextNodesWithBlockies(this.containerEl, this.settings);
  }
}

class WalletBlockiesSettingTab extends PluginSettingTabBase {
  constructor(app, plugin) {
    super(app, plugin);
    this.plugin = plugin;
  }

  display() {
    const { containerEl } = this;
    containerEl.empty();
    containerEl.createEl("h2", { text: "Wallet Blockies" });

    new Setting(containerEl)
      .setName("Show in Live Preview")
      .setDesc("Display blockies beside wallet addresses while editing notes.")
      .addToggle((toggle) => {
        toggle
          .setValue(this.plugin.settings.showInLivePreview)
          .onChange(async (value) => {
            this.plugin.settings.showInLivePreview = value;
            await this.plugin.saveSettings();
          });
      });

    new Setting(containerEl)
      .setName("Show in Reading mode")
      .setDesc("Display blockies beside wallet addresses in rendered notes.")
      .addToggle((toggle) => {
        toggle
          .setValue(this.plugin.settings.showInReadingMode)
          .onChange(async (value) => {
            this.plugin.settings.showInReadingMode = value;
            await this.plugin.saveSettings();
          });
      });

    new Setting(containerEl)
      .setName("Icon size")
      .setDesc("Size of each blockie in rem units.")
      .addSlider((slider) => {
        slider
          .setLimits(0.75, 2, 0.05)
          .setDynamicTooltip()
          .setValue(this.plugin.settings.iconSizeRem)
          .onChange(async (value) => {
            this.plugin.settings.iconSizeRem = value;
            await this.plugin.saveSettings();
          });
      });

    new Setting(containerEl)
      .setName("Icon side")
      .setDesc("Place the blockie before or after the wallet address.")
      .addDropdown((dropdown) => {
        dropdown
          .addOption("before", "Before")
          .addOption("after", "After")
          .setValue(this.plugin.settings.iconSide)
          .onChange(async (value) => {
            this.plugin.settings.iconSide = value === "after" ? "after" : "before";
            await this.plugin.saveSettings();
          });
      });
  }
}

class WalletBlockieWidget extends WidgetType {
  constructor(address, settings) {
    super();
    this.address = address;
    this.settings = compactWidgetSettings(settings);
  }

  eq(other) {
    return (
      other.address === this.address &&
      other.settings.iconSizeRem === this.settings.iconSizeRem &&
      other.settings.iconSide === this.settings.iconSide
    );
  }

  toDOM(view) {
    const doc = view.dom.ownerDocument;
    return createBlockieDomElement(this.address, this.settings, doc);
  }

  ignoreEvent() {
    return false;
  }
}

function canUseCodeMirrorDecorations() {
  return Boolean(Decoration && MatchDecorator && ViewPlugin && WidgetType);
}

function createWalletBlockieExtension(getSettings) {
  const matcher = new MatchDecorator({
    regexp: new RegExp(WALLET_ADDRESS_PATTERN, "g"),
    decorate: (add, from, to, match) => {
      const settings = compactWidgetSettings(getSettings());
      const range = getLivePreviewWidgetRange(from, to, settings);
      add(
        range.from,
        range.to,
        Decoration.widget({
          widget: new WalletBlockieWidget(match[0], settings),
          side: settings.iconSide === "after" ? 1 : -1,
        }),
      );
    },
  });

  return ViewPlugin.fromClass(
    class {
      constructor(view) {
        this.decorations = matcher.createDeco(view);
      }

      update(update) {
        this.decorations = matcher.updateDeco(update, this.decorations);
      }
    },
    {
      decorations: (plugin) => plugin.decorations,
    },
  );
}

function compactWidgetSettings(settings = DEFAULT_SETTINGS) {
  return {
    iconSizeRem: Number.isFinite(settings.iconSizeRem)
      ? settings.iconSizeRem
      : DEFAULT_SETTINGS.iconSizeRem,
    iconSide: settings.iconSide === "after" ? "after" : "before",
  };
}

function getLivePreviewWidgetRange(from, to, settings = DEFAULT_SETTINGS) {
  const iconSide = compactWidgetSettings(settings).iconSide;
  const position = iconSide === "after" ? to : from;
  return { from: position, to: position };
}

function normalizeWalletAddress(value) {
  if (typeof value !== "string") {
    return null;
  }

  const trimmed = value.trim();
  if (!new RegExp(`^${WALLET_ADDRESS_PATTERN}$`).test(trimmed)) {
    return null;
  }

  return trimmed.toLowerCase();
}

function findWalletAddresses(text) {
  if (typeof text !== "string" || text.length === 0) {
    return [];
  }

  const matches = [];
  const regexp = new RegExp(WALLET_ADDRESS_PATTERN, "g");
  for (const match of text.matchAll(regexp)) {
    matches.push({
      address: match[0],
      from: match.index,
      to: match.index + match[0].length,
    });
  }
  return matches;
}

function createBlockie(address, options = {}) {
  const seed = normalizeWalletAddress(address);
  if (!seed) {
    throw new Error("A valid Ethereum wallet address is required.");
  }

  const random = createSeededRandom(seed);
  const size = options.size || 8;

  return {
    size,
    cells: createImageData(size, random),
    color: options.color || createColor(random),
    bgcolor: options.bgcolor || createColor(random),
    spotcolor: options.spotcolor || createColor(random),
  };
}

function createSeededRandom(seed) {
  const randseed = [0, 0, 0, 0];

  for (let index = 0; index < seed.length; index += 1) {
    randseed[index % 4] =
      (randseed[index % 4] << 5) - randseed[index % 4] + seed.charCodeAt(index);
  }

  return function random() {
    const t = randseed[0] ^ (randseed[0] << 11);
    randseed[0] = randseed[1];
    randseed[1] = randseed[2];
    randseed[2] = randseed[3];
    randseed[3] = randseed[3] ^ (randseed[3] >> 19) ^ t ^ (t >> 8);
    return (randseed[3] >>> 0) / ((1 << 31) >>> 0);
  };
}

function createColor(random) {
  const hue = Math.floor(random() * 360);
  const saturation = random() * 60 + 40;
  const lightness = (random() + random() + random() + random()) * 25;
  return `hsl(${hue},${saturation}%,${lightness}%)`;
}

function createImageData(size, random) {
  const dataWidth = Math.ceil(size / 2);
  const mirrorWidth = size - dataWidth;
  const data = [];

  for (let y = 0; y < size; y += 1) {
    let row = [];
    for (let x = 0; x < dataWidth; x += 1) {
      row[x] = Math.floor(random() * 2.3);
    }
    const mirrored = row.slice(0, mirrorWidth).reverse();
    row = row.concat(mirrored);
    data.push(...row);
  }

  return data;
}

function renderBlockieSvgString(address, options = {}) {
  const blockie = createBlockie(address, options);
  const title = `Wallet blockie for ${normalizeWalletAddress(address)}`;
  const rects = [
    `<rect width="${blockie.size}" height="${blockie.size}" fill="${escapeAttribute(blockie.bgcolor)}"/>`,
  ];

  blockie.cells.forEach((cell, index) => {
    if (cell === 0) {
      return;
    }

    const x = index % blockie.size;
    const y = Math.floor(index / blockie.size);
    const fill = cell === 1 ? blockie.color : blockie.spotcolor;
    rects.push(
      `<rect x="${x}" y="${y}" width="1" height="1" fill="${escapeAttribute(fill)}"/>`,
    );
  });

  return [
    `<svg class="wallet-blockie-svg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${blockie.size} ${blockie.size}" role="img" aria-label="${escapeAttribute(title)}">`,
    `<title>${escapeHtml(title)}</title>`,
    rects.join(""),
    "</svg>",
  ].join("");
}

function createBlockieDomElement(address, settings = DEFAULT_SETTINGS, doc = document) {
  const wrapper = doc.createElement("span");
  wrapper.className = "wallet-blockie-widget";
  wrapper.style.setProperty("--wallet-blockie-size", `${settings.iconSizeRem}rem`);
  wrapper.title = normalizeWalletAddress(address) || address;
  wrapper.innerHTML = renderBlockieSvgString(address);
  return wrapper;
}

function decorateTextWithBlockies(text, settings = DEFAULT_SETTINGS) {
  const matches = findWalletAddresses(text);
  if (matches.length === 0) {
    return escapeHtml(text);
  }

  let cursor = 0;
  const parts = [];
  for (const match of matches) {
    parts.push(escapeHtml(text.slice(cursor, match.from)));
    parts.push(renderReadingAddress(match.address, settings));
    cursor = match.to;
  }
  parts.push(escapeHtml(text.slice(cursor)));
  return parts.join("");
}

function renderReadingAddress(address, settings) {
  const icon = `<span class="wallet-blockie-reading-icon" style="--wallet-blockie-size: ${escapeAttribute(
    String(compactWidgetSettings(settings).iconSizeRem),
  )}rem">${renderBlockieSvgString(address)}</span>`;
  const text = `<span class="wallet-blockie-reading-text">${escapeHtml(address)}</span>`;
  const content = settings.iconSide === "after" ? `${text}${icon}` : `${icon}${text}`;
  return `<span class="wallet-blockie-reading-address">${content}</span>`;
}

function replaceTextNodesWithBlockies(root, settings = DEFAULT_SETTINGS) {
  if (!root?.ownerDocument) {
    return;
  }

  const doc = root.ownerDocument;
  const nodeFilter = doc.defaultView?.NodeFilter ?? NodeFilter;
  const walker = doc.createTreeWalker(root, nodeFilter.SHOW_TEXT, {
    acceptNode(node) {
      if (!node.nodeValue || findWalletAddresses(node.nodeValue).length === 0) {
        return nodeFilter.FILTER_REJECT;
      }

      if (hasSkippedAncestor(node, root)) {
        return nodeFilter.FILTER_REJECT;
      }

      return nodeFilter.FILTER_ACCEPT;
    },
  });

  const nodes = [];
  while (walker.nextNode()) {
    nodes.push(walker.currentNode);
  }

  for (const node of nodes) {
    const template = doc.createElement("template");
    template.innerHTML = decorateTextWithBlockies(node.nodeValue, settings);
    node.parentNode.replaceChild(template.content, node);
  }
}

function hasSkippedAncestor(node, root) {
  const skippedTags = new Set(["A", "SCRIPT", "STYLE", "TEXTAREA", "INPUT"]);
  let current = node.parentElement;

  while (current && current !== root) {
    if (skippedTags.has(current.tagName)) {
      return true;
    }
    current = current.parentElement;
  }

  return false;
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function escapeAttribute(value) {
  return escapeHtml(value).replaceAll("`", "&#96;");
}

module.exports = WalletBlockiesPlugin;
module.exports.__test__ = {
  DEFAULT_SETTINGS,
  WALLET_ADDRESS_PATTERN,
  normalizeWalletAddress,
  findWalletAddresses,
  createBlockie,
  createSeededRandom,
  createImageData,
  renderBlockieSvgString,
  decorateTextWithBlockies,
  getLivePreviewWidgetRange,
};
