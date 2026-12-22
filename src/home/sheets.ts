type State = {
  focused: boolean;
  news: boolean;
  /** Closed, but still sliding away. */
  newsLeaving: boolean;
  achievements: boolean;
};

/** One sheet at a time, only over the home screen. iOS drops one opened while another leaves. */
export function sheetToShow(state: State): 'news' | 'achievements' | null {
  if (!state.focused) return null;
  if (state.news) return 'news';
  return state.achievements && !state.newsLeaving ? 'achievements' : null;
}
