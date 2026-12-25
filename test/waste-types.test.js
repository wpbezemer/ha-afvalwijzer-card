import { expect, test } from 'vitest';
import { guessDuoTypes } from '../src/waste-types.js';

test.each([
  ['Restafval/GFT', ['rest', 'gft']],
  ['GFT/Restafval', ['gft', 'rest']],
  ['Papier/PMD', ['papier', 'pmd']],
  ['Plastic en karton', ['pmd', 'papier']],
  ['Bio (groen) en grijs', ['gft', 'rest']],
])('finds both waste types in "%s", in their order', (name, types) => {
  expect(guessDuoTypes(name)).toEqual(types);
});

test.each(['GFT', 'Bio (groen)', 'Kerstbomen', '', undefined, 'GFT, papier en rest', 'Reiniging GFT-container'])(
  'finds no two waste types in "%s"', name => {
    expect(guessDuoTypes(name)).toBeNull();
  },
);
