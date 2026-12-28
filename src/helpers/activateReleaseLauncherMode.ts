import * as vscode from 'vscode';

export function activateReleaseLauncherMode(
  context: vscode.ExtensionContext,
  releaseLauncherView: vscode.TreeView<string>,
): void {
  const visibilityDisposable = releaseLauncherView.onDidChangeVisibility(
    (e: vscode.TreeViewVisibilityChangeEvent) => {
      if (!e.visible) return;
      // Seen: VS Code would show it again each time "What's New" brings the icon back.
      releaseLauncherView.badge = undefined;
      vscode.commands.executeCommand(
        'setContext',
        'turboConsoleLog:isReleaseLauncherMode',
        false,
      );
    },
  );
  context.subscriptions.push(visibilityDisposable);

  releaseLauncherView.badge = { value: 1, tooltip: 'New Release Available' };

  vscode.commands.executeCommand(
    'setContext',
    'turboConsoleLog:isInitialized',
    true,
  );
  vscode.commands.executeCommand(
    'setContext',
    'turboConsoleLog:isReleaseLauncherMode',
    true,
  );
  vscode.commands.executeCommand(
    'setContext',
    'turboConsoleLog:isNewRelease',
    true,
  );
}
