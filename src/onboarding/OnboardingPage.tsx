import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { accents } from '../shared/theme';
import { Body, Hero } from '../shared/ui/Text';
import { useTypeface } from '../shared/useTypeface';
import type { Stage } from './layout';
import type { Page } from './pages';
import { BUTTONS_GAP, BUTTONS_TOP, fitText, LARGE_TEXT, NORMAL, TEXT_MARGIN, WIDEST } from './textFit';

type Props = {
  page: Page;
  width: number;
  /** Of the whole screen. */
  height: number;
  fontScale: number;
  /** Another page is current: a screen reader must not read on into this one. */
  hidden: boolean;
  /** Kept clear: the system bars, « Passer » above, the dots below. */
  top: number;
  bottom: number;
  onStage: (stage: Stage) => void;
  demo: ReactNode;
  /** The buttons. Always in view, unless the text is so large that they scroll with it. */
  actions?: ReactNode;
  /** What they say, to know their height. */
  labels: readonly string[];
};

/** The least the demo gets, whatever the font size: a share of the screen. */
const MIN_STAGE = 0.15;

/** One full page of colour: its demo takes the room the text leaves. */
export function OnboardingPage(props: Props) {
  const { page, width, height, fontScale, hidden, top, bottom, onStage, demo, actions, labels } = props;
  const typeface = useTypeface();
  const minStage = height * MIN_STAGE;
  const room = { width, height: height - top - bottom, minStage, fontScale, typeface, buttons: labels };
  const { title, sizes } = fitText(page, room);
  const largeText = fontScale > LARGE_TEXT;
  const buttons = actions && <View style={styles.actions}>{actions}</View>;
  return (
    <View
      // Otherwise hiding a page would rebuild its native views, in the middle of a swipe.
      collapsable={false}
      accessibilityElementsHidden={hidden}
      importantForAccessibility={hidden ? 'no-hide-descendants' : 'auto'}
      style={{ width, backgroundColor: accents[page.tone], paddingTop: top, paddingBottom: bottom }}
    >
      <View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        pointerEvents="none"
        style={[styles.stage, { minHeight: minStage }]}
        onLayout={({ nativeEvent: { layout } }) => onStage({ y: layout.y, height: layout.height })}
      >
        {demo}
      </View>
      <ScrollView style={styles.scroll} contentContainerStyle={[styles.text, { gap: sizes.gap }]} alwaysBounceVertical={false}>
        <Hero
          accessibilityRole="header"
          numberOfLines={page.titleLines}
          adjustsFontSizeToFit
          // The largest that fits, whatever the system font size; the width may shrink it further.
          style={{ fontSize: largeText ? title : title / fontScale }}
        >
          {page.title}
        </Hero>
        <Body style={sizes.line}>{page.line}</Body>
        {/* Smaller, still ink: a muted grey is too pale on a colour. */}
        {page.aside && <Body style={sizes.aside}>{page.aside}</Body>}
        {largeText && buttons}
      </ScrollView>
      {!largeText && buttons}
    </View>
  );
}

const styles = StyleSheet.create({
  stage: { flexGrow: 1, flexShrink: 0 },
  scroll: { flexGrow: 0, flexShrink: 1 },
  text: {
    width: '100%',
    maxWidth: WIDEST,
    alignSelf: 'center',
    paddingHorizontal: TEXT_MARGIN,
    paddingTop: NORMAL.gap,
  },
  actions: {
    width: '100%',
    maxWidth: WIDEST,
    alignSelf: 'center',
    paddingHorizontal: TEXT_MARGIN,
    paddingTop: BUTTONS_TOP,
    gap: BUTTONS_GAP,
  },
});
