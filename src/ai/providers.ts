export const PROVIDERS = [
  { id: 'anthropic', name: 'Anthropic' },
  { id: 'gemini', name: 'Google Gemini' },
  { id: 'openai', name: 'OpenAI' },
] as const;

export type ProviderId = (typeof PROVIDERS)[number]['id'];

export type AiError = 'badKey' | 'quota' | 'offline' | 'tooSlow' | 'unreadable' | 'refused';

export type AiResult<T> = { ok: true; value: T } | { ok: false; error: AiError };

/** Shown under the key. Spec, section 12, word for word: `privacy.test.ts` compares them. */
export const AI_PRIVACY =
  'Votre clé reste sur ce téléphone. Les demandes sont facturées sur votre compte chez ce fournisseur. Quand vous demandez une recommandation, Libre lui envoie la liste de vos livres (les 200 plus récents) : titre, auteur, genre, statut, classement et temps de lecture. Jamais vos notes.';

/** Every provider answers within this, or the request is given up. */
export const AI_TIMEOUT_MS = 20_000;

export function isProviderId(value: unknown): value is ProviderId {
  return PROVIDERS.some(({ id }) => id === value);
}

export function providerName(provider: ProviderId): string {
  return PROVIDERS.find(({ id }) => id === provider)?.name ?? '';
}

/** Never the error text of a provider: it could quote the key. */
export function aiMessage(error: AiError): string {
  switch (error) {
    case 'badKey':
      return 'Clé refusée par le fournisseur.';
    case 'quota':
      return 'Quota atteint chez le fournisseur. Réessayez plus tard.';
    case 'offline':
      return 'Pas de réseau.';
    case 'tooSlow':
      return 'L’IA a mis trop de temps à répondre.';
    case 'unreadable':
      return 'Réponse illisible.';
    case 'refused':
      return 'Demande refusée par l’IA.';
  }
}

/** The key is never shown whole: only its last four characters. */
export function maskKey(key: string): string {
  return `Clé •••• ${key.slice(-4)}`;
}
