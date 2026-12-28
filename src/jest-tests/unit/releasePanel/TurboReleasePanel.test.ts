import axios from 'axios';
import * as vscode from 'vscode';
import { TurboReleasePanel } from '@/pro/TurboReleasePanel';
import * as campaign from '@/pro/campaign';
import { makeFakeVsCode, makeWebviewView } from '@/jest-tests/mocks/helpers';

jest.mock('axios');
jest.mock('@/telemetry/telemetryService', () => {
  const service = new Proxy({}, { get: () => jest.fn(async () => undefined) });
  return { createTelemetryService: () => service };
});

const PRO = { 'license-key': 'TCLP-KEY', 'pro-bundle': 'code' };
const ACTIVATE_LINK = 'Already bought Pro? Activate it';
const BUILT_IN_NOTES = '86 Fixes in Turbo Core';

const paragraph = (title: string, audience?: string, content = 'Text') => ({
  type: 'paragraph',
  component: { title, content },
  audience,
});
const NOTES = [
  paragraph('Notes of the website', 'everyone'),
  {
    type: 'article',
    component: {
      title: 'The article',
      description: 'All of it',
      illustrationSrc: 'https://x.test/a.png',
      url: 'https://www.turboconsolelog.io/articles/release-3330',
    },
    audience: 'everyone',
  },
];
const OFFER = {
  type: 'countdown',
  component: {
    eventName: 'A real offer',
    targetDateUTC: '2999-01-01T00:00:00Z',
    illustrationSrc: 'https://x.test/b.png',
    CTA: { text: 'Get it', url: 'https://www.turboconsolelog.io/pro?a=b' },
  },
  audience: 'free',
};

function answer(content: unknown[], isDeactivated = false) {
  (axios.get as jest.Mock).mockResolvedValue({
    data: { variant: 'A', version: '3.33.0', content, isDeactivated },
  });
}

async function open(state: Record<string, unknown> = {}) {
  const machine = makeFakeVsCode(state);
  const page = makeWebviewView();
  await new TurboReleasePanel(machine.context, '3.33.0').resolveWebviewView(
    page.view,
  );
  return { ...page, machine };
}

describe('TurboReleasePanel', () => {
  beforeEach(() => jest.clearAllMocks());
  afterEach(() => jest.restoreAllMocks());

  it.each([
    ['a free user', {}, false],
    ['a Pro user', PRO, true],
  ])(
    'tells the website whether Pro is active for %s',
    async (_, state, isPro) => {
      answer(NOTES);

      await open(state);

      expect(axios.get).toHaveBeenCalledWith(
        'https://www.turboconsolelog.io/api/releasePanel',
        expect.objectContaining({ params: { version: '3.33.0', isPro } }),
      );
    },
  );

  describe('for a free user', () => {
    it('shows the notes first, then the offer with the link to activate Pro', async () => {
      answer([OFFER, ...NOTES]);

      const html = (await open()).html();

      const places = [
        'Notes of the website',
        'The article',
        'A real offer',
        ACTIVATE_LINK,
      ].map((text) => html.indexOf(text));
      expect(places).not.toContain(-1);
      expect(places).toEqual([...places].sort((a, b) => a - b));
    });

    it('shows no link to activate Pro when there is no offer', async () => {
      answer(NOTES);

      const html = (await open()).html();

      expect(html).toContain('Notes of the website');
      expect(html).not.toContain(ACTIVATE_LINK);
    });

    it('runs the activation command from the link', async () => {
      answer([...NOTES, OFFER]);
      const page = await open();
      expect(page.html()).toContain('onclick="activatePro()"');

      await page.send({ command: 'activatePro' });

      expect(page.machine.executed()).toEqual([
        'turboConsoleLog.activateTurboProBundle',
      ]);
    });
  });

  describe('for a Pro user, whatever the website sends', () => {
    it.each([
      ['an offer for free users', OFFER],
      ['a countdown marked for everyone', { ...OFFER, audience: 'everyone' }],
      [
        'a card with a button marked for everyone',
        {
          type: 'media-showcase-cta',
          component: {
            illustrationSrcs: [],
            tagline: 'A real offer',
            cta: { text: 'Buy', url: 'https://www.turboconsolelog.io/x' },
          },
          audience: 'everyone',
        },
      ],
      [
        'an article about Pro marked for everyone',
        {
          type: 'article',
          component: {
            title: 'A real offer',
            description: '',
            illustrationSrc: '',
            url: 'https://www.turboconsolelog.io/pro',
          },
          audience: 'everyone',
        },
      ],
      ['a paragraph with no audience', paragraph('A real offer')],
    ])('does not show %s', async (_, promotion) => {
      answer([...NOTES, promotion]);

      const html = (await open(PRO)).html();

      expect(html).toContain('Notes of the website');
      expect(html).not.toContain('A real offer');
      expect(html).not.toContain(ACTIVATE_LINK);
    });

    it('shows the built-in notes when the website sends only an offer', async () => {
      answer([OFFER]);

      const html = (await open(PRO)).html();

      expect(html).toContain(BUILT_IN_NOTES);
      expect(html).not.toContain('A real offer');
    });
  });

  describe('when the website does not answer', () => {
    beforeEach(() => {
      (axios.get as jest.Mock).mockRejectedValue(new Error('no answer'));
    });

    it.each([
      ['a free user', {}],
      ['a Pro user', PRO],
    ])('shows the built-in notes alone to %s', async (_, state) => {
      jest.spyOn(campaign, 'isCampaignLive').mockReturnValue(false);

      const html = (await open(state)).html();

      expect(html).toContain(BUILT_IN_NOTES);
      expect(html).not.toContain('turboconsolelog.io/pro');
      expect(html).not.toContain(ACTIVATE_LINK);
    });

    it.each([
      ['shows a live offer below the notes to a free user', {}, true],
      ['shows no live offer to a Pro user', PRO, false],
    ])('%s', async (_, state, isShown) => {
      jest
        .useFakeTimers()
        .setSystemTime(
          campaign.TURBO_CAMPAIGN.countdownTarget.getTime() - 60_000,
        );

      const html = (await open(state)).html();
      jest.useRealTimers();

      expect(html).toContain(BUILT_IN_NOTES);
      expect(html.includes('turboconsolelog.io/pro')).toBe(isShown);
      expect(html.includes(ACTIVATE_LINK)).toBe(isShown);
    });
  });

  it('says "Got it", and no longer "Bypass"', async () => {
    answer(NOTES);
    expect((await open()).html()).toContain('Got it');
    expect((await open()).html()).not.toContain('Bypass');
  });

  it('opens links in the browser', async () => {
    answer(NOTES);
    const page = await open();

    await page.send({ command: 'openUrl', url: 'https://x.test' });

    expect(vscode.env.openExternal).toHaveBeenCalledWith('https://x.test');
  });
});
