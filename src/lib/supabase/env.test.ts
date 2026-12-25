import { describe, expect, it } from 'vitest';
import { getAdminEmail, getSupabaseEnv } from './env';

const full = {
  NEXT_PUBLIC_SUPABASE_URL: 'https://abc.supabase.co',
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_x',
  SUPABASE_SECRET_KEY: 'sb_secret_y',
};

describe('getSupabaseEnv', () => {
  it('aucune variable → null', () => {
    expect(getSupabaseEnv({})).toBeNull();
  });

  it('seulement l’adresse → null', () => {
    expect(getSupabaseEnv({ NEXT_PUBLIC_SUPABASE_URL: full.NEXT_PUBLIC_SUPABASE_URL })).toBeNull();
  });

  it('les trois variables → objet', () => {
    expect(getSupabaseEnv(full)).toEqual({
      url: 'https://abc.supabase.co',
      publishableKey: 'sb_publishable_x',
      secretKey: 'sb_secret_y',
    });
  });
});

describe('getAdminEmail', () => {
  it('défaut tchoutzine@gmail.com', () => {
    expect(getAdminEmail({})).toBe('tchoutzine@gmail.com');
  });

  it('variable mise en minuscules', () => {
    expect(getAdminEmail({ ADMIN_EMAIL: 'X@Y.com' })).toBe('x@y.com');
  });
});
