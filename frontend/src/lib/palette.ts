// Keep in sync with the `:root` palette in `src/app/globals.css` (for SVG props and OG images).
// Key names are historical (forest/moss/cream…); the values are the Lavender Mist palette.
export const palette = {
  forest: '#4a5a78',
  fern: '#6b7d9e',
  moss: '#b4afd4',
  cream: '#ecebf2',
  brick: '#a9505f',

  forestDeep: '#333f58',
  forestBlack: '#1f2433',
  mossWash: '#eeecf6',

  ink: '#22252f',
  inkBody: '#2c303c',
  slate: '#535868',
  mutedForeground: '#5f6373',
  border: '#dedde6',
  background: '#f8f8fa',
} as const;

export const chartSeries = [
  palette.forest,
  palette.fern,
  palette.moss,
  palette.brick,
  '#8a7d92',
] as const;

export const trend = {
  up: palette.moss,
  down: '#d27a88',
} as const;
