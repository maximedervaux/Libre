const MONTHS = [
  'janvier', 'février', 'mars', 'avril', 'mai', 'juin',
  'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre',
];
const SHORT_MONTHS = [
  'janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin',
  'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.',
];
const WEEKDAYS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
const MAX_MINUTES = 24 * 60;

/** Day on the phone's calendar, as YYYY-MM-DD: the only date format stored for a reading. */
export function toLocalDate(date: Date): string {
  const year = String(date.getFullYear()).padStart(4, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/** Goes through the calendar, not through 24 h steps: some days last 23 or 25 hours. */
export function addDays(date: string, days: number): string {
  const [year = 0, month = 0, day = 0] = date.split('-').map(Number);
  return toLocalDate(new Date(year, month - 1, day + days));
}

export function isValidDate(value: string): boolean {
  // The calendar moves a day that does not exist: it then no longer reads the same.
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && addDays(value, 0) === value;
}

/** Expects a valid date. */
export function formatDate(value: string): string {
  const [year = 0, month = 0, day = 0] = value.split('-').map(Number);
  return `${day === 1 ? '1er' : day} ${MONTHS[month - 1] ?? ''} ${year}`;
}

/** « lundi 21 décembre ». Expects a valid date. */
export function formatWeekday(value: string): string {
  const [year = 0, month = 0, day = 0] = value.split('-').map(Number);
  const weekday = WEEKDAYS[new Date(year, month - 1, day).getDay()] ?? '';
  return `${weekday} ${day === 1 ? '1er' : day} ${MONTHS[month - 1] ?? ''}`;
}

/** Expects a valid date. */
export function shortMonth(value: string): string {
  return SHORT_MONTHS[Number(value.slice(5, 7)) - 1] ?? '';
}

/** Whole minutes, from 1 to a full day. */
export function parseMinutes(text: string): number | null {
  const digits = text.trim();
  const minutes = /^\d+$/.test(digits) ? Number(digits) : 0;
  return minutes >= 1 && minutes <= MAX_MINUTES ? minutes : null;
}

export function formatMinutes(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (hours === 0) return `${rest} min`;
  return rest === 0 ? `${hours} h` : `${hours} h ${String(rest).padStart(2, '0')}`;
}
