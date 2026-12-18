import { useSQLiteContext } from 'expo-sqlite';
import {
  createContext, type ReactNode, useContext, useEffect, useMemo, useState,
} from 'react';
import type { AchievementId } from '../achievements/catalog';
import { computeUnlocked } from '../achievements/compute';
import type { Db } from '../shared/db';
import { useReloadOnReturn } from '../shared/useReloadOnReturn';
import { chosenFinish, DEFAULT_FINISH, type Finish, type FinishPart, sameWorn, setFinish } from './finish';

type FinishState = {
  finish: Finish;
  unlocked: Set<AchievementId>;
  /** Rejects when the choice cannot be saved: its caller tells the reader. */
  choose: <P extends FinishPart>(part: P, id: Finish[P]) => Promise<void>;
  /** After a change made elsewhere: books, readings, an import. Never rejects. */
  reload: () => void;
};

const FinishContext = createContext<FinishState>({
  finish: DEFAULT_FINISH,
  unlocked: new Set(),
  choose: () => Promise.resolve(),
  reload: () => undefined,
});

type Worn = { finish: Finish; unlocked: Set<AchievementId> };

/** Only the latest read is delivered: an older one would undo a choice just made. */
function createActions(db: Db, deliver: (worn: Worn) => void) {
  let latest = 0;
  async function read(): Promise<void> {
    const request = ++latest;
    try {
      const unlocked = await computeUnlocked(db, new Date());
      const finish = await chosenFinish(db, unlocked);
      if (request === latest) deliver({ finish, unlocked });
    } catch {
      // A finish is decoration: the books keep the one they wear.
    }
  }
  return {
    reload: () => void read(),
    choose: async <P extends FinishPart>(part: P, id: Finish[P]) => {
      await setFinish(db, part, id);
      await read();
    },
  };
}

/** Read once for every 3D book, then again on demand: never once per book. */
export function FinishProvider({ children }: { children: ReactNode }) {
  const db = useSQLiteContext();
  const [worn, setWorn] = useState<Worn>({ finish: DEFAULT_FINISH, unlocked: new Set() });
  // An unchanged read keeps the same state: no new context value, no book redrawn.
  const [actions] = useState(() =>
    createActions(db, (next) => setWorn((previous) => (sameWorn(previous, next) ? previous : next))),
  );
  useEffect(() => actions.reload(), [actions]);
  useReloadOnReturn(actions.reload);

  const value = useMemo(() => ({ ...worn, ...actions }), [worn, actions]);
  return <FinishContext.Provider value={value}>{children}</FinishContext.Provider>;
}

export function useFinish(): FinishState {
  return useContext(FinishContext);
}
