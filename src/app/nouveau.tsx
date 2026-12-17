import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { BookForm } from '../books/BookForm';
import { addBook, getBook } from '../books/books';
import { ensureCover } from '../books/covers';
import { Screen } from '../shared/ui/Screen';

export default function NewBook() {
  const db = useSQLiteContext();
  const { isbn } = useLocalSearchParams();
  return (
    <Screen scroll belowHeader>
      <Stack.Screen options={{ title: 'Nouveau livre' }} />
      <BookForm
        initial={{ title: '', author: '', genre: null, isbn: typeof isbn === 'string' ? isbn : '' }}
        isbnEditable
        onSubmit={async (values) => {
          const { id, existing } = await addBook(db, values, new Date());
          const added = existing ? null : await getBook(db, id);
          if (added) void ensureCover(db, added);
          router.replace({ pathname: '/livre/[id]', params: { id } });
        }}
      />
    </Screen>
  );
}
