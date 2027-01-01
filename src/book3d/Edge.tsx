import { StyleSheet, View } from 'react-native';
import { colors } from '../shared/theme';
import { type EdgeLook, EDGES } from './edges';
import type { Finish } from './finish';

const PAGE_LINES = [0, 1, 2, 3, 4, 5];
const PAPER: EdgeLook = { base: '#EFE6D2' };
// Sprinkled by hand once, the same on every book: [left %, top %, size].
const SPECKS: [number, number, number][] = [
  [12, 4, 3], [58, 9, 2], [30, 16, 4], [74, 22, 2], [18, 29, 2], [50, 34, 3], [80, 41, 3],
  [8, 47, 3], [40, 53, 2], [66, 58, 4], [24, 65, 3], [56, 71, 2], [84, 76, 2], [14, 83, 4],
  [44, 88, 3], [70, 94, 2],
];

/** The fore-edge, on the pages face: paper by default, or the edge the reader unlocked. */
export function Edge({ edge }: { edge: Finish['edge'] }) {
  const { base, specks, rows, columns, dark } = edge === 'paper' ? PAPER : EDGES[edge];
  const gradient = base.startsWith('linear-gradient');
  return (
    <View style={[styles.pages, gradient ? { experimental_backgroundImage: base } : { backgroundColor: base }]}>
      {rows && (
        <View style={StyleSheet.absoluteFill}>
          {Array.from({ length: rows.count }, (_, row) => (
            <View key={row} style={styles.step}>
              <View style={{ height: `${rows.fill * 100}%`, backgroundColor: rows.colour }} />
            </View>
          ))}
        </View>
      )}
      {columns && (
        <View style={[StyleSheet.absoluteFill, styles.across]}>
          {Array.from({ length: columns.count }, (_, column) => (
            <View key={column} style={[styles.step, styles.across]}>
              <View style={{ width: `${columns.fill * 100}%`, backgroundColor: columns.colour }} />
            </View>
          ))}
        </View>
      )}
      {specks && SPECKS.map(([left, top, size]) => (
        <View
          key={`${left}-${top}`}
          style={[
            styles.speck,
            { left: `${left}%`, top: `${top}%`, width: size, height: size, backgroundColor: specks },
          ]}
        />
      ))}
      {PAGE_LINES.map((line) => (
        <View key={line} style={[styles.pageLine, edge !== 'paper' && styles.darkLine, dark && styles.lightLine]} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  pages: { flex: 1, flexDirection: 'row', justifyContent: 'space-evenly' },
  pageLine: { width: StyleSheet.hairlineWidth, backgroundColor: colors.rule },
  // The lines of the pages, still seen through the colour.
  darkLine: { backgroundColor: 'rgba(31, 27, 22, 0.18)' },
  lightLine: { backgroundColor: 'rgba(247, 242, 231, 0.22)' },
  speck: { position: 'absolute', borderRadius: 2 },
  step: { flex: 1 },
  across: { flexDirection: 'row' },
});
