import { router } from 'expo-router';
import { Button } from '../shared/ui/Button';

/** `navigate`, unlike `push`, opens the panel once on a double tap. */
export function AddTimeButton({ bookId }: { bookId: string }) {
  return (
    <Button
      label="Ajouter un temps"
      icon="plus"
      onPress={() => router.navigate({ pathname: '/temps', params: { id: bookId } })}
    />
  );
}
