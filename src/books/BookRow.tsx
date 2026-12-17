import { router } from 'expo-router';
import { memo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { space } from '../shared/theme';
import { Cover } from '../shared/ui/Cover';
import { Body, Muted } from '../shared/ui/Text';

export const ROW_HEIGHT = 88;
// Beyond this, two lines of text no longer fit in the fixed height.
const MAX_FONT_SCALE = 1.6;

type Props = { id: string; title: string; author: string; cover: string | null };

/** Takes plain values, not the book: reading the list again does not render every row again. */
export const BookRow = memo(function BookRow({ id, title, author, cover }: Props) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={author === '' ? title : `${title}, ${author}`}
      onPress={() => router.push({ pathname: '/livre/[id]', params: { id } })}
      style={styles.row}
    >
      <Cover name={cover} title={title} width={48} />
      <View style={styles.text}>
        <Body numberOfLines={1} maxFontSizeMultiplier={MAX_FONT_SCALE}>{title}</Body>
        {author !== '' && (
          <Muted numberOfLines={1} maxFontSizeMultiplier={MAX_FONT_SCALE}>{author}</Muted>
        )}
      </View>
    </Pressable>
  );
});

const styles = StyleSheet.create({
  row: { height: ROW_HEIGHT, flexDirection: 'row', alignItems: 'center', gap: space.m },
  text: { flex: 1 },
});
