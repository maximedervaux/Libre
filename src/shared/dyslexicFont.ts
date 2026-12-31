import { loadAsync } from 'expo-font';
import bold from '../../assets/fonts/AtkinsonHyperlegibleNext-Bold.ttf';
import regular from '../../assets/fonts/AtkinsonHyperlegibleNext-Regular.ttf';
import { DYSLEXIC_FONT } from './typeface';

/** The app waits for its font at launch, but never longer: it would stay blank. */
const PATIENCE = 3000;

/** From the files of the app, without the network. Loaded once, then answers at once. */
export async function loadDyslexicFont(): Promise<void> {
  let timeout: ReturnType<typeof setTimeout> | undefined;
  const late = new Promise<never>((_, reject) => {
    timeout = setTimeout(() => reject(new Error('La police tarde à se charger.')), PATIENCE);
  });
  const loaded = loadAsync([
    {
      fontFamily: DYSLEXIC_FONT,
      fontDefinitions: [{ path: regular, weight: 400 }, { path: bold, weight: 700 }],
    },
  ]);
  try {
    await Promise.race([loaded, late]);
  } finally {
    clearTimeout(timeout);
  }
}
