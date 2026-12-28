import { getStaticHtml } from '@/pro/TurboProShowcasePanel/html/getStaticHtml';

// Mock all dependencies
jest.mock('@/pro/TurboProShowcasePanel/styles/getCommonStyles', () => ({
  getCommonStyles: jest.fn(() => '.container { margin: 0; padding: 20px; }'),
}));

jest.mock('@/pro/TurboProShowcasePanel/javascript/javascript', () => ({
  getJavaScript: jest.fn(() => 'function openUrl(url) { window.open(url); }'),
}));

import { getCommonStyles } from '@/pro/TurboProShowcasePanel/styles/getCommonStyles';
import { getJavaScript } from '@/pro/TurboProShowcasePanel/javascript/javascript';

describe('getStaticHtml', () => {
  let consoleSpy: jest.SpyInstance;

  const mockGetCommonStyles = getCommonStyles as jest.MockedFunction<
    typeof getCommonStyles
  >;
  const mockGetJavaScript = getJavaScript as jest.MockedFunction<
    typeof getJavaScript
  >;

  beforeEach(() => {
    consoleSpy = jest.spyOn(console, 'warn').mockImplementation(() => {});
    jest.clearAllMocks();

    // Reset mock return values
    mockGetCommonStyles.mockReturnValue(
      '.container { margin: 0; padding: 20px; }',
    );
    mockGetJavaScript.mockReturnValue(
      'function openUrl(url) { window.open(url); }',
    );
  });

  afterEach(() => {
    consoleSpy.mockRestore();
  });

  it('should generate complete HTML document with static content', () => {
    const result = getStaticHtml(122);

    expect(result).toContain('<html>');
    expect(result).toContain('<head>');
    expect(result).toContain('<body>');
    expect(result).toContain('</html>');
    expect(result).toContain(
      '<meta name="viewport" content="width=device-width, initial-scale=1.0">',
    );
  });

  it('should include common styles in head section', () => {
    const result = getStaticHtml(1);

    expect(result).toContain('<style>');
    expect(result).toContain('.container { margin: 0; padding: 20px; }');
    expect(result).toContain('</style>');
    expect(mockGetCommonStyles).toHaveBeenCalled();
  });

  it('should include JavaScript at the end of document', () => {
    const result = getStaticHtml(0);

    expect(result).toContain('<script>');
    expect(result).toContain('function openUrl(url) { window.open(url); }');
    expect(result).toContain('</script>');
    expect(mockGetJavaScript).toHaveBeenCalled();
  });

  describe('v3.31.0 Christmas campaign', () => {
    const LIVE = new Date('2026-12-12T12:00:00Z');
    const AFTER = new Date('2026-12-26T00:00:01Z');

    afterEach(() => {
      jest.useRealTimers();
    });

    it('opens with the 40% countdown while the campaign is live', () => {
      jest.useFakeTimers().setSystemTime(LIVE);

      const result = getStaticHtml(49);

      expect(result).toContain('class="countdown-widget"');
      expect(result).toContain('Christmas: 40% Off Turbo Pro');
      expect(result).toContain('Get 40% Off Turbo Pro');
      expect(result).toContain('data-target-date="2026-12-26T00:00:00.000Z"');
      expect(result).toMatch(
        /--bg-image: url\('[^']*\/assets\/turbo-pro-christmas-wide-illustration\.png'\)/,
      );
      expect(result).toContain('utm_campaign=v3310_promo');
      expect(result).toContain('event=freemiumPanel_v3310-promo');
      expect(result).toContain('variant=panel-countdown');
      expect(result).not.toContain('New in v3.30.0');
    });

    it('puts the Pro showcase under the countdown, with the regular poster and no button of its own', () => {
      jest.useFakeTimers().setSystemTime(LIVE);

      const result = getStaticHtml(49);

      const countdown = result.indexOf('class="countdown-widget"');
      const poster = result.indexOf('class="media-showcase-cta"');
      const testimonial = result.indexOf('class="testimonial-section"');
      const analytics = result.indexOf('Unlock with Turbo Pro');
      expect(countdown).toBeGreaterThan(-1);
      expect(countdown).toBeLessThan(poster);
      expect(poster).toBeLessThan(testimonial);
      expect(testimonial).toBeLessThan(analytics);
      expect(result).toContain('/assets/turbo-pro-illustration.png');
      expect(result).not.toContain('turbo-pro-christmas-illustration.png');
      expect(result).toContain('Find, filter, and clean up every debug log');
      expect(result).not.toContain('class="media-showcase-cta-button"');
      expect(result).not.toContain('Check Turbo Pro');
    });

    it('adds the snow and lights decorations while the campaign is live', () => {
      jest.useFakeTimers().setSystemTime(LIVE);

      const result = getStaticHtml(49);

      expect(result).toContain('class="christmas-snow" aria-hidden="true"');
      expect(result).toContain('class="christmas-lights" aria-hidden="true"');
      expect(result).toContain('@keyframes christmas-fall');
      expect(result.indexOf('class="christmas-snow"')).toBeLessThan(
        result.indexOf('<div class="container">'),
      );
      expect(result.indexOf('class="christmas-lights"')).toBeGreaterThan(
        result.indexOf('<div class="container">'),
      );
    });

    it('drops the countdown and the decorations after the deadline', () => {
      jest.useFakeTimers().setSystemTime(AFTER);

      const result = getStaticHtml(49);

      expect(result).not.toContain('class="countdown-widget"');
      expect(result).not.toContain('% Off Turbo Pro');
      expect(result).not.toContain('christmas-snow');
      expect(result).not.toContain('christmas-lights');
      expect(result).not.toContain('New in v3.30.0');
    });

    it('moves the Pro showcase back under the analytics card, with the regular poster and its CTA, after the deadline', () => {
      jest.useFakeTimers().setSystemTime(AFTER);

      const result = getStaticHtml(49);

      const illustration = '/assets/turbo-pro-illustration.png';
      expect(result).toContain(illustration);
      expect(result).not.toContain('turbo-pro-christmas-illustration');
      expect(result.indexOf(illustration)).toBeLessThan(
        result.indexOf('Find, filter, and clean up every debug log'),
      );
      expect(result.indexOf('Unlock with Turbo Pro')).toBeLessThan(
        result.indexOf('class="testimonial-section"'),
      );
      expect(result.indexOf('class="testimonial-section"')).toBeLessThan(
        result.indexOf('class="media-showcase-cta"'),
      );
      expect(result).toContain('class="media-showcase-cta-button"');
      expect(result).toContain('Check Turbo Pro');
    });
  });

  describe('panel content', () => {
    afterEach(() => {
      jest.useRealTimers();
    });

    it('shows no demo block in the Pro showcase', () => {
      const result = getStaticHtml(49);

      expect(result).not.toContain('class="tree-demo"');
      expect(result).not.toContain('class="cleanup-demo"');
      expect(result).not.toContain('class="settings-demo"');
    });

    it('links the v3.31.0 article while the campaign is live', () => {
      jest.useFakeTimers().setSystemTime(new Date('2026-12-12T12:00:00Z'));

      const result = getStaticHtml(49);

      expect(result).toContain('Featured Turbo Articles');
      expect(result).toContain('v3.31.0: What Keeps Turbo Core Maintained');
      expect(result).toContain('/articles/release-3310');
      expect(result).toContain('utm_campaign=v3310_release');
      expect(result).toContain('position=article');
      expect(result).not.toContain('/articles/release-3300');
    });

    it('links the v3.30.0 article after the campaign', () => {
      jest.useFakeTimers().setSystemTime(new Date('2026-12-26T00:00:01Z'));

      const result = getStaticHtml(49);

      expect(result).toContain('Featured Turbo Articles');
      expect(result).toContain('/assets/turbo-full-ast-engine-wide.png');
      expect(result).toContain('/articles/release-3300');
      expect(result).toContain('utm_campaign=v3300_release');
      expect(result).toContain('position=article');
      expect(result).not.toContain('/articles/release-3310');
    });
  });

  it('should maintain proper HTML structure', () => {
    const result = getStaticHtml(7);

    // Check structure order
    expect(result.indexOf('<html>')).toBeLessThan(result.indexOf('<head>'));
    expect(result.indexOf('<head>')).toBeLessThan(result.indexOf('<body>'));
    expect(result.indexOf('<body>')).toBeLessThan(
      result.indexOf('<div class="container">'),
    );
    expect(result.indexOf('<script>')).toBeLessThan(result.indexOf('</body>'));
    expect(result.indexOf('</body>')).toBeLessThan(result.indexOf('</html>'));
  });

  it('should handle different style configurations', () => {
    mockGetCommonStyles.mockReturnValue(
      '.custom { color: red; font-size: 14px; }',
    );

    const result = getStaticHtml(12);

    expect(result).toContain('.custom { color: red; font-size: 14px; }');
  });

  it('should handle different JavaScript configurations', () => {
    mockGetJavaScript.mockReturnValue('console.log("Custom JS");');

    const result = getStaticHtml(10);

    expect(result).toContain('console.log("Custom JS");');
  });

  it('should contain proper viewport meta tag', () => {
    const result = getStaticHtml(0);

    expect(result).toContain(
      '<meta name="viewport" content="width=device-width, initial-scale=1.0">',
    );
  });

  it('should not require any parameters', () => {
    // This test ensures the function signature doesn't change
    expect(() => getStaticHtml(1)).not.toThrow();
  });

  describe('conditional rendering with workspace metadata', () => {
    // Pinned after the v3.31.0 campaign: while it is live the showcase has no
    // button of its own (covered by the campaign tests above).
    beforeEach(() => {
      jest.useFakeTimers().setSystemTime(new Date('2026-12-26T00:00:01Z'));
    });

    afterEach(() => {
      jest.useRealTimers();
    });

    const mockMetadata = {
      totalLogs: 150,
      totalFiles: 25,
      repositories: [
        {
          name: 'frontend',
          path: '/workspace/frontend',
          logCount: 100,
          fileCount: 15,
          topNestedFolder: {
            relativePath: 'src/components',
            logCount: 60,
            percentage: 60,
          },
        },
      ],
      logTypeDistribution: [
        { type: 'console.log', count: 100, percentage: 67 },
        { type: 'console.error', count: 50, percentage: 33 },
      ],
    };

    it('should show analytics section when metadata is provided and logCount > 0', () => {
      const result = getStaticHtml(150, mockMetadata);

      // Should contain analytics section
      expect(result).toContain('Your Workspace Analytics');
      expect(result).toContain('150 Logs');

      // Should show the Pro CTA (tagline + button)
      expect(result).toContain('Find, filter, and clean up every debug log');
      expect(result).toContain('Check Turbo Pro');

      // Should show the supporting subtitle (mechanism + reassurance)
      expect(result).toContain('Pay once, yours forever.');

      // Pro features now live in the locked board inside the analytics card
      expect(result).toContain('Unlock with Turbo Pro');
    });

    it('should skip analytics section when metadata is null', () => {
      const result = getStaticHtml(100, null);

      // Should NOT contain analytics section
      expect(result).not.toContain('Your Workspace Analytics');
      expect(result).not.toContain('100 Logs');

      // Pro features should still be shown
      expect(result).toContain('Unlock with Turbo Pro');
    });

    it('should skip analytics section when logCount is 0', () => {
      const result = getStaticHtml(0, mockMetadata);

      // Should NOT contain analytics section even with metadata
      expect(result).not.toContain('Your Workspace Analytics');

      // Pro features should still be shown
      expect(result).toContain('Unlock with Turbo Pro');
    });

    it('should show Pro CTA when analytics is shown', () => {
      const result = getStaticHtml(150, mockMetadata);

      // Should contain Pro CTA button and tagline
      expect(result).toContain('Check Turbo Pro');
      expect(result).toContain('Find, filter, and clean up every debug log');
    });

    it('should show Pro CTA when analytics is not shown', () => {
      const result = getStaticHtml(100, null);

      // Should still contain CTA
      expect(result).toContain('Check Turbo Pro');
      expect(result).toContain('Find, filter, and clean up every debug log');
    });

    it('shows descriptions for hero features and names only for the rest', () => {
      const result = getStaticHtml(123, mockMetadata);

      // Hero (v3.25.0) features render their description...
      expect(result).toContain(
        'Keep debug logs like these out of every commit',
      );
      expect(result).toContain(
        'See exactly what will be removed before you commit',
      );
      // ...supporting features collapse to a name-only row (no description).
      expect(result).toContain('Workspace Tree View');
      expect(result).not.toContain(
        'Manage every log across your files in one place',
      );
    });

    it('should include testimonial in both scenarios', () => {
      const resultWithAnalytics = getStaticHtml(150, mockMetadata);
      const resultWithoutAnalytics = getStaticHtml(100, null);

      // Both should contain the Caio Lemos testimonial
      expect(resultWithAnalytics).toContain('Caio Lemos');
      expect(resultWithoutAnalytics).toContain('Caio Lemos');

      expect(resultWithAnalytics).toContain('The Pro Plan is super worthy');
      expect(resultWithoutAnalytics).toContain('The Pro Plan is super worthy');

      // With his role on its own line under the name
      const role = '<div class="testimonial-role">A proud Turbo user</div>';
      expect(resultWithAnalytics).toContain(role);
      expect(resultWithAnalytics.indexOf('Caio Lemos')).toBeLessThan(
        resultWithAnalytics.indexOf(role),
      );
    });

    it('should include Auto-Cleanup on Commit feature with version badge', () => {
      const result = getStaticHtml(150, mockMetadata);

      // Newest Pro feature, badged with its version
      expect(result).toContain('Auto-Cleanup on Commit');
      expect(result).toContain('v3.25.0');
      expect(result).toContain(
        'Keep debug logs like these out of every commit',
      );

      // Git Filter is a compact, name-only supporting row (no badge, no description).
      expect(result).toContain('Git Filter');
      expect(result).not.toContain('Focus on the logs in your changed files');
    });

    it('should include all Pro features regardless of analytics visibility', () => {
      const resultWithAnalytics = getStaticHtml(150, mockMetadata);
      const resultWithoutAnalytics = getStaticHtml(0, null);

      const features = [
        'Auto-Cleanup on Commit',
        'Live Cleanup Preview',
        'Git Filter',
        'Workspace Tree View',
      ];

      features.forEach((feature) => {
        expect(resultWithAnalytics).toContain(feature);
        expect(resultWithoutAnalytics).toContain(feature);
      });
    });

    it('should include correct UTM parameters in CTAs', () => {
      const result = getStaticHtml(150, mockMetadata);

      // Should have UTM parameters for tracking
      expect(result).toContain('utm_source=panel');
      expect(result).toContain('utm_campaign=workspace_log_count');
      expect(result).toContain('utm_medium=dynamic_panel');

      // Should have position tracking
      expect(result).toContain('position=after_analytics');
    });

    it('links the "Unlock with Turbo Pro" board header to the Pro page', () => {
      const result = getStaticHtml(150, mockMetadata);

      expect(result).toContain('class="pro-unlock-link"');
      expect(result).toContain('position=locked_board');
      expect(result).toContain('variant=panel-pro-unlock');
    });
  });

  describe('the "What\'s New" line', () => {
    it('names the release and comes before the analytics', () => {
      const result = getStaticHtml(3, null, '3.33.0');

      expect(result).toContain('onclick="showReleasePanel()"');
      expect(result).toContain("What's New in v3.33.0");
      expect(result.indexOf("What's New in v3.33.0")).toBeLessThan(
        result.indexOf('class="workspace-analytics-card'),
      );
    });

    it('also shows in a workspace with no logs', () => {
      expect(getStaticHtml(0, null, '3.33.0')).toContain(
        "What's New in v3.33.0",
      );
    });

    it('does not show without a release to open', () => {
      expect(getStaticHtml(3, null)).not.toContain('showReleasePanel()');
    });
  });
});
