import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

export interface LauncherOptions {
  /** The program of VS Code itself. */
  vscodeBinary: string;
  /** The home folder VS Code sees. */
  home: string;
  /** Environment variables VS Code must not see. */
  hiddenVariables: string[];
  /** A workspace file, opened instead of the project's folder when a test wrote it. */
  workspaceFile: string;
}

/** How wdio-vscode-service names the folder to open. */
const FOLDER_OPTION = '--folder-uri=';

/** What wdio-vscode-service passes to test an extension under development. */
const DROPPED_OPTIONS = [
  '--extensionDevelopmentPath=',
  '--extension-development-path=',
  '--extensionTestsPath=',
  '--extension-tests-path=',
  '--disableExtensions',
  '--disable-extensions',
];
const ADDED_OPTIONS = [
  '--use-inmemory-secretstorage',
  '--force-disable-user-env',
];

/**
 * Writes the program that starts VS Code on a test machine. wdio-vscode-service starts VS Code to
 * test an extension under development, and VS Code then keeps nothing between two starts. The
 * launcher drops those options, so VS Code runs as it does for a user.
 */
export function writeLauncher(launcher: string, options: LauncherOptions) {
  fs.mkdirSync(path.dirname(launcher), { recursive: true });
  if (process.platform === 'win32') {
    writeWindowsLauncher(launcher, options);
  } else {
    fs.writeFileSync(launcher, shellLauncher(options), { mode: 0o755 });
  }
}

const openWorkspace = (options: LauncherOptions) =>
  `--file-uri=${pathToFileURL(options.workspaceFile).href}`;

function shellLauncher(options: LauncherOptions): string {
  return `#!/bin/sh
for argument; do
  shift
  case "$argument" in
    ${DROPPED_OPTIONS.map((option) => `${option}*`).join(' | ')}) ;;
    ${FOLDER_OPTION}*)
      if [ -f '${options.workspaceFile}' ]; then
        argument='${openWorkspace(options)}'
      fi
      set -- "$@" "$argument" ;;
    *) set -- "$@" "$argument" ;;
  esac
done
export HOME='${options.home}'
unset ${options.hiddenVariables.join(' ')}
exec '${options.vscodeBinary}' "$@" ${ADDED_OPTIONS.join(' ')}
`;
}

/**
 * The same as the shell script, as a program: the service cannot start a script on Windows. The C#
 * compiler comes with Windows.
 */
function writeWindowsLauncher(launcher: string, options: LauncherOptions) {
  const text = (value: string) => `@"${value}"`;
  const texts = (values: string[]) =>
    `new string[] { ${values.map(text).join(', ')} }`;
  const source = `${launcher}.cs`;
  fs.writeFileSync(
    source,
    `using System;
using System.Diagnostics;
using System.IO;
using System.Linq;

class Launcher {
  static int Main(string[] arguments) {
    var kept = arguments
      .Where(argument => !${texts(DROPPED_OPTIONS)}.Any(option => argument.StartsWith(option, StringComparison.Ordinal)))
      .Concat(${texts(ADDED_OPTIONS)})
      .Select(argument => argument.StartsWith(${text(FOLDER_OPTION)}, StringComparison.Ordinal) && File.Exists(${text(options.workspaceFile)}) ? ${text(openWorkspace(options))} : argument)
      .Select(argument => "\\"" + argument + "\\"");
    var start = new ProcessStartInfo(${text(options.vscodeBinary)}, string.Join(" ", kept));
    start.UseShellExecute = false;
    start.EnvironmentVariables["USERPROFILE"] = ${text(options.home)};
    start.EnvironmentVariables["HOME"] = ${text(options.home)};
    foreach (var name in ${texts(options.hiddenVariables)}) start.EnvironmentVariables.Remove(name);
    using (var vscode = Process.Start(start)) {
      vscode.WaitForExit();
      return vscode.ExitCode;
    }
  }
}
`,
  );
  execFileSync(
    path.join(
      process.env.SystemRoot!,
      'Microsoft.NET/Framework64/v4.0.30319/csc.exe',
    ),
    ['/nologo', '/target:winexe', `/out:${launcher}`, source],
  );
}
