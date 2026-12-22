import { StyleSheet, View } from 'react-native';
import { accents, colors } from '../shared/theme';
import { Body } from '../shared/ui/Text';

const LINES = [0, 1, 2, 3, 4];

/** What an open book shows on the right: its title, then ruled lines to write on. */
export function FirstPage({ title, height }: { title: string; height: number }) {
  return (
    <View style={[styles.page, { padding: height * 0.08 }]}>
      <Body
        numberOfLines={1}
        adjustsFontSizeToFit
        allowFontScaling={false}
        style={{ fontSize: height * 0.13, lineHeight: height * 0.18 }}
      >
        {title}
      </Body>
      <View style={styles.lines}>
        {LINES.map((line) => <View key={line} style={styles.line} />)}
      </View>
    </View>
  );
}

/** The back of the front cover: coloured paper, inside a border of ink. */
export function Endpaper() {
  return <View style={styles.endpaper} />;
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.paper },
  lines: { flex: 1, justifyContent: 'space-evenly' },
  line: { height: 1, backgroundColor: colors.rule },
  endpaper: { flex: 1, backgroundColor: accents.lavender, borderWidth: 3, borderColor: colors.ink },
});
