import { useState } from 'react';
import { StyleSheet } from 'react-native';
import { PageField } from '../notes/PageField';
import { Button } from '../shared/ui/Button';
import { Field } from '../shared/ui/Field';
import { Body, Muted } from '../shared/ui/Text';

/** As typed. */
export type Details = { page: string; words: string };

type Props = {
  value: Details;
  onChange: (value: Details) => void;
  onSubmit: () => void;
  /** Why the page cannot be saved. */
  problem: string | null;
  /** Before this session. */
  currentPage: number | null;
};

/** What a reader may add to a session: the page reached, and a note, unfolded on demand. */
export function SessionDetails({ value, onChange, onSubmit, problem, currentPage }: Props) {
  const [noting, setNoting] = useState(false);
  return (
    <>
      <Body>Où vous êtes-vous arrêté ?</Body>
      <Muted>Facultatif</Muted>
      {currentPage !== null && <Muted>Vous étiez page {currentPage}.</Muted>}
      <PageField
        value={value.page}
        onChange={(page) => onChange({ ...value, page })}
        onSubmit={onSubmit}
        problem={problem}
      />
      {noting ? (
        <Field
          label="Quelques mots"
          autoFocus
          value={value.words}
          onChangeText={(words) => onChange({ ...value, words })}
          multiline
          scrollEnabled={false} // grows instead: the screen scrolls
          style={styles.words}
        />
      ) : (
        <Button label="Ajouter une note" icon="plus" onPress={() => setNoting(true)} />
      )}
    </>
  );
}

const styles = StyleSheet.create({
  words: { minHeight: 120, textAlignVertical: 'top' },
});
