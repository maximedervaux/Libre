import { Empty } from '../../shared/ui/Empty';
import { Screen } from '../../shared/ui/Screen';
import { Hero } from '../../shared/ui/Text';

export default function Home() {
  return (
    <Screen>
      <Hero>Libre</Hero>
      <Empty>Il n’y a rien ici. C’est voulu.</Empty>
    </Screen>
  );
}
