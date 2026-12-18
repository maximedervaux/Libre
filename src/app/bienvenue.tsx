import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useRef } from 'react';
import { Onboarding } from '../onboarding/Onboarding';
import { setSetting } from '../shared/settings';

/**
 * The presentation. On the first launch the tabs replace themselves with it, so it is alone in
 * the stack: Android's back button leaves the app. Both ways out land on the home tab.
 */
export default function Welcome() {
  const db = useSQLiteContext();
  const leaving = useRef(false);

  const finish = async (next: 'scan' | 'home') => {
    if (leaving.current) return;
    leaving.current = true;
    await setSetting(db, 'onboarded', '1');
    router.dismissTo('/');
    if (next === 'scan') router.push('/scan');
  };

  return <Onboarding onFinish={(next) => void finish(next)} />;
}
