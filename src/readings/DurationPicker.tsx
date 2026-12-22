import { StyleSheet, View } from 'react-native';
import { formatMinutes, parseMinutes } from '../shared/dates';
import { colors, space } from '../shared/theme';
import { Field } from '../shared/ui/Field';
import { Pill } from '../shared/ui/Pill';
import { Muted } from '../shared/ui/Text';
import { type DurationChoice, PRESET_MINUTES } from './timeChoice';

type Props = {
  choice: DurationChoice;
  typed: string;
  onChoice: (choice: DurationChoice) => void;
  onTyped: (typed: string) => void;
  onSubmit: () => void;
};

export function DurationPicker({ choice, typed, onChoice, onTyped, onSubmit }: Props) {
  return (
    <>
      <View style={styles.pills}>
        {PRESET_MINUTES.map((minutes) => (
          <Pill
            key={minutes}
            label={formatMinutes(minutes)}
            selected={choice === minutes}
            onPress={() => onChoice(minutes)}
          />
        ))}
        <Pill label="Autre durée" selected={choice === 'other'} onPress={() => onChoice('other')} />
      </View>
      {choice === 'other' && (
        <>
          <Field
            label="Minutes"
            value={typed}
            onChangeText={onTyped}
            onSubmitEditing={onSubmit}
            keyboardType="number-pad"
            // Adds a key above the iOS number pad, which has no return key.
            returnKeyType="done"
            inputAccessoryViewButtonLabel="Enregistrer"
            maxLength={4}
            autoFocus
          />
          {typed !== '' && parseMinutes(typed) === null && (
            <Muted accessibilityLiveRegion="polite" style={{ color: colors.danger }}>
              Entre 1 et 1440 minutes.
            </Muted>
          )}
        </>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  pills: { flexDirection: 'row', flexWrap: 'wrap', gap: space.s },
});
