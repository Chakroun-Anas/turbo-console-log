import type { ProjectFiles } from '../helpers/testMachine';
import { type Figures, isFreePanel, TURBO, turbo } from '../helpers/turbo';
import { type StartOptions, vscode } from '../helpers/vscode';

const lines = (count: number, line: string) => `${line}\n`.repeat(count);

/** Fifty logs in four files: the free panel shows all its figures from fifty logs. */
const PROJECT: ProjectFiles = {
  'src/cart/api/items.ts': `export function items(list: string[]) {\n${lines(30, "  console.log('list', list);")}  return list;\n}\n`,
  'src/cart/total.js': `export function total(price) {\n${lines(9, "  console.error('price', price);")}  console.error(\n    'price',\n    price,\n  );\n  return price;\n}\n`,
  'scripts/import.py': `def run(job):\n${lines(5, "    print('job', job)")}    return job\n`,
  'public/index.php': `<?php\nfunction page($name) {\n${lines(5, '    var_dump($name);')}    return $name;\n}\n`,
  'src/cart/empty.ts': 'export const empty = [];\n',
  // Code that is not the developer's.
  'node_modules/library/index.js': lines(7, "console.log('library');"),
  'dist/app.js': lines(7, "console.log('built');"),
};

const FIGURES: Figures = {
  total: '50',
  folders: { project: '50' },
  functions: {
    'console.log': '30, 60%',
    'console.error': '10, 20%',
    print: '5, 10%',
    var_dump: '5, 10%',
  },
  // Four files, and thirty logs in src/cart/api.
  insights: ['4', '30'],
};

/** Opens the project, and gives the badge of Turbo's icon and the figures of its panel. */
async function count(
  options: StartOptions,
): Promise<{ badge: string | null; figures: Figures }> {
  await vscode.startFresh(options);
  const badge = await turbo.badge(TURBO);
  await turbo.open(TURBO);
  await turbo.waitForPanel(TURBO, isFreePanel);
  return { badge, figures: await turbo.figures() };
}

describe('The badge and the figures of the free panel', () => {
  it('match the logs of a project in TypeScript, JavaScript, Python and PHP', async () => {
    const { badge, figures } = await count({ project: PROJECT });
    expect(badge).toBe('50');
    expect(figures).toEqual(FIGURES);
  });

  it('leave out the files that Git ignores', async () => {
    const { badge, figures } = await count({
      project: {
        ...PROJECT,
        '.gitignore': 'generated/\n*.gen.ts\n',
        'generated/client.ts': lines(3, "console.log('generated');"),
        'src/cart/types.gen.ts': lines(3, "console.log('generated');"),
      },
    });
    expect(badge).toBe('50');
    expect(figures).toEqual(FIGURES);
  });

  it('leave out the lines that only look like a log', async () => {
    const { badge, figures } = await count({
      project: {
        'help.ts':
          '// Remove each console.log(total) before a release.\nexport const help = "console.log(\'total\')";\nconsole.log(help);\n',
        'jobs.py':
          "import logging\n\nlog = logging.getLogger(__name__)\n\n\ndef run(job):\n    print('job', job)\n    return job\n",
      },
    });
    expect(badge).toBe('2');
    expect(figures.functions).toEqual({
      'console.log': '1, 50%',
      print: '1, 50%',
    });
  });

  it('cover each folder of a workspace, with its own .gitignore', async () => {
    const { badge, figures } = await count({
      project: {
        'shop/cart.ts': lines(3, "console.log('cart');"),
        'tools/.gitignore': 'generated/\n',
        'tools/import.py': lines(2, "print('import')"),
        'tools/generated/client.ts': lines(4, "console.log('generated');"),
      },
      folders: ['shop', 'tools'],
    });
    expect(badge).toBe('5');
    expect(figures.total).toBe('5');
    expect(figures.folders).toEqual({ shop: '3', tools: '2' });
  });
});
