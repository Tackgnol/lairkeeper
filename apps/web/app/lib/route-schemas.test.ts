import { describe, expect, it } from 'vitest';
import { createCharacterSchema } from './route-schemas';

const parse = (ratingsJson: string) =>
  createCharacterSchema.safeParse({ callingKey: 'brute', name: 'A', race: 'goblin', ratingsJson });

describe('createCharacterSchema ratings', () => {
  it('accepts known actions within the starting limit', () => {
    expect(parse('{"smash":2,"scan":0}').data?.ratingsJson).toEqual({ smash: 2, scan: 0 });
  });

  it.each(['{', 'null', '[]', '{"fly":1}', '{"smash":3}', '{"smash":-1}', '{"smash":1.5}', '{"smash":"2"}'])(
    'rejects %s',
    (raw) => {
      expect(parse(raw).success).toBe(false);
    }
  );
});
