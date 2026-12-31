import { Alert, Dimensions, Linking, PixelRatio, Platform } from 'react-native';
import { APP } from '../shared/appVersion';
import { readLastError } from './lastError';
import { type AppState, errorText, REPORT_ADDRESS, reportUrl } from './report';

function appState(): AppState {
  const android = Platform.OS === 'android' ? Platform.constants : null;
  return {
    version: APP.version,
    system: android
      ? `Android ${android.Release} (API ${android.Version})`
      : `${Platform.OS} ${Platform.Version}`,
    model: android ? `${android.Manufacturer} ${android.Model}` : null,
    screen: Dimensions.get('window'),
    fontScale: PixelRatio.getFontScale(),
  };
}

/** Opens the mail app; Libre sends nothing. Without `error`, the last one recorded is joined. */
export async function sendReport(error?: Error): Promise<void> {
  const text = error === undefined ? readLastError() : errorText(error);
  try {
    // No canOpenURL before: on Android it says no unless the manifest declares mail apps.
    await Linking.openURL(reportUrl(appState(), text));
  } catch {
    Alert.alert('Aucune app d’e-mail ne s’est ouverte.', `Écrivez-nous à ${REPORT_ADDRESS}.`);
  }
}
