import http from 'node:http';
import type { AddressInfo } from 'node:net';

/** The title of the release notes that only the fake website has. */
export const WEBSITE_NOTES_TITLE = 'Notes sent by the fake website';

/**
 * How the site behaves: it answers, it fails, or it takes every request and never answers. A site
 * that is down (`stop`) refuses them.
 */
export type Behaviour = 'answers' | 'fails' | 'hangs';

/** Stands in for turboconsolelog.io on this machine, for the panels of a free user. */
export class FakeWebsite {
  behaviour: Behaviour = 'answers';
  /** The paths the extension asked for. */
  readonly requests: string[] = [];
  private server: http.Server | undefined;
  private port = 0;

  get address(): string {
    return `http://127.0.0.1:${this.port}`;
  }

  /** Opens the site, on the same address as before when it was already open once. */
  async start(): Promise<void> {
    const server = http.createServer((request, response) =>
      this.answer(request, response),
    );
    await new Promise<void>((resolve, reject) => {
      server.once('error', reject);
      server.listen(this.port, '127.0.0.1', resolve);
    });
    this.port = (server.address() as AddressInfo).port;
    this.server = server;
  }

  /** Takes the site down: a request to it is refused at once. */
  async stop(): Promise<void> {
    const { server } = this;
    this.server = undefined;
    if (server) {
      server.closeAllConnections();
      await new Promise((resolve) => server.close(resolve));
    }
  }

  private answer(
    request: http.IncomingMessage,
    response: http.ServerResponse,
  ): void {
    const { pathname } = new URL(request.url ?? '/', this.address);
    this.requests.push(pathname);
    request.resume();
    if (this.behaviour === 'hangs') {
      return;
    }
    const reply = (status: number, body: unknown) => {
      response.writeHead(status, { 'content-type': 'application/json' });
      response.end(JSON.stringify(body));
    };
    if (this.behaviour === 'fails') {
      reply(500, { error: 'Internal Server Error' });
    } else if (pathname === '/api/releasePanel') {
      reply(200, {
        variant: 'A',
        isDeactivated: false,
        content: [
          {
            type: 'paragraph',
            component: { title: WEBSITE_NOTES_TITLE, content: 'What changed.' },
            order: 1,
            audience: 'everyone',
          },
        ],
      });
    } else if (pathname === '/api/extensionNotification') {
      reply(200, { isDeactivated: true });
    } else {
      // Usage reports and pictures: nothing to say.
      reply(request.method === 'POST' ? 200 : 404, {});
    }
  }
}
