import { useEffect } from 'react';
import { AccessibilityInfo, Platform, StyleSheet, View } from 'react-native';
import { space } from '../shared/theme';
import { Button } from '../shared/ui/Button';
import { Muted } from '../shared/ui/Text';

const MESSAGES = {
  searching: 'Recherche du livre…',
  found: '',
  notFound: 'Livre introuvable. Saisissez-le à la main.',
  unavailable: 'La recherche ne répond pas. Saisissez le livre à la main.',
} as const;

type Props = {
  /** Null when there is nothing to say. */
  status: keyof typeof MESSAGES | null;
  onRetry: () => void;
};

/** Always as high as the tallest message and the button: the form must not jump under the finger. */
export function SearchMessage({ status, onRetry }: Props) {
  const message = status === null ? '' : MESSAGES[status];
  const canRetry = status === 'unavailable';

  // The live region below is for Android only.
  useEffect(() => {
    if (Platform.OS === 'ios' && message !== '') AccessibilityInfo.announceForAccessibility(message);
  }, [message]);

  return (
    <View style={styles.block}>
      <View>
        <View
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          style={styles.messages}
        >
          <Muted style={styles.reserved}>{MESSAGES.notFound}</Muted>
          <Muted style={styles.reserved}>{MESSAGES.unavailable}</Muted>
        </View>
        <Muted
          accessible={message !== ''}
          accessibilityLiveRegion="polite"
          style={[styles.message, StyleSheet.absoluteFill]}
        >
          {message}
        </Muted>
      </View>
      <View
        accessibilityElementsHidden={!canRetry}
        importantForAccessibility={canRetry ? 'auto' : 'no-hide-descendants'}
        style={[styles.retry, !canRetry && styles.hidden]}
      >
        <Button label="Réessayer" disabled={!canRetry} onPress={onRetry} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  block: { gap: space.s },
  message: { textAlign: 'center' },
  // Side by side, each as wide as the screen: the row is as high as the taller one.
  messages: { opacity: 0, flexDirection: 'row' },
  reserved: { width: '100%', textAlign: 'center' },
  retry: { alignSelf: 'center' },
  hidden: { opacity: 0 },
});
