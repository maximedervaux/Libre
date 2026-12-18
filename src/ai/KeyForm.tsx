import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { space } from '../shared/theme';
import { Button } from '../shared/ui/Button';
import { Field } from '../shared/ui/Field';
import { Pill } from '../shared/ui/Pill';
import { Body } from '../shared/ui/Text';
import { useOnce } from '../shared/useOnce';
import { cleanKey, saveKey } from './keyStore';
import { defaultModel, listModels } from './models';
import { aiMessage, PROVIDERS, type ProviderId } from './providers';

/** Called once the key has been checked and saved, with the models it gave. */
type Props = { onSaved: (models: string[]) => void };

/** Provider, key, « Vérifier ». Nothing is saved unless the provider accepted the key. */
export function KeyForm({ onSaved }: Props) {
  const db = useSQLiteContext();
  const { busy, once } = useOnce(true);
  const [provider, setProvider] = useState<ProviderId>('anthropic');
  const [text, setText] = useState('');
  const [message, setMessage] = useState<string | null>(null);

  async function verify() {
    setMessage(null);
    const key = cleanKey(text);
    if (key === null) {
      setMessage('Cette clé semble incomplète.');
      return;
    }
    const models = await listModels(provider, key);
    if (!models.ok) {
      setMessage(aiMessage(models.error));
      return;
    }
    const model = defaultModel(provider, models.value);
    if (model === null) {
      setMessage(aiMessage('unreadable'));
      return;
    }
    await saveKey(db, provider, key, model);
    setText('');
    onSaved(models.value);
  }

  return (
    <View style={styles.form}>
      <View style={styles.row}>
        {PROVIDERS.map(({ id, name }) => (
          <Pill
            key={id}
            label={name}
            selected={provider === id}
            disabled={busy}
            onPress={() => {
              setProvider(id);
              setMessage(null);
            }}
          />
        ))}
      </View>
      <Field
        label="Clé API"
        value={text}
        onChangeText={(value) => {
          setText(value);
          setMessage(null);
        }}
        placeholder="Collez votre clé"
        secureTextEntry
        autoCorrect={false}
        autoCapitalize="none"
        autoComplete="off"
        textContentType="none"
        importantForAutofill="no"
        spellCheck={false}
        editable={!busy}
      />
      {message && <Body accessibilityLiveRegion="polite">{message}</Body>}
      <Button
        label={busy ? 'Vérification…' : 'Vérifier'}
        tone="filled"
        disabled={busy || text.trim() === ''}
        onPress={() =>
          void once(verify, () => setMessage('La clé n’a pas pu être enregistrée.'))
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  form: { gap: space.m },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: space.s },
});
