import { CameraView } from 'expo-camera';
import { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { colors, space } from '../shared/theme';
import { CameraAccessButton } from '../shared/ui/CameraAccessButton';
import { IconButton } from '../shared/ui/IconButton';
import { Body, Muted } from '../shared/ui/Text';
import { useCameraAccess } from '../shared/useCameraAccess';
import { useOnce } from '../shared/useOnce';
import { frameRect, type Rect, type Size } from './coverPhoto';
import { discardDraft, makeDraft } from './photoDraft';

const MARGIN = 24;
const DIM = 'rgba(31, 27, 22, 0.6)';

/** Dims everything around the frame. */
function Mask({ view, frame }: { view: Size; frame: Rect }) {
  const bottom = frame.y + frame.height;
  const sides = [
    { left: 0, top: 0, width: view.width, height: frame.y },
    { left: 0, top: bottom, width: view.width, height: view.height - bottom },
    { left: 0, top: frame.y, width: frame.x, height: frame.height },
    { left: frame.x + frame.width, top: frame.y, width: view.width - frame.x - frame.width, height: frame.height },
  ];
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {sides.map((side, index) => (
        <View key={index} style={[styles.dim, side]} />
      ))}
      <View style={[styles.frame, { left: frame.x, top: frame.y, width: frame.width, height: frame.height }]} />
    </View>
  );
}

/** The camera with a book-shaped frame. Hands over the cropped photo as a draft. */
export function CoverCamera({ onDraft }: { onDraft: (draft: string) => void }) {
  const { undecided, refused, canAskAgain, request } = useCameraAccess();
  const camera = useRef<CameraView>(null);
  const [view, setView] = useState<Size | null>(null);
  const [ready, setReady] = useState(false);
  const [mountFailed, setMountFailed] = useState(false);
  const [shotFailed, setShotFailed] = useState(false);
  const { busy, once } = useOnce(true);
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  async function shoot() {
    setShotFailed(false);
    const picture = await camera.current?.takePictureAsync();
    if (!picture || view === null) return;
    const draft = await makeDraft(picture.uri, view, frameRect(view, MARGIN), new Date());
    if (mounted.current) onDraft(draft);
    else discardDraft(draft); // left while it was being cropped
  }

  if (refused || mountFailed) {
    return (
      <>
        <Body>La caméra n’est pas disponible.</Body>
        {refused && <CameraAccessButton canAskAgain={canAskAgain} request={request} />}
      </>
    );
  }
  return (
    <>
      <Body style={styles.hint}>Cadrez la couverture</Body>
      <View
        style={styles.camera}
        onLayout={({ nativeEvent: { layout } }) => setView({ width: layout.width, height: layout.height })}
      >
        {!undecided && (
          <CameraView
            ref={camera}
            style={StyleSheet.absoluteFill}
            onCameraReady={() => setReady(true)}
            onMountError={() => setMountFailed(true)}
          />
        )}
        {view !== null && <Mask view={view} frame={frameRect(view, MARGIN)} />}
      </View>
      {shotFailed && <Muted accessibilityRole="alert">La photo n’a pas pu être prise.</Muted>}
      <View style={styles.shutter}>
        <IconButton
          icon="camera"
          label="Prendre la photo"
          disabled={!ready || busy}
          onPress={() => void once(shoot, () => setShotFailed(true))}
        />
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  hint: { textAlign: 'center' },
  camera: { flex: 1, borderRadius: 20, overflow: 'hidden', backgroundColor: colors.ink },
  dim: { position: 'absolute', backgroundColor: DIM },
  frame: { position: 'absolute', borderWidth: 2, borderColor: colors.paper, borderRadius: 4 },
  shutter: { alignItems: 'center', paddingBottom: space.s },
});
