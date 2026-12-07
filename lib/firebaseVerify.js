import { createRemoteJWKSet, jwtVerify } from 'jose';

// Verifies a Firebase Auth ID token (from Phone Auth) with Google's public keys.
const JWKS = createRemoteJWKSet(new URL('https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com'));

export async function verifyFirebaseIdToken(idToken, projectId) {
  const { payload } = await jwtVerify(idToken, JWKS, {
    issuer: `https://securetoken.google.com/${projectId}`,
    audience: projectId,
  });
  if (!payload.sub) throw new Error('bad token');
  return payload; // payload.phone_number like +2348031234567
}
