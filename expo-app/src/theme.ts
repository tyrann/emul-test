// Swiss poster palette: flat shapes, soft colors, one strong ink.
export const C = {
  paper: '#f3efe6',
  ink: '#1f1f1f',
  mute: '#8a857b',
  rule: '#d9d3c7',
  red: '#e2725b',
  sage: '#9bb59a',
  sky: '#8fb2c9',
  sand: '#e8c98f',
  rose: '#d9a5a0',
  up: '#5f8a5e',
  down: '#c0584a',
} as const;

export const label = {
  fontSize: 11,
  fontWeight: '700',
  letterSpacing: 1.3,
  textTransform: 'uppercase',
  color: C.mute,
} as const;
