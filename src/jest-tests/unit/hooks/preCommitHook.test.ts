import { execFile, execFileSync } from 'child_process';
import * as crypto from 'crypto';
import * as fs from 'fs';
import * as net from 'net';
import * as os from 'os';
import * as path from 'path';

const HOOK = path.resolve(__dirname, '../../../hooks/pre-commit-hook.js');

const CLEAN = 'const a = 1;\n';
const WITH_LOG = "const a = 1;\nconsole.log('a', a);\n";

/** Real commits in a repository that has the hook, with a stand-in for VS Code. */
describe('pre-commit-hook', () => {
  let home: string;
  let repo: string;
  let server: net.Server;
  let requests: { indexFile?: string }[];

  const environment = () => ({
    ...process.env,
    HOME: home,
    USERPROFILE: home,
    GIT_CONFIG_NOSYSTEM: '1',
  });
  const git = (...args: string[]) =>
    execFileSync('git', args, {
      cwd: repo,
      env: environment(),
      encoding: 'utf8',
    });
  const write = (content: string) =>
    fs.writeFileSync(path.join(repo, 'cart.ts'), content);

  /** Commits without blocking this process, which also answers the hook. */
  const commit = (...args: string[]) =>
    new Promise<void>((resolve, reject) => {
      execFile(
        'git',
        ['commit', '--quiet', '--message', 'second', ...args],
        { cwd: repo, env: environment() },
        (error) => (error ? reject(error) : resolve()),
      );
    });

  beforeEach(async () => {
    const temporary = fs.realpathSync(os.tmpdir());
    home = fs.mkdtempSync(path.join(temporary, 'tcl-home-'));
    repo = fs.mkdtempSync(path.join(temporary, 'tcl-repo-'));
    requests = [];
    git('init', '--quiet');
    git('config', 'user.name', 'tests');
    git('config', 'user.email', 'tests@example.invalid');
    write(CLEAN);
    git('add', '--all');
    git('commit', '--quiet', '--message', 'first');
    fs.writeFileSync(
      path.join(repo, '.git', 'hooks', 'pre-commit'),
      `#!/bin/sh\nexec "${process.execPath}" "${HOOK}"\n`,
      { mode: 0o755 },
    );

    // Removes the log from the file, as the user's "Remove & Commit" does.
    server = net.createServer((socket) => {
      socket.once('data', (data) => {
        requests.push(JSON.parse(data.toString()));
        write(CLEAN);
        socket.end(
          `${JSON.stringify({
            proceed: true,
            filesToRestage: [path.join(repo, 'cart.ts')],
          })}\n`,
        );
      });
    });
    const socketPath = path.join(home, 'vscode.sock');
    await new Promise<void>((resolve) => server.listen(socketPath, resolve));
    const pointers = path.join(home, '.turbo-console-log', 'pointers');
    const name = crypto.createHash('md5').update(repo).digest('hex');
    fs.mkdirSync(pointers, { recursive: true });
    fs.writeFileSync(
      path.join(pointers, `${name.substring(0, 8)}.sock`),
      socketPath,
    );
  });

  afterEach(async () => {
    await new Promise((resolve) => server.close(resolve));
    fs.rmSync(home, { recursive: true, force: true });
    fs.rmSync(repo, { recursive: true, force: true });
  });

  it.each([
    { command: 'git commit', args: [], index: /^index$/ },
    { command: 'git commit -a', args: ['-a'], index: /^index\.lock$/ },
    {
      command: 'git commit <file>',
      args: ['cart.ts'],
      index: /^next-index-\d+\.lock$/,
    },
  ])(
    '"$command" names the index it commits from, and leaves no trace of the removed log',
    async ({ command, args, index }) => {
      write(WITH_LOG);
      if (command === 'git commit') {
        git('add', '--all');
      }
      await commit('--allow-empty', ...args);

      expect(requests).toHaveLength(1);
      expect(path.dirname(requests[0].indexFile ?? '')).toBe(
        path.join(repo, '.git'),
      );
      expect(path.basename(requests[0].indexFile ?? '')).toMatch(index);
      expect(git('show', 'HEAD:cart.ts')).toBe(CLEAN);
      expect(git('status', '--porcelain')).toBe('');
    },
  );
});
