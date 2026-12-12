import {
  CHRISTMAS_LIGHT_COLORS,
  getChristmasStyles,
} from '@/pro/TurboProShowcasePanel/styles/getChristmasStyles';
import {
  getChristmasLightsHtml,
  getChristmasSnowHtml,
} from '@/pro/TurboProShowcasePanel/html/getChristmasDecorations';

describe('getChristmasStyles', () => {
  it('keeps the snow behind the content and out of the way of clicks', () => {
    const css = getChristmasStyles();

    expect(css).toContain('.container { position: relative; z-index: 1; }');
    expect(css).toMatch(/\.christmas-snow\s*{[^}]*z-index: 0;/);
    expect(css).toMatch(/\.christmas-snow\s*{[^}]*pointer-events: none;/);
  });

  it('puts a solid base under every see-through card, so the snow never shows behind text', () => {
    const css = getChristmasStyles();

    [
      '.dynamic-content',
      '.countdown-widget',
      '.section',
      '.media-showcase-cta',
      '.testimonial-section',
      '.workspace-analytics-card',
    ].forEach((selector) => {
      const escaped = selector.replace('.', '\\.');
      expect(css).toMatch(
        new RegExp(`${escaped} \\{ background: linear-gradient\\([^}]*\\), #1e1e1e; \\}`),
      );
    });
  });

  it('animates the snow and the lights with their own keyframes', () => {
    const css = getChristmasStyles();

    expect(css).toContain('@keyframes christmas-fall');
    expect(css).toContain('@keyframes christmas-twinkle');
  });

  it('stops every animation under prefers-reduced-motion', () => {
    const css = getChristmasStyles();
    const reduced = css.slice(
      css.indexOf('@media (prefers-reduced-motion: reduce)'),
    );

    expect(reduced).toContain('.christmas-snow');
    expect(reduced).toContain('.christmas-light');
  });

  it("also stops every animation under VS Code's own Reduce Motion setting", () => {
    const css = getChristmasStyles();

    expect(css).toMatch(
      /body\.vscode-reduce-motion \.christmas-snow\s*\{\s*display:\s*none;/,
    );
    expect(css).toMatch(
      /body\.vscode-reduce-motion \.christmas-light\s*\{\s*animation:\s*none;/,
    );
  });

  it('uses Christmas colors only, with no orange', () => {
    expect(CHRISTMAS_LIGHT_COLORS).toEqual([
      '#E8414F',
      '#FFD166',
      '#2DA65A',
      '#9CE3F0',
    ]);
  });
});

describe('getChristmasDecorations', () => {
  it('renders a hidden-from-assistive-tech snow layer of 18 flakes', () => {
    const html = getChristmasSnowHtml();

    expect(html).toContain('class="christmas-snow" aria-hidden="true"');
    expect(html.match(/class="christmas-snowflake"/g)).toHaveLength(18);
  });

  it('renders a hidden-from-assistive-tech garland of 16 lights in the Christmas colors', () => {
    const html = getChristmasLightsHtml();

    expect(html).toContain('class="christmas-lights" aria-hidden="true"');
    expect(html.match(/class="christmas-light"/g)).toHaveLength(16);
    CHRISTMAS_LIGHT_COLORS.forEach((color) => {
      expect(html).toContain(`background: ${color};`);
    });
  });

  it('is deterministic, so the markup is stable between renders', () => {
    expect(getChristmasSnowHtml()).toBe(getChristmasSnowHtml());
    expect(getChristmasLightsHtml()).toBe(getChristmasLightsHtml());
  });
});
