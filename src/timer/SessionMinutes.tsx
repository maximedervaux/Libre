import { colors } from '../shared/theme';
import { Field } from '../shared/ui/Field';
import { Body, Muted } from '../shared/ui/Text';

const LONG_SESSION_MINUTES = 3 * 60;

type Props = {
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
  /** False when `value` is not a duration. */
  valid: boolean;
  /** By the timer, whatever was typed since. */
  measured: number;
};

/** The duration of a session, to correct when the timer was forgotten. */
export function SessionMinutes({ value, onChange, onSubmit, valid, measured }: Props) {
  return (
    <>
      <Field
        label="Minutes lues"
        value={value}
        onChangeText={onChange}
        onSubmitEditing={onSubmit}
        keyboardType="number-pad"
        // Adds a key above the iOS number pad, which has no return key.
        returnKeyType="done"
        inputAccessoryViewButtonLabel="Enregistrer"
        maxLength={4}
        selectTextOnFocus
        selectionColor={colors.levels[2]} // the digits stay readable once selected
        style={{ fontSize: 64 }}
      />
      {value !== '' && !valid && (
        <Muted accessibilityLiveRegion="polite" style={{ color: colors.danger }}>
          Entre 1 et 1440 minutes.
        </Muted>
      )}
      {measured > LONG_SESSION_MINUTES && (
        <Body>Séance longue. Avez-vous oublié le minuteur ?</Body>
      )}
    </>
  );
}
