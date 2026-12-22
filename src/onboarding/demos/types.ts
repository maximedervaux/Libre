import type { Box } from '../layout';
import type { Demo } from '../useDemo';

/** What goes with the book on one page. Decorative: the page's text says it all. */
export type DemoProps = {
  demo: Demo;
  index: number;
  /** Where the book stands, from the top of the stage. */
  box: Box;
  /** Height kept free under the book. */
  strip: number;
  width: number;
};
