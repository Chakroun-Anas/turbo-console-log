// v3.31.0 Christmas decorations for the freemium and release panels: a snow
// layer behind the content and a lights garland at the top. CSS only (no
// script), pointer-events: none everywhere, and everything stops under
// prefers-reduced-motion. The snow sits behind .container, so it never covers
// a CTA, and each see-through card gets the panel's own #1e1e1e underneath its
// tint (same colours), so the snow shows only in the gaps, never behind text.
// Christmas red, gold, pine green and ice blue: no orange.
export const CHRISTMAS_LIGHT_COLORS = [
  '#E8414F',
  '#FFD166',
  '#2DA65A',
  '#9CE3F0',
] as const;

export function getChristmasStyles(): string {
  return `
        .container { position: relative; z-index: 1; }

        /* Solid base under the see-through cards: the snow stays in the gaps. */
        .dynamic-content { background: linear-gradient(rgba(255, 255, 255, 0.08), rgba(255, 255, 255, 0.08)), #1e1e1e; }
        .countdown-widget { background: linear-gradient(rgba(30, 30, 30, 0.8), rgba(30, 30, 30, 0.8)), #1e1e1e; }
        .section { background: linear-gradient(rgba(255, 255, 255, 0.05), rgba(255, 255, 255, 0.05)), #1e1e1e; }
        .media-showcase-cta { background: linear-gradient(rgba(255, 255, 255, 0.05), rgba(255, 255, 255, 0.05)), #1e1e1e; }
        .testimonial-section { background: linear-gradient(rgba(72, 191, 227, 0.08), rgba(72, 191, 227, 0.08)), #1e1e1e; }
        .settings-demo { background: linear-gradient(rgba(0, 0, 0, 0.22), rgba(0, 0, 0, 0.22)), #1e1e1e; }
        .cleanup-demo { background: linear-gradient(rgba(0, 0, 0, 0.35), rgba(0, 0, 0, 0.35)), #1e1e1e; }
        .tree-demo { background: linear-gradient(rgba(0, 0, 0, 0.35), rgba(0, 0, 0, 0.35)), #1e1e1e; }
        .video-component { background: linear-gradient(rgba(255, 255, 255, 0.05), rgba(255, 255, 255, 0.05)), #1e1e1e; }
        .youtube-video-card { background: linear-gradient(rgba(255, 255, 255, 0.05), rgba(255, 255, 255, 0.05)), #1e1e1e; }
        .workspace-analytics-card { background: linear-gradient(135deg, rgba(156, 39, 176, 0.1) 0%, rgba(233, 30, 99, 0.05) 100%), #1e1e1e; }

        .christmas-snow {
          position: fixed;
          inset: 0;
          z-index: 0;
          overflow: hidden;
          pointer-events: none;
        }

        .christmas-snowflake {
          position: absolute;
          top: -10px;
          border-radius: 50%;
          background: #ffffff;
          box-shadow: 0 0 4px rgba(255, 255, 255, 0.8);
          will-change: transform;
          animation-name: christmas-fall;
          animation-timing-function: linear;
          animation-iteration-count: infinite;
        }

        @keyframes christmas-fall {
          0% { transform: translate3d(0, -10px, 0); }
          50% { transform: translate3d(14px, 50vh, 0); }
          100% { transform: translate3d(-8px, 105vh, 0); }
        }

        .christmas-lights {
          display: flex;
          justify-content: space-around;
          align-items: flex-start;
          height: 18px;
          margin: -8px 0 12px;
          border-top: 1px solid rgba(255, 255, 255, 0.25);
          pointer-events: none;
        }

        .christmas-light {
          width: 7px;
          height: 11px;
          border-radius: 50% 50% 50% 50% / 60% 60% 40% 40%;
          animation: christmas-twinkle 1.8s ease-in-out infinite;
        }

        .christmas-light:nth-child(even) { margin-top: 3px; animation-delay: 0.6s; }
        .christmas-light:nth-child(3n) { animation-delay: 1.1s; }

        @keyframes christmas-twinkle {
          0%, 100% { opacity: 1; transform: scale(1); }
          50% { opacity: 0.4; transform: scale(0.8); }
        }

        @media (prefers-reduced-motion: reduce) {
          .christmas-snow { display: none; }
          .christmas-light { animation: none; }
        }

        /* VS Code's own "Reduce Motion" setting, which webviews expose as a
           class on body, independent of the OS preference above. */
        body.vscode-reduce-motion .christmas-snow { display: none; }
        body.vscode-reduce-motion .christmas-light { animation: none; }
  `;
}
