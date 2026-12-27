import { router } from 'expo-router';
import type { Book } from '../books/books';
import { Button } from '../shared/ui/Button';
import { progressOf } from './progress';
import { ProgressBar } from './ProgressBar';

/** On the book's page: where the reader is, and one press to change it. Nothing once finished. */
export function BookProgress({ book }: { book: Book }) {
  if (book.status === 'finished') return null;
  const progress = progressOf(book);
  /** `navigate`, unlike `push`, opens the panel once on a double tap. */
  const open = () => router.navigate({ pathname: '/page', params: { id: book.id } });
  if (progress) return <ProgressBar progress={progress} onPress={open} />;
  return book.status === 'reading' ? <Button label="Indiquer ma page" onPress={open} /> : null;
}
