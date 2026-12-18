import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { space } from '../shared/theme';
import { Card } from '../shared/ui/Card';
import { Body, Title } from '../shared/ui/Text';
import type { Page } from './pages';

type Props = { page: Page; width: number; children?: ReactNode };

/** One page of the presentation. It scrolls on its own when large fonts make it taller. */
export function OnboardingPage({ page, width, children }: Props) {
  return (
    <View style={{ width }}>
      <ScrollView contentContainerStyle={styles.content}>
        <Card tone={page.tone} style={styles.card}>
          <Title accessibilityRole="header">{page.title}</Title>
          {page.lines.map((line) => (
            <Body key={line}>{line}</Body>
          ))}
          {/* Smaller, still ink: a muted grey is too pale on a colour. */}
          {page.aside && <Body style={styles.aside}>{page.aside}</Body>}
        </Card>
        {children}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  content: { flexGrow: 1, justifyContent: 'center', padding: space.m, gap: space.m },
  card: { gap: space.m, padding: space.l - space.s },
  aside: { fontSize: 15, lineHeight: 22 },
});
