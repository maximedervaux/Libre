import { useState } from 'react';
import {
  type DerivedValue, Easing, ReduceMotion, type SharedValue, useAnimatedReaction, useDerivedValue,
  useSharedValue, withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { pageAt } from './layout';
import {
  BLEND, blend, type BookPose, DURATIONS, HIDDEN, type Look, pausedAt, poseAt, wornBy,
} from './poses';
import { settle } from './timing';

/** The one clock of the presentation: it runs for the current page only, and stops with its demo. */
export type Demo = {
  /** -1 until the pages are measured. */
  page: SharedValue<number>;
  clock: SharedValue<number>;
  /** Where the clock was when each other page was left. */
  paused: SharedValue<number[]>;
};

/** The instant page `index` shows, in milliseconds. */
export function timeOf({ page, clock, paused }: Demo, index: number): number {
  'worklet';
  return page.get() === index ? clock.get() : (paused.get()[index] ?? 0);
}

type Options = { scroll: SharedValue<number>; width: number; ready: boolean; reduced: boolean };
type State = {
  demo: Demo;
  /** The current page, and what the book wears: React only hears of these two changes. */
  current: number;
  look: Look;
  pose: DerivedValue<BookPose>;
  /** With reduced motion, a new page fades in. */
  fade: SharedValue<number>;
};

/** Plays the demo of a page when it becomes the current one, again from the start each time. */
export function useDemo({ scroll, width, ready, reduced }: Options): State {
  const page = useSharedValue(-1);
  const clock = useSharedValue(0);
  const paused = useSharedValue<number[]>(DURATIONS.map((end) => (reduced ? end : 0)));
  const from = useSharedValue(HIDDEN);
  const fade = useSharedValue(1);
  const [current, setCurrent] = useState(0);
  const [look, setLook] = useState<Look>('bare');

  // The pose only depends on the page and its clock: leaving half-way or coming back cannot break it.
  const pose = useDerivedValue(() => {
    if (page.get() < 0) return HIDDEN;
    const target = poseAt(page.get(), clock.get());
    return reduced ? target : blend(from.get(), target, settle(Math.min(1, clock.get() / BLEND)));
  });

  useAnimatedReaction(
    () => (ready ? pageAt(scroll.get(), width) : -1),
    (next) => {
      const last = page.get();
      if (next < 0 || next === last) return;
      const end = DURATIONS[next] ?? 0;
      from.set(pose.get());
      paused.set(pausedAt(paused.get(), last, clock.get()));
      page.set(next);
      if (reduced) {
        clock.set(end);
        fade.set(0);
        fade.set(withTiming(1, { duration: 200, reduceMotion: ReduceMotion.Never }));
      } else {
        clock.set(0);
        clock.set(withTiming(end, { duration: end, easing: Easing.linear }));
      }
      scheduleOnRN(setCurrent, next);
    },
  );

  useAnimatedReaction(
    () => wornBy(pose.get()),
    (next, previous) => {
      if (next !== previous) scheduleOnRN(setLook, next);
    },
  );

  return { demo: { page, clock, paused }, current, look, pose, fade };
}
