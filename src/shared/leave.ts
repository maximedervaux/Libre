import { router } from 'expo-router';

/** Goes back, or home when the screen was opened by a link. */
export function leave() {
  if (router.canGoBack()) router.back();
  else router.replace('/');
}
