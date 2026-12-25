import { describe, expect, it } from 'vitest';
import { isAdminEmail } from './admin';

const ADMIN = 'tchoutzine@gmail.com';

describe('isAdminEmail', () => {
  it('insensible à la casse', () => {
    expect(isAdminEmail('Tchoutzine@Gmail.com', ADMIN)).toBe(true);
  });

  it('ignore les espaces autour', () => {
    expect(isAdminEmail(' tchoutzine@gmail.com ', ADMIN)).toBe(true);
  });

  it('refuse une autre adresse', () => {
    expect(isAdminEmail('autre@gmail.com', ADMIN)).toBe(false);
  });

  it('refuse une adresse absente ou vide', () => {
    expect(isAdminEmail(null, ADMIN)).toBe(false);
    expect(isAdminEmail('', ADMIN)).toBe(false);
  });
});
