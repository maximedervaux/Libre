import { addBook } from '../books/books';
import { saveNote } from '../notes/notes';
import type { Db } from '../shared/db';
import { openTestDb } from '../test/openTestDb';
import type { FetchFn } from './fetchJson';
import { saveKey, type Vault } from './keyStore';
import { canRecommend, parseSuggestions, recommend } from './recommend';

const KEY = 'sk-LIBREFAKE-0000-TEST9876';
const TRAP = 'NOTE-PIEGE-recommend-42';
const book = (n: number) => ({ title: `Titre ${n}`, author: `Auteur ${n}`, why: `Parce que ${n}.` });

function fakeVault(): Vault {
  const items = new Map<string, string>();
  return {
    get: async (name) => items.get(name) ?? null,
    set: async (name, value) => void items.set(name, value),
    remove: async (name) => void items.delete(name),
  };
}

describe('parseSuggestions', () => {
  test('six livres : les cinq premiers', () => {
    const raw = { suggestions: [1, 2, 3, 4, 5, 6].map(book) };
    expect(parseSuggestions(raw, [])).toEqual([1, 2, 3, 4, 5].map(book));
  });
  test('un livre déjà présent, avec d’autres accents ou casses, est écarté', () => {
    const raw = { suggestions: [{ title: 'l’etranger ', author: 'ALBERT  CAMUS', why: 'Oui.' }, book(1)] };
    expect(parseSuggestions(raw, [{ title: 'L’Étranger', author: 'Albert Camus' }])).toEqual([book(1)]);
  });
  test('même titre, autre auteur : gardé ; livre présent sans auteur : écarté par le titre', () => {
    const raw = { suggestions: [{ title: 'Dune', author: 'Quelqu’un', why: 'Oui.' }] };
    expect(parseSuggestions(raw, [{ title: 'Dune', author: 'Frank Herbert' }])).toHaveLength(1);
    expect(parseSuggestions(raw, [{ title: 'Dune', author: '' }])).toEqual([]);
  });
  test('un champ manquant, vide ou d’un autre type : l’entrée est écartée', () => {
    const raw = {
      suggestions: [
        { title: 'A', author: 'B' },
        { title: 'A', author: ' ', why: 'C' },
        { title: 7, author: 'B', why: 'C' },
        'Titre',
        null,
        book(2),
      ],
    };
    expect(parseSuggestions(raw, [])).toEqual([book(2)]);
  });
  test('les doublons ne comptent qu’une fois', () => {
    expect(parseSuggestions({ suggestions: [book(1), { ...book(1), title: 'TITRE 1' }] }, [])).toEqual([book(1)]);
  });
  test('longueurs bornées : 200 caractères pour titre et auteur, 300 pour la raison, coupés par « … »', () => {
    const raw = { suggestions: [{ title: 'T'.repeat(250), author: 'A'.repeat(200), why: 'W'.repeat(400) }] };
    const [kept] = parseSuggestions(raw, []);
    expect(kept?.title).toBe(`${'T'.repeat(199)}…`);
    expect(kept?.author).toBe('A'.repeat(200));
    expect(kept?.why).toBe(`${'W'.repeat(299)}…`);
  });
  test('pas la forme attendue : rien', () => {
    expect(parseSuggestions(null, [])).toEqual([]);
    expect(parseSuggestions([book(1)], [])).toEqual([]);
    expect(parseSuggestions({ suggestions: 'Dune' }, [])).toEqual([]);
  });
});

describe('recommend', () => {
  let db: Db;
  let vault: Vault;
  const now = new Date('2026-12-01T10:00:00Z');
  beforeEach(async () => {
    db = await openTestDb();
    vault = fakeVault();
    for (const n of [1, 2]) await addBook(db, { title: `Lu ${n}`, author: 'Moi', genre: null, isbn: '' }, now);
  });

  function openAiAnswering(body: unknown, sent: string[] = []): FetchFn {
    return async (_url, init) => {
      sent.push(init.body as string);
      return new Response(JSON.stringify({ output_text: JSON.stringify(body) }), { status: 200 });
    };
  }

  test('sans clé : rien ne part', async () => {
    const sent: string[] = [];
    const result = await recommend(db, [], { vault, fetchFn: openAiAnswering({}, sent) });
    expect(result).toEqual({ ok: false, error: 'badKey' });
    expect(sent).toEqual([]);
  });
  test('filtre la bibliothèque et ce qui a déjà été proposé ; la note ne part pas', async () => {
    const { id } = await addBook(db, { title: 'Lu 3', author: 'Moi', genre: null, isbn: '' }, now);
    await saveNote(db, { bookId: id, text: TRAP, page: '', chapter: '' }, now);
    await saveKey(db, 'openai', KEY, 'gpt-6', vault);
    const sent: string[] = [];
    const answer = { suggestions: [{ title: 'LU 1', author: 'moi', why: 'Déjà là.' }, book(1), book(2)] };
    const result = await recommend(db, [book(1)], { vault, fetchFn: openAiAnswering(answer, sent) });
    expect(result).toEqual({ ok: true, value: [book(2)] });
    expect(sent[0]).toContain('Titre 1 — Auteur 1');
    expect(sent[0]).not.toContain(TRAP);
    expect(sent[0]).not.toContain(KEY);
  });
  test('un livre plus ancien que les 200 envoyés reste filtré', async () => {
    for (let i = 0; i < 205; i++) {
      await addBook(db, { title: `Récent ${i}`, author: 'Moi', genre: null, isbn: '' }, new Date(Date.UTC(2026, 11, 5, 0, i)));
    }
    await saveKey(db, 'openai', KEY, 'gpt-6', vault);
    const sent: string[] = [];
    const answer = { suggestions: [{ title: 'Lu 1', author: 'Moi', why: 'Le plus ancien.' }, book(1)] };
    const result = await recommend(db, [], { vault, fetchFn: openAiAnswering(answer, sent) });
    expect(sent[0]).not.toContain('Lu 1');
    expect(result).toEqual({ ok: true, value: [book(1)] });
  });
  test('aucune entrée valide : réponse illisible', async () => {
    await saveKey(db, 'openai', KEY, 'gpt-6', vault);
    const answer = { suggestions: [{ title: 'Lu 1', author: 'Moi', why: 'Déjà là.' }, { title: 'X' }] };
    expect(await recommend(db, [], { vault, fetchFn: openAiAnswering(answer) })).toEqual({
      ok: false, error: 'unreadable',
    });
  });
  test('canRecommend : une clé avec son modèle, et au moins trois livres', async () => {
    expect(await canRecommend(db, vault)).toEqual({ key: false, books: false });
    await addBook(db, { title: 'Lu 3', author: 'Moi', genre: null, isbn: '' }, now);
    await saveKey(db, 'gemini', KEY, 'gemini-3-pro', vault);
    expect(await canRecommend(db, vault)).toEqual({ key: true, books: true });
  });
});
