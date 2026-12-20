import { describe, expect, it } from 'vitest';
import { createHash } from 'node:crypto';

describe('Auth helpers', () => {
  it('hashes OTP tokens deterministically', () => {
    const hash = (value: string) => createHash('sha256').update(value).digest('hex');
    expect(hash('123456')).toEqual(hash('123456'));
    expect(hash('123456')).not.toEqual(hash('654321'));
  });
});
