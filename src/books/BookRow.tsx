import { router } from 'expo-router';
import { memo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { space } from '../shared/theme';
import { Cover } from '../shared/ui/Cover';
import { Body, Muted } from '../shared/ui/Text';

const MIN_HEIGHT = 88;
// Line heights of Body (title) and Muted (author).
const TEXT_HEIGHT = 25 + 22;

/**
 * The list needs the height of a row before drawing it; it follows the system font size.
 * `extra` is the line height of what is written under the author.
 */
export function rowHeight(fontScale: number, extra = 0): number {
  return Math.max(MIN_HEIGHT, Math.ceil((TEXT_HEIGHT + extra) * fontScale) + space.m);
}

export function openBook(id: string) {
  router.push({ pathname: '/livre/[id]', params: { id } });
}

type Props = {
  id: string;
  title: string;
  author: string;
  cover: string | null;
  height: number;
  /** Opens the book by default. */
  onPress?: (id: string) => void;
};

/** Takes plain values, not the book: reading the list again does not render every row again. */
export const BookRow = memo(function BookRow({
  id, title, author, cover, height, onPress = openBook,
}: Props) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={author === '' ? title : `${title}, ${author}`}
      onPress={() => onPress(id)}
      style={[styles.row, { height }]}
    >
      <Cover name={cover} title={title} width={48} />
      <View style={styles.text}>
        <Body numberOfLines={1}>{title}</Body>
        {author !== '' && <Muted numberOfLines={1}>{author}</Muted>}
      </View>
    </Pressable>
  );
});

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: space.m },
  text: { flex: 1 },
});
