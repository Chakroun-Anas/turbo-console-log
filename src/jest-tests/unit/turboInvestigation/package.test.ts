import { readFileSync } from 'fs';
import { join } from 'path';
import { TurboInvestigationLauncher } from '@/turboInvestigation/TurboInvestigationLauncher';
import { TurboInvestigationPanel } from '@/turboInvestigation/TurboInvestigationPanel';

const ROOT = join(__dirname, '../../../..');
const ICON = 'images/turbo-investigation.png';
const CONTAINER = 'turboConsoleLogInvestigationContainer';

const read = (path: string) => readFileSync(join(ROOT, path), 'utf8');
const manifest = JSON.parse(read('package.json'));

/** Whether VS Code shows a view, from the keys of its `when` clause. */
function isShown(when: string, keys: string[]): boolean {
  return when.split(' && ').every((clause) => {
    const isNegated = clause.startsWith('!');
    return keys.includes(clause.replace('!', '')) !== isNegated;
  });
}

describe('Turbo Investigation in the package', () => {
  it('ships its icon: the two packaging lists both name it', () => {
    expect(manifest.files).toContain(ICON);
    expect(read('.vscodeignore').split('\n')).toContain(`!${ICON}`);
    expect(readFileSync(join(ROOT, ICON)).subarray(1, 4).toString()).toBe(
      'PNG',
    );
  });

  it('declares its own icon in the side bar, after the others', () => {
    const containers = manifest.contributes.viewsContainers.activitybar;

    expect(containers[containers.length - 1]).toEqual({
      id: CONTAINER,
      title: 'Turbo Investigation',
      icon: ICON,
    });
  });

  it('shows the view with the badge or the panel, never both, and nothing by default', () => {
    const views = manifest.contributes.views[CONTAINER] as {
      id: string;
      when: string;
    }[];
    const shownWith = (...keys: string[]) =>
      views.filter(({ when }) => isShown(when, keys)).map(({ id }) => id);

    expect(views).toHaveLength(2);
    expect(shownWith()).toEqual([]);
    expect(
      shownWith(
        'turboConsoleLog:isInvestigationShown',
        'turboConsoleLog:isInvestigationLauncherMode',
      ),
    ).toEqual([TurboInvestigationLauncher.viewType]);
    expect(shownWith('turboConsoleLog:isInvestigationShown')).toEqual([
      TurboInvestigationPanel.viewType,
    ]);
  });

  it('shares no context key with the other panels', () => {
    const { [CONTAINER]: own, ...others } = manifest.contributes
      .views as Record<string, { when?: string }[]>;
    const keysOf = (views: { when?: string }[]) =>
      views.flatMap(({ when }) => when?.match(/turboConsoleLog:\w+/g) ?? []);

    const otherKeys = Object.values(others).flatMap(keysOf);
    expect(otherKeys.length).toBeGreaterThan(0);
    expect(keysOf(own).filter((key) => otherKeys.includes(key))).toEqual([]);
  });
});
