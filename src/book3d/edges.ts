import type { EdgeId } from '../achievements/catalog';

/** Evenly spaced stripes: how many, and the share of its step each one fills. */
type Stripes = { count: number; fill: number; colour: string };
export type EdgeLook = {
  /** A colour, or a gradient. */
  base: string;
  specks?: string;
  rows?: Stripes;
  columns?: Stripes;
  /** On a dark edge, dark page lines vanish: the paper shows through instead. */
  dark?: boolean;
};

const VEIL = 'rgba(247, 242, 231, 0.5)';

/** Like old books, whose edges were stained, sprinkled or gilded; then what each achievement brings to mind. */
export const EDGES: Record<EdgeId, EdgeLook> = {
  marbled: { base: '#8E2F25', specks: '#4E1712' },
  blue: { base: '#2F4A7A' },
  black: { base: '#1F1B16', dark: true },
  gilded: { base: 'linear-gradient(180deg, #C9A227 0%, #E8CF7A 100%)' },
  gingham: {
    base: '#B8322A',
    rows: { count: 20, fill: 0.5, colour: VEIL },
    columns: { count: 3, fill: 0.5, colour: VEIL },
  },
  dawn: { base: 'linear-gradient(180deg, #8C7BB5 0%, #E58A8A 45%, #F6C667 100%)' },
  mist: { base: 'linear-gradient(180deg, #8FA3AE 0%, #D3DCDD 100%)' },
  brick: { base: '#A8512F', rows: { count: 18, fill: 0.14, colour: '#E3D3BD' } },
  wood: { base: '#8A5A34', columns: { count: 4, fill: 0.3, colour: '#6E4425' } },
  rainbow: {
    base: 'linear-gradient(180deg, #C8453B 0%, #E39A3B 22%, #E8CF5A 40%, #5E9E6B 60%, #3F74A8 80%, #77508F 100%)',
  },
  forest: { base: '#2F5D46' },
  violet: { base: '#5A3A7E', specks: '#B79AD6' },
  starry: { base: '#1B2347', specks: '#F0D98A', dark: true },
  silver: { base: 'linear-gradient(180deg, #8E959B 0%, #E6E9EB 50%, #A3AAB0 100%)' },
  opal: { base: 'linear-gradient(180deg, #F3B8CF 0%, #C9B8F0 35%, #A9DCEB 65%, #BFE8C4 100%)' },
};
