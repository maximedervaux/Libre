import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useEffect } from 'react';
import { getBook } from '../../books/books';
import { ensureCover } from '../../books/covers';
import type { Db } from '../../shared/db';
import { Button } from '../../shared/ui/Button';
import { Cover } from '../../shared/ui/Cover';
import { Empty } from '../../shared/ui/Empty';
import { Screen } from '../../shared/ui/Screen';
import { Body, Label, Title } from '../../shared/ui/Text';
import { useQuery } from '../../shared/useQuery';

export default function BookPage() {
  const db = useSQLiteContext();
  const params = useLocalSearchParams();
  const id = typeof params.id === 'string' ? params.id : '';
  const { data: book, reload } = useQuery(useCallback((from: Db) => getBook(from, id), [id]));

  useEffect(() => {
    if (!book) return;
    void ensureCover(db, book).then((saved) => {
      if (saved) reload();
    });
  }, [db, book, reload]);

  return (
    <Screen scroll belowHeader>
      <Stack.Screen options={{ title: '' }} />
      {book === null && <Empty>Ce livre n’existe plus.</Empty>}
      {book && (
        <>
          <Cover name={book.cover} title={book.title} width={160} />
          <Title>{book.title}</Title>
          {book.author !== '' && <Body>{book.author}</Body>}
          {book.genre !== null && <Label>{book.genre}</Label>}
          <Button
            label="Modifier"
            onPress={() => router.push({ pathname: '/modifier', params: { id } })}
          />
        </>
      )}
    </Screen>
  );
}
