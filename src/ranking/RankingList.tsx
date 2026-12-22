import { type ReactElement, useCallback, useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, type FlatList, StyleSheet, useWindowDimensions } from 'react-native';
import { Gesture } from 'react-native-gesture-handler';
import ReorderableList, { reorderItems } from 'react-native-reorderable-list';
import { scheduleOnRN } from 'react-native-worklets';
import { rowHeight } from '../books/rowHeight';
import type { Book } from '../books/books';
import { space } from '../shared/theme';
import { useTypeface } from '../shared/useTypeface';
import { HANDLE_WIDTH, RankingRow } from './RankingRow';

type Props = {
  /** Another array replaces the order on screen: reading again after a failure brings it back. */
  books: Book[];
  highlightedId?: string;
  onReorder: (ids: string[]) => void;
  /** True from the start of a drag until its new order, if any, was given to `onReorder`. */
  onMoving?: (moving: boolean) => void;
  onRemove?: (id: string) => void;
  header?: ReactElement;
  footer?: ReactElement;
  empty?: ReactElement;
};

const OPAQUE = { opacity: 1 };

export function RankingList({
  books, highlightedId, onReorder, onMoving, onRemove, header, footer, empty,
}: Props) {
  // The order on screen changes at once, without waiting for the database.
  const [shown, setShown] = useState({ source: books, items: books });
  if (shown.source !== books) setShown({ source: books, items: books });
  const { items } = shown;

  // For stable callbacks, and for two moves faster than a render.
  const latest = useRef({ items, onReorder });
  useEffect(() => {
    latest.current = { items, onReorder };
  }, [items, onReorder]);

  const move = useCallback((from: number, to: number) => {
    const { items: before, onReorder: notify } = latest.current;
    const moved = reorderItems(before, from, to);
    latest.current.items = moved;
    setShown((current) => ({ ...current, items: moved }));
    notify(moved.map((book) => book.id));
  }, []);

  const moveBy = useCallback(
    (id: string, offset: -1 | 1) => {
      const current = latest.current.items;
      const from = current.findIndex((book) => book.id === id);
      const to = from + offset;
      const book = current[from];
      if (!book || to < 0 || to >= current.length) return;
      move(from, to);
      AccessibilityInfo.announceForAccessibility(`${book.title}, place ${to + 1}`);
    },
    [move],
  );

  const height = rowHeight(useTypeface(), useWindowDimensions().fontScale, onRemove !== undefined);
  const count = items.length;
  const renderBook = useCallback(
    ({ item, index }: { item: Book; index: number }) => (
      <RankingRow
        id={item.id}
        title={item.title}
        author={item.author}
        cover={item.cover}
        position={index + 1}
        isLast={index === count - 1}
        highlighted={item.id === highlightedId}
        height={height}
        onMove={moveBy}
        onRemove={onRemove}
      />
    ),
    [count, highlightedId, height, moveBy, onRemove],
  );
  // Offsets leave the header out: only a list without one can show its highlighted book.
  const rowLayout = useCallback(
    (_: unknown, index: number) => ({ length: height, offset: height * index, index }),
    [height],
  );

  // On the handles only: over the whole list, it would block the swipe back of iOS.
  const [pan] = useState(() =>
    Gesture.Pan().hitSlop({ right: 0, width: HANDLE_WIDTH + space.m }),
  );

  // Not `initialScrollIndex`: when the list is too short to scroll, it leaves the first rows blank.
  const list = useRef<FlatList<Book>>(null);
  function showHighlighted() {
    const index = items.findIndex((book) => book.id === highlightedId);
    if (index < 1) return;
    // On Android, the native list still has its previous height when this event arrives.
    requestAnimationFrame(() => {
      list.current?.scrollToIndex({ index, viewPosition: 0.5, animated: false });
    });
  }

  return (
    <ReorderableList
      ref={list}
      onLayout={showHighlighted}
      data={items}
      keyExtractor={(book) => book.id}
      renderItem={renderBook}
      getItemLayout={rowLayout}
      onDragStart={() => {
        'worklet';
        if (onMoving) scheduleOnRN(onMoving, true);
      }}
      onDragEnd={({ from, to }) => {
        'worklet';
        // Otherwise `onReorder` follows, once the row has settled.
        if (onMoving && from === to) scheduleOnRN(onMoving, false);
      }}
      onReorder={({ from, to }) => {
        move(from, to);
        onMoving?.(false);
      }}
      cellAnimations={OPAQUE}
      // @ts-expect-error The library uses the builder class, but its type now names the one of the hooks.
      panGesture={pan}
      style={styles.list}
      contentContainerStyle={styles.content}
      ListHeaderComponent={header}
      ListFooterComponent={footer}
      ListEmptyComponent={empty}
    />
  );
}

const styles = StyleSheet.create({
  // Up to the edges of the screen: the dragged row is slightly larger, and must not be cut.
  list: { marginHorizontal: -space.m },
  content: { paddingHorizontal: space.m, flexGrow: 1 },
});
