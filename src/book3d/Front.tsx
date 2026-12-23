import { Image, StyleSheet, View } from 'react-native';
import { colors } from '../shared/theme';
import { Body } from '../shared/ui/Text';
import { useTypeface } from '../shared/useTypeface';
import type { BookDriver } from './Book3D';

type Props = {
  coverUri: string | null;
  coverLoaded: boolean;
  title: string;
  author: string;
  height: number;
  driver?: BookDriver;
  onRatio: (ratio: number) => void;
};

// The title stands in for the cover while the image is missing, then fades out: its dark
// background would draw an outline around a light cover.
export function Front({ coverUri, coverLoaded, title, author, height, driver, onRatio }: Props) {
  const { coverTitle } = useTypeface();
  // The book of a demo wears its short title large, whatever the reader's font size.
  const size = height * (driver ? coverTitle : 0.08);
  return (
    <>
      {!coverLoaded && (
        <View style={[styles.typographic, { padding: height / 15 }]}>
          <Body
            numberOfLines={5}
            allowFontScaling={!driver}
            style={[styles.onInk, { fontSize: size, lineHeight: size * 1.25 }]}
          >
            {title}
          </Body>
          <Body numberOfLines={2} style={[styles.onInk, { fontSize: height * 0.05, lineHeight: height * 0.07 }]}>
            {author}
          </Body>
        </View>
      )}
      {coverUri && (
        <Image
          source={{ uri: coverUri }}
          fadeDuration={0}
          onLoad={({ nativeEvent: { source } }) => onRatio(source.width / source.height)}
          style={StyleSheet.absoluteFill}
        />
      )}
    </>
  );
}

const styles = StyleSheet.create({
  typographic: { flex: 1, justifyContent: 'space-between', backgroundColor: colors.ink },
  onInk: { color: colors.paper },
});
