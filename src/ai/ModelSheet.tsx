import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, space } from '../shared/theme';
import { Button } from '../shared/ui/Button';
import { Card } from '../shared/ui/Card';
import { Body, Label } from '../shared/ui/Text';

type Props = {
  visible: boolean;
  models: string[];
  selected: string | null;
  onPick: (model: string) => void;
  onClose: () => void;
};

/** The models the key gave access to, as the provider named them. */
export function ModelSheet({ visible, models, selected, onPick, onClose }: Props) {
  const reduced = useReducedMotion();
  const { bottom } = useSafeAreaInsets();
  return (
    <Modal
      visible={visible}
      transparent
      animationType={reduced ? 'fade' : 'slide'}
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={onClose}
    >
      <View style={styles.backdrop} accessibilityViewIsModal>
        <Card style={[styles.sheet, { paddingBottom: bottom + space.m }]}>
          <Label accessibilityRole="header">Modèle</Label>
          <ScrollView contentContainerStyle={styles.list}>
            {models.map((model) => {
              const chosen = model === selected;
              return (
                <Pressable
                  key={model}
                  accessibilityRole="button"
                  accessibilityState={{ selected: chosen }}
                  onPress={() => onPick(model)}
                  style={({ pressed }) => [
                    styles.row,
                    chosen && styles.chosen,
                    { opacity: pressed ? 0.6 : 1 },
                  ]}
                >
                  <Body style={chosen && styles.chosenText}>{model}</Body>
                </Pressable>
              );
            })}
          </ScrollView>
          <Button label="Fermer" onPress={onClose} />
        </Card>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(31, 27, 22, 0.4)' },
  sheet: {
    maxHeight: '85%',
    gap: space.m,
    padding: space.l - space.s,
    backgroundColor: colors.paper,
    borderBottomLeftRadius: 0,
    borderBottomRightRadius: 0,
  },
  list: { gap: space.s / 2 },
  row: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: space.m,
    paddingVertical: space.s / 2,
    borderRadius: 22,
  },
  chosen: { backgroundColor: colors.ink },
  chosenText: { color: colors.paper },
});
