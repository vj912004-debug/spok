/** JWT secret from env. Refuses to run in production with the development fallback. */
export function jwtSecret(value: string | undefined): string {
  if (value && value.trim().length >= 16) return value;
  if (process.env.NODE_ENV === 'production') {
    throw new Error('JWT_SECRET must be set (at least 16 characters) in production.');
  }
  return value || 'dev-secret';
}
