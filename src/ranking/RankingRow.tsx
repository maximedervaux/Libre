import { memo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, ReduceMotion, useReducedMotion } from 'react-native-reanimated';
import { useReorderableDrag } from 'react-native-reorderable-list';
import { colors, space } from '../shared/theme';
import { Cover } from '../shared/ui/Cover';
import { Body, Muted } from '../shared/ui/Text';

export const HANDLE_WIDTH = 52;
/** Line height of « Retirer ». */
export const REMOVE_HEIGHT = 22;

/** Replaces the slide: the list draws again the rows that moved, which then fade in. */
const FADE = FadeIn.duration(200).reduceMotion(ReduceMotion.Never);

type Props = {
  id: string;
  title: string;
  author: string;
  cover: string | null;
  position: number;
  isLast: boolean;
  highlighted: boolean;
  height: number;
  onMove: (id: string, offset: -1 | 1) => void;
  onRemove?: (id: string) => void;
};

/** Takes plain values and stable callbacks: moving a book only renders the rows that changed. */
export const RankingRow = memo(function RankingRow({
  id, title, author, cover, position, isLast, highlighted, height, onMove, onRemove,
}: Props) {
  const drag = useReorderableDrag();
  const reduced = useReducedMotion();
  return (
    <Animated.View
      entering={reduced ? FADE : undefined}
      accessible
      accessibilityLabel={`${position}, ${title}${author === '' ? '' : `, ${author}`}`}
      accessibilityActions={[
        ...(position > 1 ? [{ name: 'up', label: 'Monter d’une place' }] : []),
        ...(isLast ? [] : [{ name: 'down', label: 'Descendre d’une place' }]),
        ...(onRemove ? [{ name: 'remove', label: 'Retirer du classement' }] : []),
      ]}
      onAccessibilityAction={({ nativeEvent: { actionName } }) => {
        if (actionName === 'remove') onRemove?.(id);
        else onMove(id, actionName === 'up' ? -1 : 1);
      }}
      style={[styles.row, highlighted && styles.highlighted, { height }]}
    >
      <Body style={styles.position}>{position}</Body>
      <Cover name={cover} title={title} width={48} />
      <View style={styles.text}>
        <Body numberOfLines={1}>{title}</Body>
        {author !== '' && <Muted numberOfLines={1}>{author}</Muted>}
        {onRemove && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Retirer ${title} du classement`}
            hitSlop={REMOVE_SLOP}
            onPress={() => onRemove(id)}
            style={styles.remove}
          >
            <Muted style={styles.removeText}>Retirer</Muted>
          </Pressable>
        )}
      </View>
      {/* Screen readers use the actions of the row instead. */}
      <Pressable
        accessible={false}
        importantForAccessibility="no-hide-descendants"
        onPressIn={drag}
        style={styles.handle}
      >
        <Body style={styles.grip}>≡</Body>
      </Pressable>
    </Animated.View>
  );
});

// A target of 44 points, without a taller row.
const REMOVE_SLOP = { top: 12, bottom: 10, right: space.m };

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.s,
    paddingLeft: space.s,
    borderWidth: 1,
    borderColor: 'transparent',
    borderRadius: 12,
    backgroundColor: colors.paper, // hides the rows it slides over
  },
  highlighted: { borderColor: colors.ink },
  position: { minWidth: 24, textAlign: 'center' },
  text: { flex: 1, alignSelf: 'stretch', justifyContent: 'center' },
  remove: { alignSelf: 'flex-start' },
  removeText: { textDecorationLine: 'underline' },
  handle: { width: HANDLE_WIDTH, alignSelf: 'stretch', alignItems: 'center', justifyContent: 'center' },
  grip: { fontSize: 24, lineHeight: 30 },
});
