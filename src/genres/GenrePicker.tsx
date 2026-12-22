import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { space } from '../shared/theme';
import { Field } from '../shared/ui/Field';
import { Pill } from '../shared/ui/Pill';
import { Label } from '../shared/ui/Text';
import { useQuery } from '../shared/useQuery';
import { listGenres, resolveGenre } from './genres';
import { DEFAULT_GENRES } from './guessGenre';

type Props = { value: string | null; onChange: (genre: string | null) => void };

export function GenrePicker({ value, onChange }: Props) {
  const { data } = useQuery(listGenres);
  /** Text of the "Autre…" field, null while it is closed. */
  const [typed, setTyped] = useState<string | null>(null);

  const genres: string[] = data ?? [...DEFAULT_GENRES];
  const isNew = value !== null && !genres.includes(value);
  const shown = isNew && typed === null ? [...genres, value] : genres;

  function toggle(genre: string) {
    setTyped(null);
    onChange(genre === value ? null : genre);
  }

  // Resolved on each keystroke, so that saving the form never loses a typed genre.
  function type(text: string) {
    setTyped(text);
    onChange(resolveGenre(text, genres));
  }

  return (
    <View style={styles.picker}>
      <Label>Genre</Label>
      <View style={styles.pills}>
        {shown.map((genre) => (
          <Pill
            key={genre}
            label={genre}
            selected={genre === value}
            onPress={() => toggle(genre)}
          />
        ))}
        <Pill
          label="Autre…"
          selected={typed !== null}
          onPress={() => setTyped(typed === null ? '' : null)}
        />
      </View>
      {typed !== null && (
        <Field
          label="Nom du genre"
          autoFocus
          value={typed}
          onChangeText={type}
          onSubmitEditing={() => setTyped(null)}
          returnKeyType="done"
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  picker: { gap: space.s },
  pills: { flexDirection: 'row', flexWrap: 'wrap', gap: space.s },
});
