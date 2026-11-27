import crypto from 'node:crypto';

const GOOGLE_CERTS_URL =
  'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com';

interface CertCache {
  certs: Record<string, string>;
  expiresAt: number;
  fetchedAt: number;
}

let certCache: CertCache | null = null;

export interface VerifiedFirebaseToken {
  uid: string;
  email: string;
  email_verified: true;
  name?: string;
  picture?: string;
}

export type FirebaseVerifyResult =
  | { status: 'ok'; claims: VerifiedFirebaseToken }
  | { status: 'invalid'; reason: string }
  | { status: 'unavailable'; reason: string };

function parseMaxAgeSeconds(cacheControl: string | null): number {
  if (!cacheControl) return 3600;
  const match = cacheControl.match(/max-age=(\d+)/i);
  if (!match) return 3600;
  const seconds = Number(match[1]);
  return Number.isFinite(seconds) && seconds > 0 ? seconds : 3600;
}

async function fetchGooglePublicCerts(forceRefresh = false): Promise<Record<string, string>> {
  const now = Date.now();
  if (!forceRefresh && certCache && certCache.expiresAt > now) {
    return certCache.certs;
  }

  const response = await fetch(GOOGLE_CERTS_URL, {
    method: 'GET',
    headers: { Accept: 'application/json' },
  });

  if (!response.ok) {
    throw new Error(`Google public certificate endpoint returned HTTP ${response.status}`);
  }

  const certs = (await response.json()) as Record<string, string>;
  if (!certs || typeof certs !== 'object' || Object.keys(certs).length === 0) {
    throw new Error('Google public certificate payload was empty');
  }

  const maxAgeMs = parseMaxAgeSeconds(response.headers.get('cache-control')) * 1000;
  certCache = {
    certs,
    fetchedAt: now,
    expiresAt: now + maxAgeMs,
  };
  return certs;
}

function decodeBase64UrlJson<T>(segment: string): T | null {
  try {
    const raw = Buffer.from(segment, 'base64url').toString('utf8');
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as T) : null;
  } catch {
    return null;
  }
}

interface JwtHeader {
  alg?: unknown;
  kid?: unknown;
}

interface JwtPayload {
  aud?: unknown;
  iss?: unknown;
  sub?: unknown;
  exp?: unknown;
  iat?: unknown;
  auth_time?: unknown;
  email?: unknown;
  email_verified?: unknown;
  name?: unknown;
  picture?: unknown;
}

export async function verifyFirebaseIdToken(
  idToken: string,
  projectId: string
): Promise<FirebaseVerifyResult> {
  const parts = idToken.split('.');
  if (parts.length !== 3 || parts.some((p) => !p)) {
    return { status: 'invalid', reason: 'Malformed JWT' };
  }

  const [headerB64, payloadB64, signatureB64] = parts;
  const header = decodeBase64UrlJson<JwtHeader>(headerB64);
  const payload = decodeBase64UrlJson<JwtPayload>(payloadB64);

  if (!header || !payload) {
    return { status: 'invalid', reason: 'Invalid JWT JSON' };
  }

  if (header.alg !== 'RS256' || typeof header.kid !== 'string' || !header.kid) {
    return { status: 'invalid', reason: 'Invalid JWT header algorithm or kid' };
  }

  const nowSec = Math.floor(Date.now() / 1000);
  if (typeof payload.exp !== 'number' || !Number.isFinite(payload.exp) || payload.exp <= nowSec) {
    return { status: 'invalid', reason: 'Token expired' };
  }
  if (typeof payload.iat !== 'number' || !Number.isFinite(payload.iat) || payload.iat > nowSec + 300) {
    return { status: 'invalid', reason: 'Token issued-at claim is in the future' };
  }
  if (
    payload.auth_time !== undefined &&
    (typeof payload.auth_time !== 'number' ||
      !Number.isFinite(payload.auth_time) ||
      payload.auth_time > nowSec + 300)
  ) {
    return { status: 'invalid', reason: 'Token auth_time claim is invalid' };
  }

  if (payload.aud !== projectId) {
    return { status: 'invalid', reason: 'Token audience mismatch' };
  }
  if (payload.iss !== `https://securetoken.google.com/${projectId}`) {
    return { status: 'invalid', reason: 'Token issuer mismatch' };
  }
  if (typeof payload.sub !== 'string' || !payload.sub || payload.sub.length > 128) {
    return { status: 'invalid', reason: 'Token subject missing or invalid' };
  }
  if (
    typeof payload.email !== 'string' ||
    !payload.email.trim() ||
    payload.email_verified !== true
  ) {
    return { status: 'invalid', reason: 'Verified email claim required' };
  }

  let certs: Record<string, string>;
  try {
    certs = await fetchGooglePublicCerts(false);
    if (!certs[header.kid]) {
      // Refresh once in case Google rotated signing keys since last cache fill
      certs = await fetchGooglePublicCerts(true);
    }
  } catch (err) {
    return {
      status: 'unavailable',
      reason: err instanceof Error ? err.message : 'Unable to fetch Google public certificates',
    };
  }

  const pemCert = certs[header.kid];
  if (!pemCert) {
    return { status: 'invalid', reason: 'Unknown signing key id' };
  }

  try {
    const verifier = crypto.createVerify('RSA-SHA256');
    verifier.update(`${headerB64}.${payloadB64}`);
    verifier.end();
    const signatureOk = verifier.verify(pemCert, Buffer.from(signatureB64, 'base64url'));
    if (!signatureOk) {
      return { status: 'invalid', reason: 'Invalid token signature' };
    }
  } catch {
    return { status: 'invalid', reason: 'Signature verification failed' };
  }

  return {
    status: 'ok',
    claims: {
      uid: payload.sub,
      email: payload.email.trim().toLowerCase(),
      email_verified: true,
      name: typeof payload.name === 'string' && payload.name.trim() ? payload.name.trim() : undefined,
      picture: typeof payload.picture === 'string' ? payload.picture : undefined,
    },
  };
}
