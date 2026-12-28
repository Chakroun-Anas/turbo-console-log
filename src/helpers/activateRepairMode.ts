import { ExtensionProperties } from '@/entities';
import { TurboProBundleRepairPanel } from '@/pro';
import { runProBundle, updateProBundle } from '@/pro/utilities';
import * as vscode from 'vscode';

type RepairMode = {
  context: vscode.ExtensionContext;
  turboProBundleRepairPanel: TurboProBundleRepairPanel;
  reason: string;
  version: string;
  proLicenseKey?: string;
  config: ExtensionProperties;
  proBundle?: string;
  mode: 'run' | 'update';
};

async function registerRetryProUpdateCommand({
  context,
  version,
  proLicenseKey,
  config,
  turboProBundleRepairPanel,
}: Pick<
  RepairMode,
  | 'context'
  | 'version'
  | 'proLicenseKey'
  | 'config'
  | 'turboProBundleRepairPanel'
>): Promise<void> {
  const commandName = 'turboConsoleLog.retryProUpdate';
  const commands = await vscode.commands.getCommands(true);
  if (commands.includes(commandName)) {
    return;
  }
  vscode.commands.registerCommand(commandName, async () => {
    try {
      if (!proLicenseKey) {
        throw new Error('No Pro license key found');
      }
      await updateProBundle(context, version, proLicenseKey, config);
    } catch (error) {
      turboProBundleRepairPanel.updateView(
        'update',
        (error as { message?: string })?.message ?? '',
      );
    }
  });
}

async function registerRunProBundleCommand({
  proBundle,
  config,
  turboProBundleRepairPanel,
  context,
  version,
  proLicenseKey,
}: Pick<
  RepairMode,
  | 'config'
  | 'turboProBundleRepairPanel'
  | 'context'
  | 'version'
  | 'proLicenseKey'
> & {
  proBundle: string;
}): Promise<void> {
  const commandName = 'turboConsoleLog.retryProBundleRun';
  const commands = await vscode.commands.getCommands(true);
  if (commands.includes(commandName)) {
    return;
  }
  vscode.commands.registerCommand(commandName, async () => {
    try {
      try {
        await runProBundle(config, proBundle, context);
      } catch (error) {
        if (!proLicenseKey) throw error;
        // The bundle this machine holds may be damaged: get it again.
        await updateProBundle(context, version, proLicenseKey, config);
      }
    } catch (error) {
      turboProBundleRepairPanel.updateView(
        'run',
        (error as { message?: string })?.message ?? '',
      );
    }
  });
}

export function activateRepairMode({
  context,
  version,
  proLicenseKey,
  config,
  turboProBundleRepairPanel,
  mode,
  proBundle,
  reason,
}: RepairMode): void {
  vscode.commands.executeCommand(
    'setContext',
    'turboConsoleLog:isRepairMode',
    true,
  );
  vscode.commands.executeCommand(
    'setContext',
    'turboConsoleLog:isInitialized',
    true,
  );
  turboProBundleRepairPanel.updateView(mode, reason);
  switch (mode) {
    case 'run':
      if (!proBundle) {
        throw new Error('proBundle is required for run mode');
      }
      registerRunProBundleCommand({
        proBundle,
        config,
        turboProBundleRepairPanel,
        context,
        version,
        proLicenseKey,
      });
      break;
    case 'update':
      if (!proLicenseKey) {
        throw new Error('proLicenseKey is required for update mode');
      }
      registerRetryProUpdateCommand({
        context,
        version,
        proLicenseKey,
        config,
        turboProBundleRepairPanel,
      });
      break;
    default:
      throw new Error(`Unknown repair mode: ${mode}`);
  }
}
