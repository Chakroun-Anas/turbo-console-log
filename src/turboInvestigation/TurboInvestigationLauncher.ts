import * as vscode from 'vscode';

/**
 * Stands in for the panel until its first opening: only a tree view can hold a
 * badge before anyone opens it.
 */
export class TurboInvestigationLauncher
  implements vscode.TreeDataProvider<string>
{
  public static readonly viewType = 'turboConsoleLogInvestigationLauncher';

  getTreeItem(label: string): vscode.TreeItem {
    return new vscode.TreeItem(label);
  }

  getChildren(): string[] {
    return ['Turbo Investigation'];
  }
}
