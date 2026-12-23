import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';
import { ACHIEVEMENTS, REWARD_NAMES } from '../../achievements/catalog';
import { colors } from '../../shared/theme';
import { Card } from '../../shared/ui/Card';
import { Label, Title } from '../../shared/ui/Text';
import { bookBox, stripHeight } from '../layout';
import { dressUp } from '../poses';
import { part, spring, UNLOCK } from '../timing';
import { timeOf } from '../useDemo';
import { DemoBook } from './DemoBook';
import type { DemoProps } from './types';

const FIRST = ACHIEVEMENTS.find(({ id }) => id === 'firstPage');
/** Room the card needs at full size. */
const CARD = 128;

/** The celebration sheet, in small: « Première page » rises under the book, which gets its finishes. */
export function Unlock({ demo, index, height, width }: DemoProps) {
  const strip = stripHeight('unlock', height);
  const fit = Math.min(1, strip / CARD);
  const rise = useAnimatedStyle(() => {
    const t = timeOf(demo, index);
    const risen = spring(part(t, UNLOCK.card, UNLOCK.card + 550));
    return {
      opacity: part(t, UNLOCK.card, UNLOCK.card + 150),
      transform: [{ translateY: (1 - risen) * strip * 0.25 }, { scale: fit }],
    };
  });
  if (!FIRST) return null;
  return (
    <>
      <View style={[styles.strip, { height: strip }]}>
        <Animated.View style={[{ width: Math.min(width - 48, 320) }, rise]}>
          <Card tone="butter" style={styles.card}>
            <Label allowFontScaling={false} style={styles.ink}>Succès débloqué</Label>
            <Title allowFontScaling={false} numberOfLines={1} adjustsFontSizeToFit style={styles.name}>
              {FIRST.name}
            </Title>
            <Label allowFontScaling={false} style={styles.ink}>
              {`Récompense : ${REWARD_NAMES[FIRST.reward.id]}`}
            </Label>
          </Card>
        </Animated.View>
      </View>
      <DemoBook demo={demo} index={index} poseOf={dressUp} box={bookBox('unlock', height, width)} />
    </>
  );
}

const styles = StyleSheet.create({
  strip: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  card: { alignItems: 'center', gap: 4 },
  name: { fontSize: 28 },
  ink: { color: colors.ink },
});
