import { Platform } from 'react-native';

export const colors = {
  paper: '#F7F2E7',
  ink: '#1F1B16',
  muted: '#6B6257',
  rule: '#D9D0BF',
  danger: '#8C2F1B',
  levels: ['#EBE3D3', '#CFC5B2', '#A3988A', '#6B6257', '#1F1B16'],
} as const;

export const fonts = {
  serif: Platform.select({ ios: 'Georgia', default: 'serif' }),
  mono: Platform.select({ ios: 'Menlo', default: 'monospace' }),
} as const;

export const space = { s: 8, m: 16, l: 32 } as const;
