import type { ExtensionContext } from 'vscode';

/**
 * Interface for Turbo Console Log analytics provider operations
 * Provides contract for analytics services while respecting privacy settings
 */
export interface TurboAnalyticsProvider {
  /**
   * Reports fresh installation of the extension
   * Only sends data if both VS Code telemetry and custom telemetry are enabled
   */
  reportFreshInstall(): Promise<void>;

  /**
   * Reports extension update events
   * Only sends data if both VS Code telemetry and custom telemetry are enabled
   */
  reportUpdate(context: ExtensionContext): Promise<void>;

  /**
   * Reports when a new user has inserted 10 commands
   * Only sends data if both VS Code telemetry and custom telemetry are enabled
   */
  reportCommandsInserted(
    context: ExtensionContext,
    count: number,
  ): Promise<void>;

  /**
   * Reports freemium panel opening events
   * Only sends data if both VS Code telemetry and custom telemetry are enabled
   */
  reportFreemiumPanelOpening(): Promise<void>;

  /**
   * Reports freemium panel CTA button clicks
   * Only sends data if both VS Code telemetry and custom telemetry are enabled
   */
  reportFreemiumPanelCtaClick(
    ctaType: string,
    ctaText: string,
    ctaUrl: string,
  ): Promise<void>;

  /**
   * Reports notification interactions (shown, clicked, deferred, dismissed)
   * Only sends data if both VS Code telemetry and custom telemetry are enabled
   */
  reportNotificationInteraction(
    context: ExtensionContext,
    notificationEvent: string,
    interactionType: 'shown' | 'clicked' | 'deferred' | 'dismissed',
    variant: string,
    reactionTimeMs?: number,
  ): Promise<void>;

  /**
   * Reports webview interactions (shown, clicked) for A/B testing with Thompson Sampling
   * Only sends data if both VS Code telemetry and custom telemetry are enabled
   */
  reportWebviewInteraction(
    version: string,
    variant: string,
    interactionType: 'shown' | 'clicked',
  ): Promise<void>;

  /**
   * Reports when monthly notification limit is reached
   * Only sends data if both VS Code telemetry and custom telemetry are enabled
   */
  reportNotificationLimitReached(
    monthKey: string,
    currentCount: number,
    maxLimit: number,
  ): Promise<void>;

  /**
   * Reports when notifications are paused due to consecutive dismissals
   * Only sends data if both VS Code telemetry and custom telemetry are enabled
   */
  reportNotificationsPaused(
    monthKey: string,
    consecutiveDismissals: number,
    pausedUntil: number,
  ): Promise<void>;

  /**
   * Reports when the release panel is shown to the user
   * Only sends data if both VS Code telemetry and custom telemetry are enabled
   */
  reportReleasePanelShown(variant: string, version: string): Promise<void>;

  /**
   * Reports when the user clicks a CTA in the release panel
   * Only sends data if both VS Code telemetry and custom telemetry are enabled
   */
  reportReleasePanelCtaClick(
    ctaUrl: string,
    variant: string,
    version: string,
  ): Promise<void>;

  /**
   * Reports each opening of Turbo Investigation's panel, and each click on its
   * button, with the variant shown
   * Only sends data if both VS Code telemetry and custom telemetry are enabled
   */
  reportTurboInvestigationPanelInteraction(
    interactionType: 'shown' | 'clicked',
    variant: string,
    isPro: boolean,
  ): Promise<void>;

  /**
   * Dispose of any resources and event listeners
   * Should be called when the extension is deactivated
   */
  dispose(): void;
}

/**
 * Data structure for fresh install analytics
 */
export interface FreshInstallAnalyticsData {
  developerId: string;
  installedAt: Date;
  timezoneOffset: number;
  extensionVersion?: string;
  vscodeVersion?: string;
  platform?: string;
}

/**
 * Data structure for extension update analytics
 */
export interface UpdateAnalyticsData {
  developerId: string;
  updatedAt: Date;
  newVersion: string;
  isPro: boolean;
  activityStatus?: string;
  timezoneOffset?: number;
  vscodeVersion?: string;
  platform?: string;
}

/**
 * Data structure for commands inserted analytics
 */
export interface CommandsInsertedAnalyticsData {
  developerId: string;
  count: number;
  isPro: boolean;
  timezoneOffset?: number;
  extensionVersion?: string;
  vscodeVersion?: string;
  platform?: string;
  updatedAt: Date;
}

/**
 * Data structure for freemium panel opening analytics
 */
export interface FreemiumPanelOpeningAnalyticsData {
  developerId: string;
  openedAt: Date;
  timezoneOffset?: number;
  extensionVersion?: string;
  vscodeVersion?: string;
  platform?: string;
}

/**
 * Data structure for freemium panel CTA click analytics
 */
export interface FreemiumPanelCtaClickAnalyticsData {
  developerId: string;
  clickedAt: Date;
  ctaType: string;
  ctaText: string;
  ctaUrl: string;
  timezoneOffset?: number;
  extensionVersion?: string;
  vscodeVersion?: string;
  platform?: string;
}
