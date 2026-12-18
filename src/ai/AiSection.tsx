import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';
import type { Db } from '../shared/db';
import { space } from '../shared/theme';
import { Button } from '../shared/ui/Button';
import { Section } from '../shared/ui/Section';
import { Body, Muted } from '../shared/ui/Text';
import { useOnce } from '../shared/useOnce';
import { useQuery } from '../shared/useQuery';
import { KeyForm } from './KeyForm';
import { deleteKey, readKey, saveModel } from './keyStore';
import { ModelSheet } from './ModelSheet';
import { listModels } from './models';
import { aiMessage, maskKey, providerName } from './providers';
import { canRecommend } from './recommend';

// Spec, section 12, word for word.
const PRIVACY =
  'Votre clé reste sur ce téléphone. Les demandes sont facturées sur votre compte chez ce fournisseur. Quand vous demandez une recommandation, Libre lui envoie la liste de vos livres : titre, auteur, genre, statut, classement et temps de lecture. Jamais vos notes.';

// A vault that cannot be read must not take the whole Profile down: no key, then.
const loadKey = (db: Db) => readKey(db).catch(() => null);
const loadCan = (db: Db) => canRecommend(db);

function confirmDelete(): Promise<boolean> {
  return new Promise((resolve) => {
    Alert.alert('Supprimer la clé ?', 'Le fournisseur et le modèle choisis seront oubliés aussi.', [
      { text: 'Annuler', style: 'cancel', onPress: () => resolve(false) },
      { text: 'Supprimer', style: 'destructive', onPress: () => resolve(true) },
    ]);
  });
}

/** « Assistant IA » : the person's own key, checked, then its model. */
export function AiSection() {
  const db = useSQLiteContext();
  const { data: stored, reload } = useQuery(loadKey);
  // Spec, section 12: the link only with at least three books.
  const { data: can } = useQuery(loadCan);
  const { busy, once } = useOnce(true);
  // Apart, so that the model button says « Un instant… » only while the models are asked for.
  const { busy: asking, once: onceAsking } = useOnce(true);
  // The models of the last check, kept while the app is open.
  const [models, setModels] = useState<string[] | null>(null);
  const [picking, setPicking] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function openModels() {
    if (!stored) return;
    setMessage(null);
    if (models) {
      setPicking(true);
      return;
    }
    const answer = await listModels(stored.provider, stored.key);
    if (!answer.ok) {
      setMessage(aiMessage(answer.error));
      return;
    }
    setModels(answer.value);
    setPicking(true);
  }

  async function pick(model: string) {
    setPicking(false);
    await saveModel(db, model);
    reload();
  }

  async function remove() {
    if (!(await confirmDelete())) return;
    await deleteKey(db);
    setModels(null);
    setMessage(null);
    reload();
  }

  return (
    <Section title="Assistant IA (facultatif)">
      {stored === undefined ? null : stored === null ? (
        <KeyForm
          onSaved={(ids) => {
            setModels(ids);
            reload();
          }}
        />
      ) : (
        <View style={styles.key}>
          <Body>{`${providerName(stored.provider)}, ${maskKey(stored.key)}`}</Body>
          <Button
            label={asking ? 'Un instant…' : `Modèle : ${stored.model ?? 'à choisir'}`}
            disabled={busy || asking}
            onPress={() => void onceAsking(openModels, () => setMessage(aiMessage('unreadable')))}
          />
          {message && <Body accessibilityLiveRegion="polite">{message}</Body>}
          {stored.model !== null && can?.books && (
            <Button label="Que lire ensuite ?" onPress={() => router.push('/recommandations')} />
          )}
          <Button
            label="Supprimer la clé"
            danger
            disabled={busy || asking}
            onPress={() =>
              void once(remove, () => Alert.alert('La clé n’a pas pu être supprimée.'))
            }
          />
          <ModelSheet
            visible={picking}
            models={models ?? []}
            selected={stored.model}
            onPick={(model) =>
              void once(
                () => pick(model),
                () => Alert.alert('Ce modèle n’a pas pu être enregistré.'),
              )
            }
            onClose={() => setPicking(false)}
          />
        </View>
      )}
      <Muted>{PRIVACY}</Muted>
    </Section>
  );
}

const styles = StyleSheet.create({
  key: { gap: space.m },
});
