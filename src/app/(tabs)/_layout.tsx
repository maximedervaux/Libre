import { Redirect } from 'expo-router';
import { Tabs } from 'expo-router/js-tabs';
import { useState } from 'react';
import { type ColorValue, StyleSheet, View } from 'react-native';
import type { Db } from '../../shared/db';
import { getSetting } from '../../shared/settings';
import { TabLockProvider } from '../../shared/tabLock';
import { colors, space } from '../../shared/theme';
import { Icon, type IconName } from '../../shared/ui/Icon';
import { TabBar } from '../../shared/ui/TabBar';
import { useQuery } from '../../shared/useQuery';
import { FinishPressed } from '../../timer/FinishPressed';
import { TimerBar } from '../../timer/TimerBar';

const isOnboarded = async (db: Db) => (await getSetting(db, 'onboarded')) !== null;

/** The tab bar always gives a plain colour string. */
const icon = (name: IconName) =>
  function TabIcon({ color }: { color: ColorValue }) {
    return <Icon name={name} color={typeof color === 'string' ? color : undefined} />;
  };

export default function TabsLayout() {
  const [locked, setLocked] = useState(false);
  const { data: onboarded } = useQuery(isOnboarded);
  // Plain paper until the answer comes, then the presentation replaces the tabs: no flash of the
  // home screen, and nothing to go back to. Installs from before it see it once too.
  if (onboarded === undefined) return null;
  if (!onboarded) return <Redirect href="/bienvenue" />;
  return (
    <TabLockProvider value={setLocked}>
      <FinishPressed />
      <Tabs
        // Below the screens, not over them: nothing scrolls out of sight behind the bar.
        tabBar={(props) => (
          <View style={[styles.dock, { paddingBottom: props.insets.bottom + space.s }]}>
            <TimerBar />
            <TabBar {...props} disabled={locked} />
          </View>
        )}
        screenOptions={{ headerShown: false }}
      >
        <Tabs.Screen name="index" options={{ title: 'Accueil', tabBarIcon: icon('home') }} />
        <Tabs.Screen
          name="bibliotheque"
          options={{ title: 'Bibliothèque', tabBarIcon: icon('book-open') }}
        />
        <Tabs.Screen
          name="classement"
          options={{ title: 'Classement', tabBarIcon: icon('bar-chart-2') }}
        />
        <Tabs.Screen name="profil" options={{ title: 'Profil', tabBarIcon: icon('user') }} />
      </Tabs>
    </TabLockProvider>
  );
}

const styles = StyleSheet.create({
  dock: {
    gap: space.s,
    paddingTop: space.s,
    paddingHorizontal: space.m,
    backgroundColor: colors.paper,
  },
});
