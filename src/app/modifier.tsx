import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback } from 'react';
import { BookForm } from '../books/BookForm';
import { CoverActions } from '../books/CoverActions';
import { getBook, isbnOf, updateBook } from '../books/books';
import type { Db } from '../shared/db';
import { Empty } from '../shared/ui/Empty';
import { Screen } from '../shared/ui/Screen';
import { useQuery } from '../shared/useQuery';
import { useTimer } from '../timer/TimerProvider';

export default function EditBook() {
  const db = useSQLiteContext();
  const { timer, reload: reloadTimer } = useTimer();
  const params = useLocalSearchParams();
  const id = typeof params.id === 'string' ? params.id : '';
  const { data: book, reload } = useQuery(useCallback((from: Db) => getBook(from, id), [id]));
  return (
    <Screen scroll belowHeader>
      <Stack.Screen options={{ title: 'Modifier' }} />
      {book === null && <Empty>Ce livre n’existe plus.</Empty>}
      {book && <CoverActions book={book} onChanged={reload} />}
      {book && (
        <BookForm
          initial={{
            title: book.title,
            author: book.author,
            genre: book.genre,
            pages: String(book.pages ?? ''),
            isbn: isbnOf(id) ?? '',
          }}
          isbnEditable={false}
          onSubmit={async (values) => {
            await updateBook(db, id, values);
            if (timer?.bookId === id) void reloadTimer(); // the notification shows the title
            router.back();
          }}
        />
      )}
    </Screen>
  );
}
