import { DEFAULT_GENRES, guessGenre } from './guessGenre';

test.each([
  ['Science-fiction', ['Dune (Imaginary place)', 'Fiction', 'Fiction, science fiction, general', 'Science fiction', 'American literature']],
  ['Roman', ['Philosophical Novels', 'Murder', 'Fiction', 'French', 'Novelas francesas', 'Asesinato', 'Social conditions']],
  ['BD et manga', ['Comic books, strips', 'Bandes dessinées', 'Fiction', 'Juvenile literature']],
  ['Jeunesse', ['loss', "Children's fiction", 'Friendship, fiction', 'Fantasy fiction', 'Princes, fiction', 'Fairy tales']],
  ['Essai', ['Feminism', 'Philosophy', 'Women']],
  [null, []],
  [null, ['Gallimard', 'Paris']],
])('genre %s', (genre, subjects) => expect(guessGenre(subjects)).toBe(genre));

test('les genres par défaut suivent la spec', () => {
  expect(DEFAULT_GENRES).toEqual(['Roman', 'Science-fiction', 'Fantasy', 'Policier', 'Horreur',
    'BD et manga', 'Jeunesse', 'Poésie', 'Théâtre', 'Biographie', 'Essai']);
});
