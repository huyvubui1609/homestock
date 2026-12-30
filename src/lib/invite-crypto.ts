/**
 * Cryptographic helpers for household invite tokens.
 * Follows ADR 0013 and ADR 0033:
 * - Tokens are 32 random bytes (64 hex characters).
 * - Raw tokens are NEVER stored in the database.
 * - Only the SHA-256 hex digest (token_hash) is sent to and stored in the database.
 */

export function generateInviteToken(): string {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join(
    '',
  );
}

export async function hashInviteToken(token: string): Promise<string> {
  const normalized = token.trim();
  const encoder = new TextEncoder();
  const data = encoder.encode(normalized);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
    .toLowerCase();
}

export function buildInviteUrl(token: string): string {
  const origin =
    typeof window !== 'undefined' && window.location?.origin
      ? window.location.origin
      : '';
  return `${origin}/join/${encodeURIComponent(token)}`;
}
