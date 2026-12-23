import Constants from 'expo-constants';
import { Platform } from 'react-native';

/** The version of `app.json`, built into the app, and the system it runs on. */
export const APP = { version: Constants.expoConfig?.version ?? null, os: Platform.OS } as const;
