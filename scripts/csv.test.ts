import { describe, expect, it } from 'vitest';
import { parseCsvLine } from './csv.ts';

describe('parseCsvLine', () => {
  it('splits plain and quoted fields', () => {
    expect(parseCsvLine('1,10025,"New York-Newark-Jersey City, NY-NJ-PA",4548.2,')).toEqual(['1', '10025', 'New York-Newark-Jersey City, NY-NJ-PA', '4548.2', '']);
    expect(parseCsvLine('"a ""quoted"" word",b')).toEqual(['a "quoted" word', 'b']);
  });
});
