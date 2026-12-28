import * as vscode from 'vscode';
import { activateReleaseLauncherMode } from '@/helpers/activateReleaseLauncherMode';
import { makeExtensionContext } from '@/jest-tests/mocks/helpers';

describe('activateReleaseLauncherMode', () => {
  let changeVisibility: (event: vscode.TreeViewVisibilityChangeEvent) => void;
  let releaseLauncherView: vscode.TreeView<string>;

  beforeEach(() => {
    releaseLauncherView = {
      badge: undefined,
      onDidChangeVisibility: jest.fn((listener) => {
        changeVisibility = listener;
        return { dispose: jest.fn() };
      }),
    } as unknown as vscode.TreeView<string>;
    activateReleaseLauncherMode(makeExtensionContext(), releaseLauncherView);
  });

  it('shows a badge until the release panel is opened', () => {
    expect(releaseLauncherView.badge?.value).toBe(1);

    changeVisibility({ visible: false });
    expect(releaseLauncherView.badge?.value).toBe(1);
  });

  it('clears the badge once the release panel is opened, so that it does not come back with the panel', () => {
    changeVisibility({ visible: true });

    expect(releaseLauncherView.badge).toBeUndefined();
  });
});
