import { pagesOf } from './bnfPages';

// Every form was seen in the catalogue, except « XII-380 p. », from the plan.
test.each([
  ['380 p.', 380],
  ['XII-380 p.', 380],
  ['XXXII-372 p.', 372],
  ['1 vol. (380 p.)', 380],
  ['1 vol. (263 p)', 263],
  ['1 vol. (221 p..)', 221],
  ['1 volume/48 pages', 48],
  ['238 pages', 238],
  ['1 vol. (12 p.-[6] p.)', 12],
])('« %s » : %i pages', (extent, pages) => {
  expect(pagesOf(extent)).toBe(pages);
});

test.each([
  ['1 vol. (221 p.-[8] p. de pl.)', 221],
  ['1 vol. (221 p.-8 p. de pl.)', 221],
  ['1 vol. (455 p.-XI p. de pl.)', 455],
  ['1 vol. (125 p. dont [16] p. de pl.)', 125],
  ['399 p.-[4] p. de pl. en coul.', 399],
  ['1 vol. (192 p.-[1] dépl.)', 192],
  ['1 vol. (190 p.-[1] f. de dépl.)', 190],
])('« %s » : les planches ne comptent pas', (extent, pages) => {
  expect(pagesOf(extent)).toBe(pages);
});

test.each([
  '', 'vol.', '2 vol.', '1 coffret', 'non paginé', '1 vol. (non paginé [32] p.)', 'Non paginé [28] p;',
  '2 vol. (464, 318 p.)', '2 vol. (800 p.)', '1 vol. (335-318 p.)', '1 vol. (464, 318 p.)', '1 200 p.', 'P. 5-78',
  '2 parties en 1 vol. ([2]-31 p., [1] f. de pl. en coul. ; [2]-28 p., [1] f. de pl. en coul.)',
  '1 DVD vidéo monoface zone 2 (1 h 36 min)', '0 p.', '100000 p.',
])('« %s » : rien de sûr', (extent) => {
  expect(pagesOf(extent)).toBeNull();
});
