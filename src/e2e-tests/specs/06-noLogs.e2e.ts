import { type Figures, isFreePanel, TURBO, turbo } from '../helpers/turbo';
import { vscode } from '../helpers/vscode';

const NO_FIGURES: Figures = {
  total: null,
  folders: {},
  functions: {},
  insights: [],
};

/** The free panel has its content, with no badge and no figure, not even a zero. */
async function expectNoFigures(): Promise<void> {
  expect(await turbo.badge(TURBO)).toBeNull();
  await turbo.open(TURBO);
  const shown = await turbo.waitForPanel(TURBO, isFreePanel);
  expect(await turbo.figures()).toEqual(NO_FIGURES);
  expect(shown.at(-1)!.text).not.toMatch(/\b0 logs?\b|\b0%|NaN|undefined/i);
}

describe('Without any log, the free panel shows its content and no figures', () => {
  it('in a project that has none', async () => {
    await vscode.startFresh({
      project: { 'src/cart.ts': 'export const total = 1;\n' },
    });
    await expectNoFigures();
  });

  it('in a project whose last log was deleted since the last start', async () => {
    const { machine } = await vscode.startFresh();
    expect(await turbo.badge(TURBO)).toBe('1');
    await vscode.reopen(() =>
      machine.writeProject({ 'cart.ts': 'const total = 1;\n' }),
    );
    await expectNoFigures();
  });
});
