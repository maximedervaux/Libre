import { Image, Platform, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';
import { colors, space } from '../shared/theme';
import { Body } from '../shared/ui/Text';
import type { BookDriver } from './Book3D';
import { Edge } from './Edge';
import { faceTransform, type Face } from './faceTransform';
import type { Finish } from './finish';
import { Endpaper, FirstPage } from './Inside';
import { RIBBON_HANG, SlidingRibbon } from './Ribbon';

// With depth kept, iOS clips the faces against the back plane; Android needs it.
const FLATTEN = Platform.OS === 'ios';
const DISTANCE = 900;
const TILT = 0.15;
// Each face overflows by half a point: otherwise edge smoothing would show the background at the edges.
const OVERLAP = 1;

type Props = {
  face: Face;
  angle: SharedValue<number>;
  driver?: BookDriver;
  width: number;
  height: number;
  thickness: number;
  coverUri: string | null;
  coverLoaded: boolean;
  title: string;
  author: string;
  finish: Finish;
  onRatio: (ratio: number) => void;
};

export function BookFace(props: Props) {
  const { face, angle, driver, width, height, thickness, finish, title } = props;
  const open = driver?.open;
  const faceWidth = face === 'spine' || face === 'pages' ? thickness + OVERLAP
    : face === 'ribbon' ? width : width + OVERLAP;
  // The ribbon's plane reaches as far above the book as it hangs below: its centre stays the book's.
  const hang = face === 'ribbon' ? height * RIBBON_HANG : 0;
  const transform = useAnimatedStyle(() => {
    const pose = { width, thickness, rotateX: TILT, rotateY: angle.get(), distance: DISTANCE, open: open?.get() };
    const { matrix, visible } = faceTransform(face, pose, FLATTEN);
    return { opacity: visible ? 1 : 0, transform: [{ matrix }] };
  });
  // Android smooths each layer apart, leaving a light line at the edges: one texture per face avoids it.
  return (
    <Animated.View
      renderToHardwareTextureAndroid
      style={[
        styles.face,
        { width: faceWidth, height: height + 2 * hang, top: -hang, left: (width - faceWidth) / 2 },
        transform,
      ]}
    >
      {face === 'ribbon' ? (
        finish.ribbon !== 'none' && (
          <SlidingRibbon ribbon={finish.ribbon} width={width} height={height} top={hang} out={driver?.ribbon} />
        )
      ) : face === 'pages' ? (
        <Edge edge={finish.edge} />
      ) : face === 'page' ? (
        <FirstPage title={title} height={height} />
      ) : face === 'inside' ? (
        <Endpaper />
      ) : face === 'front' ? (
        <Front {...props} />
      ) : (
        <Binding {...props} />
      )}
    </Animated.View>
  );
}

// The title stands in for the cover while the image is missing, then fades out: its dark
// background would draw an outline around a light cover.
function Front({ coverUri, coverLoaded, title, author, height, driver, onRatio }: Props) {
  // The book of a demo wears its short title large, whatever the reader's font size.
  const size = height * (driver ? 0.17 : 0.08);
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

function Binding({ face, coverUri, coverLoaded, title, height, thickness }: Props) {
  return (
    <View style={styles.binding}>
      {/* After the front: a remote image is then in the cache, and the spine never takes colour first. */}
      {coverUri && coverLoaded && (
        <Image source={{ uri: coverUri }} blurRadius={20} style={[StyleSheet.absoluteFill, styles.veiled]} />
      )}
      {face === 'spine' && (
        <Body
          numberOfLines={1} allowFontScaling={false} // The spine keeps its width.
          style={[
            styles.spineTitle,
            {
              width: height,
              left: (thickness - height) / 2,
              top: (height - thickness) / 2,
              lineHeight: thickness,
              fontSize: thickness * 0.4,
            },
          ]}
        >
          {title}
        </Body>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  face: { position: 'absolute', overflow: 'hidden' },
  typographic: { flex: 1, justifyContent: 'space-between', backgroundColor: colors.ink },
  onInk: { color: colors.paper },
  binding: { flex: 1, backgroundColor: colors.ink },
  // A 65 % ink veil: the image at 35 % over the ink, without an extra layer.
  veiled: { opacity: 0.35 },
  spineTitle: {
    position: 'absolute',
    paddingHorizontal: space.m,
    textAlign: 'center',
    color: 'white',
    transform: [{ rotate: '90deg' }],
  },
});
