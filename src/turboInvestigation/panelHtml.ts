// The frame around what the website serves. It starts with what this is about: a
// new VS Code extension, Turbo Investigation, which is not launched yet. It holds
// the only script of the page, and a content policy under which the served HTML
// can run nothing and load nothing.

export interface PanelFrame {
  /** Allows the frame's own script, and no other. */
  nonce: string;
  /** Where VS Code serves the packaged images from. */
  cspSource: string;
  iconUri: string;
}

export interface PanelContent {
  html: string;
  css: string;
}

export const OPEN_PAGE_COMMAND = 'openTurboInvestigation';

const FRAME_CSS = `
body {
  margin: 0;
  padding: 10px 14px 0;
  font-family: var(--vscode-font-family);
  font-size: 13px;
  line-height: 1.45;
  color: var(--vscode-foreground);
}
.ti-product {
  display: flex;
  align-items: center;
  gap: 12px;
  margin: 0 0 14px;
  padding: 0 0 12px;
  border-bottom: 1px solid color-mix(in srgb, var(--vscode-foreground) 16%, transparent);
}
.ti-product img {
  flex-shrink: 0;
  width: 46px;
  height: 28px;
}
.ti-product p {
  margin: 0;
}
.ti-name {
  font-size: 16px;
  font-weight: 600;
  line-height: 1.3;
}
.ti-launch {
  display: inline-block;
  margin-top: 5px;
  padding: 1px 7px;
  border-radius: 4px;
  background: #4f46e5;
  font-size: 11.5px;
  font-weight: 600;
  color: #ffffff;
}
`;

const MESSAGE_CSS = `
.ti-message {
  margin: 40px 0;
  text-align: center;
  color: var(--vscode-descriptionForeground);
}
`;

const FALLBACK_CSS = `
h1 {
  margin: 0 0 16px;
  font-size: 17px;
  font-weight: 600;
  line-height: 1.3;
  text-wrap: balance;
}
button {
  display: block;
  box-sizing: border-box;
  width: 100%;
  margin: 0 0 10px;
  padding: 9px 12px;
  border: none;
  border-radius: 6px;
  background: #4f46e5;
  font: 600 13.5px/1.35 var(--vscode-font-family);
  color: #ffffff;
  cursor: pointer;
}
button:hover {
  background: #4338ca;
}
button:focus-visible {
  outline: 2px solid var(--vscode-focusBorder);
  outline-offset: 2px;
}
p {
  margin: 4px 0 0;
  font-size: 11.5px;
}
p + p {
  color: var(--vscode-descriptionForeground);
}
`;

const messageOf = (text: string): PanelContent => ({
  html: `<p class="ti-message">${text}</p>`,
  css: MESSAGE_CSS,
});

export const LOADING_CONTENT = messageOf('Loading…');
export const CLOSED_CONTENT = messageOf('Pre-orders are closed.');

/** Shown when the website does not answer: the headline of its variant A. */
export const FALLBACK_CONTENT: PanelContent = {
  html: `<h1>Track every change automatically. Review it before you commit.</h1>
<button type="button" data-ti-cta>See Turbo Investigation</button>
<p>Launches mid January 2027. Pre-order the first year until 14 January.</p>
<p>By Anas Chakroun, founder of Turbo Console Log.</p>`,
  css: FALLBACK_CSS,
};

// Listens before VS Code does, which opens any link clicked in a webview: the
// button is the only way out of this page.
const FRAME_SCRIPT = `
const vscode = acquireVsCodeApi();
document.addEventListener('click', (event) => {
  const target = event.target instanceof Element ? event.target : null;
  if (target?.closest('a, area')) {
    event.preventDefault();
    event.stopImmediatePropagation();
  } else if (target?.closest('[data-ti-cta]')) {
    vscode.postMessage({ command: '${OPEN_PAGE_COMMAND}' });
  }
}, true);
`;

export function getPanelHtml(
  { nonce, cspSource, iconUri }: PanelFrame,
  { html, css }: PanelContent,
): string {
  const policy = [
    "default-src 'none'",
    "base-uri 'none'",
    "form-action 'none'",
    `img-src ${cspSource}`,
    "style-src 'unsafe-inline'",
    `script-src 'nonce-${nonce}'`,
  ].join('; ');

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta http-equiv="Content-Security-Policy" content="${policy}">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Turbo Investigation</title>
<style>${FRAME_CSS}</style>
<style>${css}</style>
</head>
<body>
<header class="ti-product">
<img src="${iconUri}" alt="">
<div>
<p class="ti-name">Turbo Investigation</p>
<p>New VS Code extension</p>
<span class="ti-launch">Launches mid January 2027</span>
</div>
</header>
<main>${html}</main>
<script nonce="${nonce}">${FRAME_SCRIPT}</script>
</body>
</html>`;
}
