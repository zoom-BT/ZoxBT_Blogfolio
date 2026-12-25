export function isAdminEmail(email: string | null | undefined, adminEmail: string): boolean {
  const candidate = email?.trim().toLowerCase();
  if (!candidate) return false;
  return candidate === adminEmail.trim().toLowerCase();
}
