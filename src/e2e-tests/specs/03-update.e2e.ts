import { WEBSITE_NOTES_TITLE } from '../helpers/FakeWebsite';
import {
  isFreePanel,
  type Panel,
  RELEASE,
  TURBO,
  turbo,
} from '../helpers/turbo';
import { type Started, vscode } from '../helpers/vscode';

const isWebsiteNotes = ({ text, hasGotIt }: Panel) =>
  hasGotIt && text.includes(WEBSITE_NOTES_TITLE);

/** Long enough for an icon, a badge or a panel that should not come to show up. */
const waitForSurprises = () => browser.pause(2_000);

/** Opens VS Code on the machine of a user of the older release, which has just been updated. */
async function startUpdated(): Promise<Started> {
  const { machine, website } = await vscode.startFresh({ build: 'older' });
  await browser.waitUntil(
    async () => Object.keys(await turbo.icons()).length > 0,
    { timeout: 30_000, timeoutMsg: 'The older release did not start' },
  );
  // It writes what it keeps a moment after its icon shows.
  await waitForSurprises();
  await vscode.reopen(() =>
    machine.installExtension('tested', website.address),
  );
  await turbo.waitForIcon(RELEASE);
  return { machine, website };
}

/** Reads the notes from the release icon, and closes them. */
async function readNotes(): Promise<void> {
  await turbo.open(RELEASE);
  await turbo.waitForPanel(RELEASE, isWebsiteNotes);
  await turbo.clickGotIt();
  await turbo.waitForIcon(TURBO);
}

describe('After an update', () => {
  it('shows the release icon with its badge, until "Got it", which opens nothing', async () => {
    await startUpdated();
    await waitForSurprises();
    expect((await turbo.icons())[RELEASE]).toBe('1');
    expect(await turbo.sideBar()).not.toBe(RELEASE);

    await readNotes();
    await waitForSurprises();
    expect(Object.keys(await turbo.icons())).not.toContain(RELEASE);
    expect(await turbo.sideBar()).not.toBe(TURBO);
  });

  it('does not bring the badge back with "What\'s New"', async () => {
    await startUpdated();
    await readNotes();
    await turbo.open(TURBO);
    await turbo.waitForPanel(TURBO, isFreePanel);
    await turbo.clickWhatsNew();
    await turbo.waitForPanel(RELEASE, isWebsiteNotes);
    await waitForSurprises();
    expect((await turbo.icons())[RELEASE]).toBeNull();
  });

  it('does not show the release icon again at the next start', async () => {
    await startUpdated();
    await readNotes();
    await vscode.reopen();
    await turbo.waitForIcon(TURBO);
    await waitForSurprises();
    expect(Object.keys(await turbo.icons())).not.toContain(RELEASE);
  });

  it('shows no release icon when the update has no new release notes', async () => {
    const { machine, website } = await startUpdated();
    await readNotes();
    await vscode.reopen(() =>
      machine.installExtension('tested', website.address, {
        asNextVersion: true,
      }),
    );
    await turbo.waitForIcon(TURBO);
    await waitForSurprises();
    expect(Object.keys(await turbo.icons())).not.toContain(RELEASE);
  });
});
