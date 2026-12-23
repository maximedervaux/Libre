import type { Demo } from '../useDemo';

/** One scene, on its page. Decorative: the page's text says it all. */
export type DemoProps = {
  demo: Demo;
  index: number;
  /** The room it has: what the text leaves, 15 % of the screen at least. */
  height: number;
  width: number;
};
