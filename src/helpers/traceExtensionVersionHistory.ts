import type { ExtensionContext } from 'vscode';
import { GlobalStateKey } from '@/entities';
import { readFromGlobalState } from './readFromGlobalState';
import { writeToGlobalState } from './writeToGlobalState';
import { resolveReleaseVersion } from './resolveReleaseVersion';
import { createTelemetryService } from '@/telemetry';
import { showNotification, NotificationEvent } from '@/notifications';

// What a first install already holds here: updateUserActivityStatus runs before.
const KEYS_OF_A_FIRST_START: string[] = [
  GlobalStateKey.USER_ACTIVITY_STATUS,
  GlobalStateKey.ACTIVITY_CHECK_START_DATE,
  GlobalStateKey.EXTENSION_VERSION_HISTORY,
];

/**
 * Whether an older version left anything on this machine. Versions before
 * v3.9.0 kept no version history, but they kept other things.
 */
function hasStateOfAnOlderVersion(context: ExtensionContext): boolean {
  return context.globalState
    .keys()
    .some((key) => !KEYS_OF_A_FIRST_START.includes(key));
}

/**
 * Traces extension version history by maintaining an array of versions the user has installed.
 * This enables reliable "new user" vs "existing user" detection that works
 * independently of whether notifications were shown (important for contextual notifications).
 *
 * Also handles:
 * - Telemetry reporting for fresh installs and updates
 * - Fresh install welcome notification
 * - User journey initialization
 *
 * Migration logic:
 * - If version history doesn't exist, initialize with current version
 * - It is an update when an older version left anything in the global state
 * - Otherwise it is a fresh install, which never shows the release panel by itself
 * - If version history exists, append current version if not already present
 *
 * @param context - VS Code extension context
 * @param currentVersion - Current extension version (e.g., '3.9.0')
 */
export function traceExtensionVersionHistory(
  context: ExtensionContext,
  currentVersion: string,
): void {
  // Read existing version history
  let versionHistory = readFromGlobalState<string[]>(
    context,
    GlobalStateKey.EXTENSION_VERSION_HISTORY,
  );

  let isFreshInstall = false;
  let isUpdate = false;

  if (!versionHistory || versionHistory.length === 0) {
    // Version history doesn't exist - this is the first time running v3.9.0+
    versionHistory = [currentVersion];
    isUpdate = hasStateOfAnOlderVersion(context);
    isFreshInstall = !isUpdate;
  } else {
    // Version history exists - append current version if not already present
    if (!versionHistory.includes(currentVersion)) {
      versionHistory = [...versionHistory, currentVersion];
      isUpdate = true;
    }
  }

  // Persist updated version history
  writeToGlobalState(
    context,
    GlobalStateKey.EXTENSION_VERSION_HISTORY,
    versionHistory,
  );

  // Handle fresh install welcome and journey initialization
  if (isFreshInstall) {
    // Show welcome notification with version info
    showNotification(
      NotificationEvent.EXTENSION_FRESH_INSTALL,
      currentVersion,
      context,
    );
    // Initialize fresh install journey tracking
    writeToGlobalState(context, 'COMMAND_USAGE_COUNT', 0);
    writeToGlobalState(
      context,
      'HAS_SHOWN_TEN_COMMANDS_MILESTONE_NOTIFICATION',
      false,
    );
    // Nothing is new after a first install: the release icon is for updates.
    writeToGlobalState(
      context,
      `${GlobalStateKey.HAS_SHOWN_RELEASE_PANEL}${resolveReleaseVersion(currentVersion)}`,
      true,
    );
  }

  // Report telemetry for fresh installs and updates (decoupled from notifications)
  try {
    const telemetryService = createTelemetryService();
    if (isFreshInstall) {
      telemetryService.reportFreshInstall();
    } else if (isUpdate) {
      telemetryService.reportUpdate(context);
    }
  } catch (error) {
    // Silently fail - telemetry should never break the extension
    console.warn(
      '[Turbo Console Log] Failed to report telemetry in traceExtensionVersionHistory:',
      error,
    );
  }
}
