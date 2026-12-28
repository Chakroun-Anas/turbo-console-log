import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

/** The ChromeDrivers found or being downloaded, by Electron version: workers start together, and
 * wdio, left to itself, has each of them write the same archive at once. */
const chromedrivers = new Map<string, Promise<string>>();

/**
 * The ChromeDriver for VS Code on Linux and Windows. Electron publishes one with each of its
 * releases, also for ARM Linux, where Chrome for Testing has none: this is the one of the Electron
 * that `vscodeBinary` runs on, downloaded into `cacheFolder` once.
 */
export function electronChromedriver(
  vscodeBinary: string,
  cacheFolder: string,
): Promise<string> {
  const electronVersion = execFileSync(
    vscodeBinary,
    ['-p', 'process.versions.electron'],
    { env: { ...process.env, ELECTRON_RUN_AS_NODE: '1' }, encoding: 'utf8' },
  ).trim();
  let chromedriver = chromedrivers.get(electronVersion);
  if (!chromedriver) {
    chromedriver = findOrDownload(electronVersion, cacheFolder);
    chromedrivers.set(electronVersion, chromedriver);
  }
  return chromedriver;
}

async function findOrDownload(
  electronVersion: string,
  cacheFolder: string,
): Promise<string> {
  const isWindows = process.platform === 'win32';
  const system = `${process.platform}-${process.arch}`;
  const folder = path.join(
    cacheFolder,
    `chromedriver-electron-${electronVersion}-${system}`,
  );
  const chromedriver = path.join(
    folder,
    isWindows ? 'chromedriver.exe' : 'chromedriver',
  );
  if (fs.existsSync(chromedriver)) {
    return chromedriver;
  }
  const url = `https://github.com/electron/electron/releases/download/v${electronVersion}/chromedriver-v${electronVersion}-${system}.zip`;
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Could not download ${url}: HTTP ${response.status}`);
  }
  // Unzipped aside first, so that an interrupted download is never taken for a complete one.
  const archive = `${folder}.zip`;
  const unzipped = `${folder}.partial`;
  fs.writeFileSync(archive, Buffer.from(await response.arrayBuffer()));
  fs.rmSync(unzipped, { recursive: true, force: true });
  fs.mkdirSync(unzipped);
  if (isWindows) {
    // The `tar` of Windows opens zip files, unlike the one Git may put before it.
    const tar = path.join(process.env.SystemRoot!, 'System32', 'tar.exe');
    execFileSync(tar, ['-xf', archive, '-C', unzipped]);
  } else {
    execFileSync('unzip', ['-q', archive, '-d', unzipped]);
  }
  fs.renameSync(unzipped, folder);
  fs.rmSync(archive);
  return chromedriver;
}
