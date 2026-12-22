import { useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import grain from '../../assets/grain.png';

type Props = { coverUri: string | null; size: number };

/** Sits behind its sibling, centred by a parent that centres its children. */
export function Halo({ coverUri, size }: Props) {
  const [loadedUri, setLoadedUri] = useState<string | null>(null);
  if (!coverUri) return null;
  const layer = { position: 'absolute', width: size, height: size } as const;
  return (
    <View pointerEvents="none" style={layer}>
      <Image
        source={{ uri: coverUri }}
        blurRadius={45}
        onLoad={() => setLoadedUri(coverUri)}
        style={[layer, { opacity: loadedUri === coverUri ? 1 : 0 }]}
      />
      {loadedUri === coverUri && (
        <>
          <Image source={grain} resizeMode="repeat" style={layer} />
          <View style={[layer, styles.fade]} />
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  // The paper (#F7F2E7) in rgba: the gradient must end in the exact background colour.
  fade: {
    experimental_backgroundImage:
      'radial-gradient(closest-side, rgba(247,242,231,0) 0%, rgba(247,242,231,0.35) 55%, rgba(247,242,231,1) 100%)',
  },
});
