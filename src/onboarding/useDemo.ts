import { useState } from 'react';
import {
  Easing, ReduceMotion, type SharedValue, useAnimatedReaction, useSharedValue, withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { keptInstants, pageAt } from './clock';
import { DURATIONS } from './timing';

/** The one clock of the presentation: it runs for the current page only, and stops with its demo. */
export type Demo = {
  /** -1 until the pages are measured. */
  page: SharedValue<number>;
  clock: SharedValue<number>;
  /** The instant of each other page. */
  kept: SharedValue<readonly number[]>;
  /** With reduced motion, a new page fades in. */
  fade: SharedValue<number>;
  reduced: boolean;
};

/** The instant page `index` shows, in milliseconds. */
export function timeOf({ page, clock, kept }: Demo, index: number): number {
  'worklet';
  return page.get() === index ? clock.get() : (kept.get()[index] ?? 0);
}

type Options = { scroll: SharedValue<number>; width: number; ready: boolean; reduced: boolean };

/**
 * Plays the demo of a page when it becomes the current one. A page out of sight goes back to its
 * start, to play again; turning back before that resumes it where it was.
 */
export function useDemo({ scroll, width, ready, reduced }: Options): { demo: Demo; current: number } {
  const page = useSharedValue(-1);
  const clock = useSharedValue(0);
  const kept = useSharedValue<readonly number[]>(DURATIONS.map((end) => (reduced ? end : 0)));
  const fade = useSharedValue(1);
  const [current, setCurrent] = useState(0);

  useAnimatedReaction(
    () => (ready && width > 0 ? scroll.get() : null),
    (x) => {
      if (x === null) return;
      const last = page.get();
      const next = pageAt(x, width);
      if (!reduced) {
        const instants = keptInstants(kept.get(), next === last ? -1 : last, clock.get(), x / width);
        if (instants !== kept.get()) kept.set(instants);
      }
      if (next === last) return;
      const start = kept.get()[next] ?? 0;
      const end = DURATIONS[next] ?? 0;
      page.set(next);
      clock.set(start);
      if (reduced) {
        fade.set(0);
        fade.set(withTiming(1, { duration: 200, reduceMotion: ReduceMotion.Never }));
      } else {
        clock.set(withTiming(end, { duration: end - start, easing: Easing.linear }));
      }
      scheduleOnRN(setCurrent, next);
    },
  );

  return { demo: { page, clock, kept, fade, reduced }, current };
}
