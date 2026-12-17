import { useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import grain from '../../assets/grain.png';

type Props = { coverUri: string | null; size: number };

/** Se place derrière son voisin, centré par un parent qui centre ses enfants. */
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
  // Le papier (#F7F2E7) en rgba : le dégradé doit finir dans la couleur exacte du fond.
  fade: {
    experimental_backgroundImage:
      'radial-gradient(closest-side, rgba(247,242,231,0) 0%, rgba(247,242,231,0.35) 55%, rgba(247,242,231,1) 100%)',
  },
});
