import {
  CLOSED_CONTENT,
  FALLBACK_CONTENT,
  LOADING_CONTENT,
  OPEN_PAGE_COMMAND,
  getPanelHtml,
} from '@/turboInvestigation/panelHtml';

const FRAME = {
  nonce: 'abc123',
  cspSource: 'https://*.vscode-cdn.net',
  iconUri: 'https://file.vscode-cdn.net/images/turbo-investigation.png',
};

const policyOf = (html: string) =>
  /http-equiv="Content-Security-Policy" content="([^"]+)"/.exec(html)?.[1];

describe('the frame of the panel', () => {
  it('lets only its own script run, and only its own image load', () => {
    expect(policyOf(getPanelHtml(FRAME, LOADING_CONTENT))?.split('; ')).toEqual(
      [
        "default-src 'none'",
        "base-uri 'none'",
        "form-action 'none'",
        `img-src ${FRAME.cspSource}`,
        "style-src 'unsafe-inline'",
        "script-src 'nonce-abc123'",
      ],
    );
  });

  it('gives its nonce to one script, whatever the website serves', () => {
    const html = getPanelHtml(FRAME, {
      html: '<script>alert(1)</script><p>Served</p>',
      css: '',
    });

    expect(html.match(/<script nonce="abc123">/g)).toHaveLength(1);
    expect(html).toContain('<main><script>alert(1)</script><p>Served</p>');
  });

  it('says first that this is a new VS Code extension, not launched yet', () => {
    const html = getPanelHtml(FRAME, LOADING_CONTENT);
    const header = html.slice(html.indexOf('<header'), html.indexOf('<main>'));

    expect(header).toContain(FRAME.iconUri);
    expect(header).toContain('Turbo Investigation');
    expect(header).toContain('New VS Code extension');
    expect(header).toContain('Launches mid January 2027');
  });

  it('holds the texts of each state', () => {
    expect(LOADING_CONTENT.html).toContain('Loading…');
    expect(CLOSED_CONTENT.html).toContain('Pre-orders are closed.');
    expect(CLOSED_CONTENT.html).not.toContain('data-ti-cta');
    expect(FALLBACK_CONTENT.html).toContain(
      'Track every change automatically. Review it before you commit.',
    );
    expect(FALLBACK_CONTENT.html.match(/data-ti-cta/g)).toHaveLength(1);
  });
});

describe('the script of the frame', () => {
  /** Stands in for a clicked element, inside the elements `ancestors` select. */
  class FakeElement {
    constructor(private readonly ancestors: string[]) {}

    closest(selectors: string): this | null {
      return selectors
        .split(', ')
        .some((selector) => this.ancestors.includes(selector))
        ? this
        : null;
    }
  }

  function clickOn(target: unknown) {
    const html = getPanelHtml(FRAME, FALLBACK_CONTENT);
    const script = /<script nonce="abc123">([\s\S]*)<\/script>/.exec(html)?.[1];
    const postMessage = jest.fn();
    const addEventListener = jest.fn();
    new Function('acquireVsCodeApi', 'document', 'Element', script ?? '')(
      () => ({ postMessage }),
      { addEventListener },
      FakeElement,
    );
    const [type, listener, isFirst] = addEventListener.mock.calls[0];
    const event = {
      target,
      preventDefault: jest.fn(),
      stopImmediatePropagation: jest.fn(),
    };
    listener(event);
    return { type, isFirst, event, postMessage };
  }

  it('asks to open the page when the button is clicked', () => {
    const { type, postMessage } = clickOn(new FakeElement(['[data-ti-cta]']));

    expect(type).toBe('click');
    expect(postMessage).toHaveBeenCalledTimes(1);
    expect(postMessage).toHaveBeenCalledWith({ command: OPEN_PAGE_COMMAND });
  });

  it.each(['a', 'area'])(
    'stops a click on <%s> before VS Code opens it',
    (tag) => {
      const { isFirst, event, postMessage } = clickOn(
        new FakeElement([tag, '[data-ti-cta]']),
      );

      expect(isFirst).toBe(true);
      expect(event.preventDefault).toHaveBeenCalledTimes(1);
      expect(event.stopImmediatePropagation).toHaveBeenCalledTimes(1);
      expect(postMessage).not.toHaveBeenCalled();
    },
  );

  it('does nothing anywhere else', () => {
    expect(clickOn(new FakeElement([])).postMessage).not.toHaveBeenCalled();
    expect(clickOn(null).postMessage).not.toHaveBeenCalled();
  });
});
