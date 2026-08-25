/**
 * Curated palette of saturated, distinct colors with high visual contrast.
 */
const COLORS = [
  { color: '#E11D48', colorLight: '#E11D4833' }, // Rose
  { color: '#2563EB', colorLight: '#2563EB33' }, // Blue
  { color: '#7C3AED', colorLight: '#7C3AED33' }, // Violet
  { color: '#059669', colorLight: '#05966933' }, // Emerald
  { color: '#D97706', colorLight: '#D9770633' }, // Amber
  { color: '#EA580C', colorLight: '#EA580C33' }, // Orange
  { color: '#0891B2', colorLight: '#0891B233' }, // Cyan
  { color: '#4F46E5', colorLight: '#4F46E533' }, // Indigo
  { color: '#DB2777', colorLight: '#DB277733' }, // Pink
  { color: '#16A34A', colorLight: '#16A34A33' }, // Green
  { color: '#9333EA', colorLight: '#9333EA33' }, // Purple
  { color: '#0284C7', colorLight: '#0284C733' }, // Sky
] as const;

/**
 * Returns a random color pair for awareness presence & cursor rendering.
 */
export function getRandomColor(): { color: string; colorLight: string } {
  const index = Math.floor(Math.random() * COLORS.length);
  return { ...COLORS[index]! };
}

/**
 * Generates a random guest name like "Guest-4821".
 */
export function generateGuestName(): string {
  const id = Math.floor(Math.random() * 9000) + 1000;
  return `Guest-${id}`;
}

/**
 * Dynamically calculates whether white (#ffffff) or dark (#0f172a) text color
 * provides optimal contrast against the given background hex color using relative luminance.
 */
export function getTextContrastColor(hexColor: string): '#ffffff' | '#0f172a' {
  const cleanHex = hexColor.replace('#', '');
  const r = parseInt(cleanHex.substring(0, 2), 16) || 0;
  const g = parseInt(cleanHex.substring(2, 4), 16) || 0;
  const b = parseInt(cleanHex.substring(4, 6), 16) || 0;

  // Relative luminance according to ITU-R BT.709
  const luminance = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
  return luminance > 0.5 ? '#0f172a' : '#ffffff';
}
