/**
 * The free panel shows the figures counted in its own window. VS Code shares globalState between its
 * windows, and replaces the copy a window holds each time any of them writes: what was just written
 * can be gone, or be the figures of another project, when the panel opens.
 */
import fs from 'fs';
import os from 'os';
import path from 'path';
import * as vscode from 'vscode';
import {
  initialWorkspaceLogsCount,
  WorkspaceLogMetadata,
} from '@/helpers/initialWorkspaceLogsCount/initialWorkspaceLogsCount';
import { TurboProShowcasePanel } from '@/pro/TurboProShowcasePanel/TurboProShowcasePanel';
import { makeExtensionContext } from '@/jest-tests/mocks/helpers';
import { extensionPropertiesMock } from '@/jest-tests/mocks/extensionPropertiesMock';

const OTHER_WINDOW: Partial<WorkspaceLogMetadata> = {
  totalLogs: 9,
  totalFiles: 1,
  repositories: [
    { name: 'other-project', path: '/other', logCount: 9, fileCount: 1 },
  ],
  logTypeDistribution: [{ type: 'console.log', count: 9, percentage: 100 }],
};

function memento(): vscode.Memento {
  const values = new Map<string, unknown>();
  return {
    keys: () => [...values.keys()],
    get: (key: string) => values.get(key),
    update: async (key: string, value: unknown) => {
      values.set(key, value);
    },
  } as vscode.Memento;
}

describe('the figures of the free panel', () => {
  const workspace = vscode.workspace as unknown as {
    workspaceFolders?: unknown;
  };
  let root: string;

  beforeEach(() => {
    root = fs.realpathSync(
      fs.mkdtempSync(path.join(os.tmpdir(), 'turbo-figures-')),
    );
    const project = path.join(root, 'this-project');
    fs.mkdirSync(project);
    fs.writeFileSync(path.join(project, 'cart.ts'), 'console.log(total);\n');
    workspace.workspaceFolders = [
      { uri: { fsPath: project }, name: 'this-project', index: 0 },
    ];
  });

  afterEach(() => {
    delete workspace.workspaceFolders;
    fs.rmSync(root, { recursive: true, force: true });
  });

  it.each([
    ['lost what this window wrote', undefined],
    ['holds the figures of another window', OTHER_WINDOW],
  ])('are those of its window when globalState %s', async (_case, held) => {
    const context = makeExtensionContext({
      globalState: {
        ...memento(),
        get: (key: string) =>
          key === 'WORKSPACE_LOG_METADATA' ? held : undefined,
      } as unknown as vscode.ExtensionContext['globalState'],
      workspaceState: memento(),
    });
    const launcherView = {
      badge: undefined,
    } as unknown as vscode.TreeView<string>;
    await initialWorkspaceLogsCount(
      extensionPropertiesMock,
      launcherView,
      context,
    );

    const view = {
      webview: { options: {}, html: '', onDidReceiveMessage: jest.fn() },
      onDidChangeVisibility: jest.fn(),
    } as unknown as vscode.WebviewView;
    new TurboProShowcasePanel(
      context,
      launcherView,
      '3.33.0',
    ).resolveWebviewView(view);

    expect(launcherView.badge?.value).toBe(1);
    expect(view.webview.html).toContain('this-project');
    expect(view.webview.html).not.toContain('other-project');
  });
});
