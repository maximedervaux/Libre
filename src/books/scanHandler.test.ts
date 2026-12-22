import { createScanHandler } from './scanHandler';

test('ignore les autres codes et ne se déclenche qu’une fois', () => {
  const onIsbn = jest.fn();
  const scan = createScanHandler(onIsbn);
  for (const code of ['3561302505220', '9782070360024', '9782070360024', '9782070612758']) scan(code);
  expect(onIsbn.mock.calls).toEqual([['9782070360024']]);
});
