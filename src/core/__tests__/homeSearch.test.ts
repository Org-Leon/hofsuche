import { describe, expect, it } from 'vitest';
import { addWords, DEFAULT_SEARCH, normalizeSearch, searchSummary } from '../homeSearch';

describe('Suche einstellen', () => {
  it('nimmt mehrere Wörter auf einmal an, ohne Doppelte und mit Grenze', () => {
    expect(addWords(['Resthof'], 'resthof, Mühle,, Forsthaus ', 5)).toEqual(['Resthof', 'Mühle', 'Forsthaus']);
    expect(addWords(['a1', 'b1'], 'c1, d1', 3)).toHaveLength(3);
  });

  it('ergänzt Fehlendes und verwirft Unbekanntes', () => {
    expect(normalizeSearch(null)).toEqual(DEFAULT_SEARCH);
    expect(normalizeSearch({ regions: ['th', 'xx'] as never, words: [] })).toMatchObject({ regions: ['th'], words: [], blocked: DEFAULT_SEARCH.blocked });
  });

  it('fasst die Suche kurz zusammen', () => {
    expect(searchSummary(DEFAULT_SEARCH)).toBe('2 Regionen');
    expect(searchSummary({ ...DEFAULT_SEARCH, place: { name: 'Kyritz', lat: 52.9, lon: 12.4, km: 30 } })).toBe('Kyritz +30 km');
    expect(searchSummary({ ...DEFAULT_SEARCH, active: false })).toBe('pausiert');
  });
});
