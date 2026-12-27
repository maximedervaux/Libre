import { progressView, type ReadingProgress } from '../notes/progress';
import { ResumeCard } from '../notes/ResumeCard';
import { Button } from '../shared/ui/Button';
import { Card } from '../shared/ui/Card';
import { TimerControls } from './TimerControls';
import { useTimer } from './TimerProvider';
import { useStartReading } from './useStartReading';

type Props = {
  bookId: string;
  /** Where the reader is: « Reprendre » instead of « Lire ». */
  progress: ReadingProgress | null;
};

/** On the book's page. A finished book is read again from its start: « Lire », without its page. */
export function BookTimer({ bookId, progress, finished }: Props & { finished: boolean }) {
  const { timer } = useTimer();
  const { starting, read } = useStartReading(bookId);
  const view = progressView(progress);
  if (timer?.bookId === bookId) {
    return (
      <Card tone="peach">
        <TimerControls timer={timer} />
      </Card>
    );
  }
  if (view && !finished) return <ResumeCard place={view.place} disabled={starting} onPress={read} />;
  return <Button label="Lire" tone="filled" icon="play" disabled={starting} onPress={read} />;
}

/** On a coloured card that already shows the page: only the button, or the controls. */
export function CardTimer({ bookId, progress }: Props) {
  const { timer } = useTimer();
  const { starting, read } = useStartReading(bookId);
  if (timer?.bookId === bookId) return <TimerControls timer={timer} />;
  const label = progress ? 'Reprendre' : 'Lire';
  return <Button label={label} tone="filled" icon="play" disabled={starting} onPress={read} />;
}
