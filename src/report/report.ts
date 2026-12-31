/** Public: it is in the repository and in the app. */
export const REPORT_ADDRESS = 'support@libre.maximeder.fr';

/** What helps to find a bug. Nothing about the books nor the readings. */
export type AppState = {
  version: string | null;
  system: string;
  /** Unknown on iPhone. */
  model: string | null;
  /** In points. */
  screen: { width: number; height: number };
  /** 1 is the usual size of the phone's texts. */
  fontScale: number;
};

/** Some mail apps refuse a very long address. */
const MAX_ERROR = 1500;

/** The stack starts with the message, but not on every engine. */
export function errorText(error: unknown): string {
  if (!(error instanceof Error)) return String(error).slice(0, MAX_ERROR);
  const { message, stack = '' } = error;
  return (stack.includes(message) ? stack : `${message}\n${stack}`).trim().slice(0, MAX_ERROR);
}

const nameOf = (version: string | null) => `Libre ${version ?? '(version inconnue)'}`;

/** A mail ready to be read again, completed and sent by the reader. */
export function reportUrl(state: AppState, error: string | null): string {
  const { version, system, model, screen, fontScale } = state;
  const body = [
    'Que s’est-il passé ?', '', '', '',
    '--- État de l’app ---',
    nameOf(version),
    system,
    ...(model === null ? [] : [`Téléphone : ${model}`]),
    `Écran : ${Math.round(screen.width)} × ${Math.round(screen.height)}`,
    `Taille du texte : ${Math.round(fontScale * 100)} %`,
    ...(error === null ? ['Aucune erreur enregistrée'] : ['', 'Dernière erreur :', error]),
  ].join('\r\n');
  // Not URLSearchParams: it writes a space as « + », which mail apps show as is.
  const subject = encodeURIComponent(`${nameOf(version)} : un problème`);
  return `mailto:${REPORT_ADDRESS}?subject=${subject}&body=${encodeURIComponent(body)}`;
}
