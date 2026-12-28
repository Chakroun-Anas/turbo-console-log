import * as vscode from 'vscode';
import { readFromGlobalState } from './readFromGlobalState';
import { writeToGlobalState } from './writeToGlobalState';
import { GlobalStateKey } from '@/entities';

export const RELEASE_PANEL_VERSIONS = ['3.33.0'];

const THREE_DAYS_MS = 3 * 24 * 60 * 60 * 1000;

// Purely local decision, no backend round-trip. The panel is shown once per
// version, as long as the local guard is missing: after an update, or when the
// state was lost. A first install sets the guard at once
// (traceExtensionVersionHistory), and so does opening the panel
// (TurboReleasePanel).
//
// It also expires 3 days after this user first saw a version's release icon.
// Without this, the icon would stay in place of the freemium launcher until the
// user opens it (isNewRelease hides the launcher, see `when` in package.json).
export async function shouldShowReleasePanel(
  context: vscode.ExtensionContext,
  version: string,
): Promise<boolean> {
  if (!RELEASE_PANEL_VERSIONS.includes(version)) return false;

  const shownStateKey = `${GlobalStateKey.HAS_SHOWN_RELEASE_PANEL}${version}`;
  if (readFromGlobalState<boolean>(context, shownStateKey)) return false;

  const firstSeenStateKey = `${GlobalStateKey.RELEASE_PANEL_FIRST_SEEN}${version}`;
  const firstSeenAt = readFromGlobalState<number>(context, firstSeenStateKey);

  if (firstSeenAt === undefined) {
    await writeToGlobalState(context, firstSeenStateKey, Date.now());
    return true;
  }

  return Date.now() - firstSeenAt < THREE_DAYS_MS;
}
