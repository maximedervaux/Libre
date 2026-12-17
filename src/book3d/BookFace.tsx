import { Image, Platform, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';
import { colors, space } from '../shared/theme';
import { Body } from '../shared/ui/Text';
import { faceTransform, type Face } from './faceTransform';

// iOS coupe les faces par le plan du fond si on garde la profondeur ; Android en a besoin.
const FLATTEN = Platform.OS === 'ios';
const DISTANCE = 900;
const TILT = 0.15;
// Chaque face déborde d'un demi-point : le lissage des bords laisserait sinon voir le fond aux arêtes.
const OVERLAP = 1;
const PAGE_LINES = [0, 1, 2, 3, 4, 5];

type Props = {
  face: Face;
  angle: SharedValue<number>;
  width: number;
  height: number;
  thickness: number;
  coverUri: string | null;
  coverLoaded: boolean;
  title: string;
  author: string;
  onRatio: (ratio: number) => void;
};

export function BookFace(props: Props) {
  const { face, angle, width, height, thickness } = props;
  const faceWidth = (face === 'front' || face === 'back' ? width : thickness) + OVERLAP;
  const transform = useAnimatedStyle(() => {
    const pose = { width, thickness, rotateX: TILT, rotateY: angle.get(), distance: DISTANCE };
    const { matrix, visible } = faceTransform(face, pose, FLATTEN);
    return { opacity: visible ? 1 : 0, transform: [{ matrix }] };
  });
  // Android lisse chaque calque à part, d'où un filet clair aux arêtes : une seule texture par face l'évite.
  return (
    <Animated.View
      renderToHardwareTextureAndroid
      style={[styles.face, { width: faceWidth, height, left: (width - faceWidth) / 2 }, transform]}
    >
      {face === 'pages' ? <Pages /> : face === 'front' ? <Front {...props} /> : <Binding {...props} />}
    </Animated.View>
  );
}

// Le titre tient lieu de couverture tant que l'image manque, puis s'efface : son fond
// sombre dessinerait un liseré autour d'une couverture claire.
function Front({ coverUri, coverLoaded, title, author, height, onRatio }: Props) {
  return (
    <>
      {!coverLoaded && (
        <View style={styles.typographic}>
          <Body numberOfLines={5} style={[styles.onInk, { fontSize: height * 0.08, lineHeight: height * 0.1 }]}>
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
          numberOfLines={1}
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

function Pages() {
  return (
    <View style={styles.pages}>
      {PAGE_LINES.map((line) => <View key={line} style={styles.pageLine} />)}
    </View>
  );
}

const styles = StyleSheet.create({
  face: { position: 'absolute', top: 0, overflow: 'hidden' },
  typographic: { flex: 1, justifyContent: 'space-between', padding: space.m, backgroundColor: colors.ink },
  onInk: { color: colors.paper },
  binding: { flex: 1, backgroundColor: colors.ink },
  // Voile d'encre à 65 % : l'image à 35 % sur l'encre, sans calque de plus.
  veiled: { opacity: 0.35 },
  spineTitle: {
    position: 'absolute',
    paddingHorizontal: space.m,
    textAlign: 'center',
    color: 'white',
    transform: [{ rotate: '90deg' }],
  },
  pages: { flex: 1, flexDirection: 'row', justifyContent: 'space-evenly', backgroundColor: '#EFE6D2' },
  pageLine: { width: StyleSheet.hairlineWidth, backgroundColor: colors.rule },
});
