import { PermissionStatus, useCameraPermissions } from 'expo-camera';
import { useEffect } from 'react';
import { AppState } from 'react-native';

/**
 * Asks for the camera once, and reads the answer again when the reader comes back from the
 * settings. `undecided` while nothing is known; `refused` once the camera may not be used.
 */
export function useCameraAccess() {
  const [permission, requestPermission, readPermission] = useCameraPermissions();
  const undecided = permission === null || permission.status === PermissionStatus.UNDETERMINED;
  useEffect(() => {
    if (permission?.status === PermissionStatus.UNDETERMINED) void requestPermission();
  }, [permission?.status, requestPermission]);

  const refused = !undecided && !permission.granted;
  useEffect(() => {
    if (!refused) return;
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') void readPermission();
    });
    return () => subscription.remove();
  }, [refused, readPermission]);

  return {
    undecided,
    refused,
    canAskAgain: permission?.canAskAgain ?? true,
    request: () => void requestPermission(),
  };
}
