import * as vscode from 'vscode';
import { GlobalStateKey } from '@/entities';
import { readFromGlobalState } from '@/helpers/readFromGlobalState';
import { writeToGlobalState } from '@/helpers/writeToGlobalState';
import { isTurboInvestigationPresaleOpen } from './presale';
import { TurboInvestigationLauncher } from './TurboInvestigationLauncher';
import { TurboInvestigationPanel } from './TurboInvestigationPanel';

const BADGE_DURATION_MS = 7 * 24 * 60 * 60 * 1000;

// Its own context keys: the panel depends on none of those of Turbo Pro, the
// freemium panel and the release panel, and changes none of them.
const IS_SHOWN = 'turboConsoleLog:isInvestigationShown';
const IS_LAUNCHER_MODE = 'turboConsoleLog:isInvestigationLauncherMode';

function setContext(key: string, value: boolean): void {
  void vscode.commands.executeCommand('setContext', key, value);
}

/** Whether the icon still has its badge: never opened, for 7 days at most. */
function hasBadge(context: vscode.ExtensionContext): boolean {
  if (
    readFromGlobalState<boolean>(
      context,
      GlobalStateKey.TURBO_INVESTIGATION_HAS_OPENED,
    )
  ) {
    return false;
  }
  const firstSeenAt = readFromGlobalState<number>(
    context,
    GlobalStateKey.TURBO_INVESTIGATION_FIRST_SEEN,
  );
  if (firstSeenAt === undefined) {
    void writeToGlobalState(
      context,
      GlobalStateKey.TURBO_INVESTIGATION_FIRST_SEEN,
      Date.now(),
    );
    return true;
  }
  return Date.now() - firstSeenAt < BADGE_DURATION_MS;
}

/**
 * Right after an update, the window still has the views of the version before
 * and shows an error for each view it does not know. Every view it knows has a
 * command that focuses it.
 */
async function doesWindowKnowTheViews(): Promise<boolean> {
  const commands = await vscode.commands.getCommands(true);
  return commands.includes(`${TurboInvestigationPanel.viewType}.focus`);
}

async function showIcon(context: vscode.ExtensionContext): Promise<void> {
  if (!(await doesWindowKnowTheViews())) return;

  const launcher = vscode.window.createTreeView(
    TurboInvestigationLauncher.viewType,
    { treeDataProvider: new TurboInvestigationLauncher() },
  );
  context.subscriptions.push(
    launcher,
    launcher.onDidChangeVisibility(({ visible }) => {
      if (!visible) return;
      launcher.badge = undefined;
      setContext(IS_LAUNCHER_MODE, false);
    }),
    vscode.window.registerWebviewViewProvider(
      TurboInvestigationPanel.viewType,
      new TurboInvestigationPanel(context),
    ),
  );

  const isNew = hasBadge(context);
  if (isNew) {
    launcher.badge = { value: 1, tooltip: 'New: Turbo Investigation' };
  }
  setContext(IS_LAUNCHER_MODE, isNew);
  setContext(IS_SHOWN, true);
}

/**
 * Turbo Investigation's icon in the side bar and its panel, for everyone, until
 * the last day of its pre-orders. Never throws and never makes anyone wait:
 * whatever happens here, the rest of the extension starts as usual.
 */
export function activateTurboInvestigation(
  context: vscode.ExtensionContext,
): void {
  if (!isTurboInvestigationPresaleOpen()) return;
  showIcon(context).catch(() => undefined);
}
