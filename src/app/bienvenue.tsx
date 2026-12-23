import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useRef } from 'react';
import { Alert } from 'react-native';
import { type Next, Onboarding } from '../onboarding/Onboarding';
import { APP } from '../shared/appVersion';
import { completeOnboarding } from '../whatsNew/news';

/**
 * The presentation. On the first launch the tabs replace themselves with it, so it is alone in
 * the stack: Android's back button leaves the app. Every way out lands on the home tab.
 */
export default function Welcome() {
  const db = useSQLiteContext();
  const leaving = useRef(false);

  const finish = async (next: Next) => {
    if (leaving.current) return;
    leaving.current = true;
    try {
      await completeOnboarding(db, APP);
    } catch {
      // The buttons work again. After a success they stay locked while the screen goes away.
      leaving.current = false;
      Alert.alert('La présentation n’a pas pu se fermer.', 'Réessayez dans un instant.');
      return;
    }
    router.dismissTo('/');
    if (next === 'scan') router.push('/scan');
    if (next === 'import') router.push('/importer');
  };

  return <Onboarding onFinish={(next) => void finish(next)} />;
}
