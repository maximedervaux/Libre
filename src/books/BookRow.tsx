import { router } from 'expo-router';
import { memo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { space } from '../shared/theme';
import { Cover } from '../shared/ui/Cover';
import { Body, Muted } from '../shared/ui/Text';

export function openBook(id: string) {
  router.push({ pathname: '/livre/[id]', params: { id } });
}

type Props = {
  id: string;
  title: string;
  author: string;
  cover: string | null;
  /** From `rowHeight`: the list needs it before drawing the row. */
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
