type Steps = {
  /** Cannot be redone: it says itself, once written, that the next try has `recorded`. */
  reading: () => Promise<void>;
  /** Null when there is nothing to save. Writing the same page again changes nothing. */
  page: (() => Promise<void>) | null;
  /** Last: once it is saved nothing can fail, so a new try never adds it twice. */
  note: (() => Promise<void>) | null;
};

/** One after the other. A failure stops there; `recorded` then skips the reading on the next try. */
export async function saveSession({ reading, page, note }: Steps, recorded: boolean): Promise<void> {
  if (!recorded) await reading();
  await page?.();
  await note?.();
}
