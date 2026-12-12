import { CHRISTMAS_LIGHT_COLORS } from '../styles/getChristmasStyles';

const SNOWFLAKES = 18;
const LIGHTS = 16;

// Deterministic spread (no Math.random), so the markup is stable and testable.
function snowflakeHtml(index: number): string {
  const left = (index * 37) % 100;
  const size = 3 + (index % 4);
  const duration = 9 + ((index * 7) % 9);
  const delay = -((index * 5) % 17);
  const opacity = 0.5 + (index % 5) * 0.1;
  return `<span class="christmas-snowflake" style="left: ${left}%; width: ${size}px; height: ${size}px; opacity: ${opacity.toFixed(1)}; animation-duration: ${duration}s; animation-delay: ${delay}s;"></span>`;
}

function lightHtml(index: number): string {
  const color = CHRISTMAS_LIGHT_COLORS[index % CHRISTMAS_LIGHT_COLORS.length];
  return `<span class="christmas-light" style="background: ${color}; box-shadow: 0 0 8px 2px ${color};"></span>`;
}

/**
 * Snow layer (fixed, behind the content) for the top of <body>.
 */
export function getChristmasSnowHtml(): string {
  return `<div class="christmas-snow" aria-hidden="true">${Array.from(
    { length: SNOWFLAKES },
    (_, index) => snowflakeHtml(index),
  ).join('')}</div>`;
}

/**
 * Lights garland, in the normal flow at the top of .container so it never
 * overlaps anything.
 */
export function getChristmasLightsHtml(): string {
  return `<div class="christmas-lights" aria-hidden="true">${Array.from(
    { length: LIGHTS },
    (_, index) => lightHtml(index),
  ).join('')}</div>`;
}
