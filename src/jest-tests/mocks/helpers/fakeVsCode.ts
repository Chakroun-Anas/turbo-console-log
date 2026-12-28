import { readFileSync } from 'fs';
import { join } from 'path';
import * as vscode from 'vscode';

type View = { id: string; when?: string };

/** Whether VS Code shows something, from the keys of its `when` clause. */
function isTrue(when: string, keys: Record<string, unknown>): boolean {
  return when.split(' && ').every((clause) => {
    const isNegated = clause.startsWith('!');
    return Boolean(keys[clause.replace('!', '')]) !== isNegated;
  });
}

/** The views of the manifest that VS Code shows when these context keys are set. */
export function viewsShownWith(keys: Record<string, unknown>): string[] {
  // Read here and not above: many suites import the helpers with a fake `fs`.
  const manifest = JSON.parse(
    readFileSync(join(__dirname, '../../../../package.json'), 'utf8'),
  );
  return (Object.values(manifest.contributes.views) as View[][])
    .flat()
    .filter(({ when }) => !when || isTrue(when, keys))
    .map(({ id }) => id);
}

/**
 * A machine with VS Code: it keeps the global state from one window to the
 * next, and tells which views show from the real `when` clauses.
 */
export function makeFakeVsCode(initialState: Record<string, unknown> = {}) {
  const state = new Map<string, unknown>(Object.entries(initialState));
  let contextKeys: Record<string, unknown> = {};
  let handlers = new Map<string, (...args: unknown[]) => unknown>();
  let executed: string[] = [];
  const treeViews = new Map<string, { badge?: { value: number } }>();
  const webviewProviders = new Map<string, vscode.WebviewViewProvider>();

  const context = {
    subscriptions: [],
    extensionPath: '/mock',
    globalState: {
      get: (key: string) => state.get(key),
      update: async (key: string, value: unknown) => {
        if (value === undefined) state.delete(key);
        else state.set(key, value);
      },
      keys: () => [...state.keys()],
    },
  } as unknown as vscode.ExtensionContext;

  (vscode.commands.registerCommand as jest.Mock).mockImplementation(
    (name: string, handler: (...args: unknown[]) => unknown) => {
      handlers.set(name, handler);
      return { dispose: jest.fn() };
    },
  );
  (vscode.commands.executeCommand as jest.Mock).mockImplementation(
    async (name: string, ...args: unknown[]) => {
      if (name === 'setContext') {
        contextKeys[args[0] as string] = args[1];
        return;
      }
      executed.push(name);
      return handlers.get(name)?.(...args);
    },
  );
  (vscode.window.createTreeView as jest.Mock).mockImplementation(
    (id: string) => {
      const view: { badge?: { value: number } } & Record<string, unknown> = {
        visible: false,
        onDidChangeVisibility: jest.fn(() => ({ dispose: jest.fn() })),
      };
      treeViews.set(id, view);
      return view;
    },
  );
  (
    vscode.window.registerWebviewViewProvider as unknown as jest.Mock
  ).mockImplementation((id: string, provider: vscode.WebviewViewProvider) => {
    webviewProviders.set(id, provider);
    return { dispose: jest.fn() };
  });

  return {
    context,
    state,
    /** The same machine, in a window that was just opened. */
    openWindow(version: string) {
      contextKeys = {};
      handlers = new Map();
      executed = [];
      (vscode.extensions.getExtension as jest.Mock).mockReturnValue({
        packageJSON: { version },
      });
    },
    shownViews: () => viewsShownWith(contextKeys),
    badgeOf: (viewId: string) => treeViews.get(viewId)?.badge,
    webviewProvider: (viewId: string) => webviewProviders.get(viewId),
    run: (name: string) => vscode.commands.executeCommand(name),
    /** The commands that ran, context keys aside. */
    executed: () => executed,
  };
}

/** A web view on screen, and what its page can do. */
export function makeWebviewView() {
  let onMessage: (message: unknown) => unknown = () => undefined;
  let onVisibility: () => unknown = () => undefined;
  const view = {
    visible: true,
    webview: {
      html: '',
      options: {},
      onDidReceiveMessage: (listener: (message: unknown) => unknown) => {
        onMessage = listener;
        return { dispose: jest.fn() };
      },
    },
    onDidChangeVisibility: (listener: () => unknown) => {
      onVisibility = listener;
      return { dispose: jest.fn() };
    },
    onDidDispose: jest.fn(() => ({ dispose: jest.fn() })),
  };
  return {
    view: view as unknown as vscode.WebviewView,
    html: () => view.webview.html,
    send: async (message: unknown) => onMessage(message),
    /** The user goes to another side bar. */
    hide: () => {
      view.visible = false;
      onVisibility();
    },
  };
}
