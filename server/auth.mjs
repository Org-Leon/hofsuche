import crypto from 'node:crypto';

/**
 * Prüft optionales Haushalts-Token (`HOUSEHOLD_TOKEN`) timing-safe.
 * Unterstützt sowohl `Authorization: Bearer <token>` (für fetch/API)
 * als auch `?token=<token>` (für Browser-EventSource / SSE).
 */
export function createAuthGuard(expectedToken) {
  const cleanExpected = typeof expectedToken === 'string' ? expectedToken.trim() : '';
  const enabled = cleanExpected.length > 0;
  const expectedBuf = enabled ? Buffer.from(cleanExpected, 'utf8') : null;

  function timingSafeCompare(candidate) {
    if (!enabled || !expectedBuf) return true;
    if (typeof candidate !== 'string' || candidate.length === 0) return false;
    const candBuf = Buffer.from(candidate.trim(), 'utf8');
    if (candBuf.length !== expectedBuf.length) {
      // Konstante Zeit auch bei abweichender Länge
      crypto.timingSafeEqual(expectedBuf, expectedBuf);
      return false;
    }
    return crypto.timingSafeEqual(candBuf, expectedBuf);
  }

  function extractToken(req, url) {
    const authHeader = req.headers.authorization;
    if (typeof authHeader === 'string' && authHeader.toLowerCase().startsWith('bearer ')) {
      return authHeader.slice(7).trim();
    }
    const queryToken = url.searchParams.get('token');
    if (queryToken) return queryToken.trim();
    return '';
  }

  return {
    enabled,
    isAuthorized(req, url) {
      if (!enabled) return true;
      return timingSafeCompare(extractToken(req, url));
    },
  };
}
