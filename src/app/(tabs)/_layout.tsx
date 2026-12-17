import { Tabs } from 'expo-router/js-tabs';
import { TabBar } from '../../shared/ui/TabBar';

export default function TabsLayout() {
  return (
    <Tabs tabBar={(props) => <TabBar {...props} />} screenOptions={{ headerShown: false }}>
      <Tabs.Screen name="index" options={{ title: 'Accueil' }} />
      <Tabs.Screen name="bibliotheque" options={{ title: 'Bibliothèque' }} />
      <Tabs.Screen name="classement" options={{ title: 'Classement' }} />
    </Tabs>
  );
}
