import * as vscode from 'vscode';

export function activateProMode(): void {
  // A release that was still pending closes: its icon is for free users only.
  vscode.commands.executeCommand(
    'setContext',
    'turboConsoleLog:isNewRelease',
    false,
  );
  vscode.commands.executeCommand('setContext', 'turboConsoleLog:isPro', true);
  vscode.commands.executeCommand(
    'setContext',
    'turboConsoleLog:isInitialized',
    true,
  );
}
