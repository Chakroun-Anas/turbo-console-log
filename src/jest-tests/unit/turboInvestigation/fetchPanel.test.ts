import axios from 'axios';
import {
  fallbackPathOf,
  fetchPanel,
  toTurboUrl,
} from '@/turboInvestigation/fetchPanel';

jest.mock('axios');

const get = axios.get as jest.Mock;

const SERVED = {
  variant: 'A',
  html: '<h1>Headline</h1>',
  css: 'h1 { margin: 0; }',
  ctaPath: '/turbo-investigation?event=ti-panel&variant=A-free',
};

describe('fetchPanel', () => {
  beforeEach(() => {
    get.mockReset();
  });

  it('asks the website for the variant, and gives up after 8 seconds', async () => {
    get.mockResolvedValue({ data: { isOpen: true, ...SERVED } });

    await expect(fetchPanel('A', false)).resolves.toEqual(SERVED);
    expect(get).toHaveBeenCalledTimes(1);
    expect(get).toHaveBeenCalledWith(
      'https://www.turboconsolelog.io/api/turboInvestigationPanel',
      { params: { variant: 'A', isPro: false }, timeout: 8000 },
    );
  });

  it('answers null once pre-orders are closed', async () => {
    get.mockResolvedValue({ data: { isOpen: false } });

    await expect(fetchPanel(undefined, true)).resolves.toBeNull();
  });

  it.each([
    ['nothing', undefined],
    ['a page instead of the panel', '<!DOCTYPE html><html></html>'],
    ['an empty object', {}],
    ['no style', { isOpen: true, ...SERVED, css: undefined }],
    ['another type', { isOpen: true, ...SERVED, html: 42 }],
  ])('refuses an unexpected answer: %s', async (_, data) => {
    get.mockResolvedValue({ data });

    await expect(fetchPanel('A', false)).rejects.toThrow('Unexpected answer');
  });

  it('rejects when the website cannot be reached', async () => {
    get.mockRejectedValue(new Error('offline'));

    await expect(fetchPanel('A', false)).rejects.toThrow('offline');
  });
});

describe('the address behind the button', () => {
  it('is the page on the Turbo website, with the variant', () => {
    expect(toTurboUrl(SERVED.ctaPath)).toBe(
      'https://www.turboconsolelog.io/turbo-investigation?event=ti-panel&variant=A-free',
    );
  });

  it.each([
    'https://example.com/turbo-investigation',
    '//example.com/turbo-investigation',
    '/\\example.com',
    'http://www.turboconsolelog.io/pro',
    'https://www.turboconsolelog.io.example.com/',
    'https://www.turboconsolelog.io@example.com/',
    'javascript:alert(1)',
    'vscode://example.extension/run',
    'file:///etc/hosts',
    'https://',
  ])('never leaves the Turbo website: %s', (path) => {
    expect(toTurboUrl(path)).toBe(
      'https://www.turboconsolelog.io/turbo-investigation',
    );
  });

  it('tells the offline content, and Pro from free', () => {
    expect(fallbackPathOf(false)).toBe(
      '/turbo-investigation?event=ti-panel&variant=fallback-free',
    );
    expect(fallbackPathOf(true)).toBe(
      '/turbo-investigation?event=ti-panel&variant=fallback-pro',
    );
  });
});
