import { BookmarkCard, ResumeCard } from '../notes/Bookmark';
import type { Note } from '../notes/notes';
import { Button } from '../shared/ui/Button';
import { Card } from '../shared/ui/Card';
import { TimerControls } from './TimerControls';
import { useTimer } from './TimerProvider';
import { useStartReading } from './useStartReading';

type Props = {
  bookId: string;
  /** Where the reader stopped: « Reprendre » instead of « Lire ». */
  bookmark: Note | null;
};

/** On the book's page. A finished book is read again from its start: « Lire », and its bookmark. */
export function BookTimer({ bookId, bookmark, finished }: Props & { finished: boolean }) {
  const { timer } = useTimer();
  const { starting, read } = useStartReading(bookId);
  const reading = timer?.bookId === bookId;
  if (bookmark && !reading && !finished) {
    return <ResumeCard note={bookmark} disabled={starting} onPress={read} />;
  }
  return (
    <>
      {reading ? (
        <Card tone="peach">
          <TimerControls timer={timer} />
        </Card>
      ) : (
        <Button label="Lire" tone="filled" icon="play" disabled={starting} onPress={read} />
      )}
      {bookmark && <BookmarkCard note={bookmark} />}
    </>
  );
}

/** On a coloured card that already shows the bookmark: only the button, or the controls. */
export function CardTimer({ bookId, bookmark }: Props) {
  const { timer } = useTimer();
  const { starting, read } = useStartReading(bookId);
  if (timer?.bookId === bookId) return <TimerControls timer={timer} />;
  const label = bookmark ? 'Reprendre' : 'Lire';
  return <Button label={label} tone="filled" icon="play" disabled={starting} onPress={read} />;
}
