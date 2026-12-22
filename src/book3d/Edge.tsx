import { StyleSheet, View } from 'react-native';
import { colors } from '../shared/theme';
import type { Finish } from './finish';

const PAGE_LINES = [0, 1, 2, 3, 4, 5];
const PAPER = '#EFE6D2';
/** Sober, like old books: their edges were stained, sprinkled or gilded. */
const COLOURS = { marbled: '#8E2F25', blue: '#2F4A7A', black: '#1F1B16' } as const;
const GILDED = 'linear-gradient(180deg, #C9A227 0%, #E8CF7A 100%)';
const SPECK = '#4E1712';
// Sprinkled by hand once, the same on every book: [left %, top %, size].
const SPECKS: [number, number, number][] = [
  [12, 4, 3], [58, 9, 2], [30, 16, 4], [74, 22, 2], [18, 29, 2], [50, 34, 3], [80, 41, 3],
  [8, 47, 3], [40, 53, 2], [66, 58, 4], [24, 65, 3], [56, 71, 2], [84, 76, 2], [14, 83, 4],
  [44, 88, 3], [70, 94, 2],
];

/** The fore-edge, on the pages face: paper by default, or the edge the reader unlocked. */
export function Edge({ edge }: { edge: Finish['edge'] }) {
  const coloured = edge !== 'paper';
  return (
    <View
      style={[
        styles.pages,
        edge === 'gilded'
          ? { experimental_backgroundImage: GILDED }
          : { backgroundColor: edge === 'paper' ? PAPER : COLOURS[edge] },
      ]}
    >
      {edge === 'marbled' && SPECKS.map(([left, top, size]) => (
        <View
          key={`${left}-${top}`}
          style={[styles.speck, { left: `${left}%`, top: `${top}%`, width: size, height: size }]}
        />
      ))}
      {PAGE_LINES.map((line) => (
        <View key={line} style={[styles.pageLine, coloured && styles.darkLine, edge === 'black' && styles.lightLine]} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  pages: { flex: 1, flexDirection: 'row', justifyContent: 'space-evenly' },
  pageLine: { width: StyleSheet.hairlineWidth, backgroundColor: colors.rule },
  // The lines of the pages, still seen through the colour.
  darkLine: { backgroundColor: 'rgba(31, 27, 22, 0.18)' },
  // On black, dark lines vanish: the paper shows through instead.
  lightLine: { backgroundColor: 'rgba(247, 242, 231, 0.22)' },
  speck: { position: 'absolute', borderRadius: 2, backgroundColor: SPECK },
});
