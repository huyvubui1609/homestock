function readStringField(error: unknown, field: 'code' | 'message'): string {
  if (typeof error !== 'object' || error === null) return '';
  if (field === 'code') {
    return 'code' in error && typeof error.code === 'string' ? error.code : '';
  }
  return 'message' in error && typeof error.message === 'string'
    ? error.message
    : '';
}

const RATE_LIMIT_CODES = new Set([
  'over_email_send_rate_limit',
  'over_request_rate_limit',
]);

// Server text comes from RAISE EXCEPTION in supabase/migrations, PostgREST,
// and Supabase Auth (AuthApiError codes). Order matters: owner and session
// rules also carry code 42501.
export function getErrorMessageKey(
  error: unknown,
  fallbackKey: string,
): string {
  const code = readStringField(error, 'code');
  const message = (
    typeof error === 'string' ? error : readStringField(error, 'message')
  ).toLowerCase();
  const mentions = (...fragments: string[]) =>
    fragments.some((fragment) => message.includes(fragment));

  if (code === 'otp_expired' || mentions('token has expired or is invalid')) {
    return 'auth.errors.otpExpiredOrInvalid';
  }
  if (
    RATE_LIMIT_CODES.has(code) ||
    mentions('email rate limit', 'you can only request this after')
  ) {
    return 'auth.errors.rateLimited';
  }
  if (mentions('owner must transfer ownership')) {
    return 'errors.ownerMustTransfer';
  }
  if (mentions('only owner can', 'owner role can only be changed')) {
    return 'errors.ownerOnly';
  }
  if (code === 'PGRST301' || mentions('authentication required', 'jwt')) {
    return 'errors.sessionExpired';
  }
  if (
    code === '42501' ||
    mentions('insufficient', 'row-level security', 'permission denied')
  ) {
    return 'errors.noPermission';
  }
  if (
    mentions(
      'failed to fetch',
      'load failed',
      'network',
      'timeout',
      'timed out',
    )
  ) {
    return 'errors.network';
  }
  return fallbackKey;
}
