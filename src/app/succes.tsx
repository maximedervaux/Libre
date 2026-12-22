import { AchievementList } from '../achievements/AchievementList';
import { computeUnlocked } from '../achievements/compute';
import type { Db } from '../shared/db';
import { Screen } from '../shared/ui/Screen';
import { useQuery } from '../shared/useQuery';

const loadUnlocked = (db: Db) => computeUnlocked(db, new Date());

export default function Achievements() {
  const { data: unlocked } = useQuery(loadUnlocked);
  return (
    <Screen scroll belowHeader>
      {unlocked && <AchievementList unlocked={unlocked} />}
    </Screen>
  );
}
