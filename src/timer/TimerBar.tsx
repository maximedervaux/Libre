import { useCallback } from 'react';
import { StyleSheet, View } from 'react-native';
import { getBook } from '../books/books';
import type { Db } from '../shared/db';
import { colors, space } from '../shared/theme';
import { useQuery } from '../shared/useQuery';
import type { Timer } from './timer';
import { TimerControls } from './TimerControls';
import { useTimer } from './TimerProvider';

/** The reading in progress, above the tabs. */
export function TimerBar() {
  const { timer } = useTimer();
  return timer && <Bar timer={timer} />;
}

function Bar({ timer }: { timer: Timer }) {
  const { bookId } = timer;
  const { data: book } = useQuery(useCallback((db: Db) => getBook(db, bookId), [bookId]));
  return (
    <View style={styles.bar}>
      <TimerControls timer={timer} title={book?.title ?? ''} />
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    paddingHorizontal: space.m,
    paddingVertical: space.s,
    backgroundColor: colors.paper,
    borderTopWidth: 1,
    borderTopColor: colors.rule,
  },
});
