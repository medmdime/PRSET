// Tiny sync logger (ticket T-082): console in dev only, silent in production.
// Never log tokens, e-mails or backup contents — callers pass short codes.

function isDev(): boolean {
  const dev = (globalThis as { __DEV__?: unknown }).__DEV__;
  if (typeof dev === 'boolean') return dev;
  return typeof process !== 'undefined' && process.env['NODE_ENV'] !== 'production';
}

/** Dev-only log line, prefixed so Drive sync noise is easy to filter. */
export function log(...args: unknown[]): void {
  if (isDev()) console.log('[sync]', ...args);
}
