// Face ID par clé d'accès (WebAuthn). Il n'est gardé que s'il donne un vrai secret, grâce à l'extension PRF.
// Sans ce secret, Face ID ne serait qu'un décor : on garde alors le code seul.
import { hasard } from './octets.js';

export class SansPrf extends Error {}
const rpId = () => location.hostname;
const secretDe = cle => {
  const r = cle.getClientExtensionResults?.()?.prf?.results?.first;
  return r ? new Uint8Array(r.buffer ? r.buffer.slice(r.byteOffset, r.byteOffset + r.byteLength) : r) : null;
};

export async function possible() {
  try { return !!window.PublicKeyCredential && await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable(); }
  catch { return false; }
}

export async function demande({ idCle, selPrf }) {
  const cle = await navigator.credentials.get({ publicKey: {
    challenge: hasard(32), rpId: rpId(), userVerification: 'required', timeout: 60000,
    allowCredentials: [{ type: 'public-key', id: idCle, transports: ['internal'] }],
    extensions: { prf: { eval: { first: selPrf } } },
  } });
  const secret = secretDe(cle);
  if (!secret || secret.length !== 32 || secret.every(o => o === 0)) throw new SansPrf();
  return secret;
}

// Crée la clé, puis la redemande : on ne croit Face ID que s'il rend le secret lors d'une vraie ouverture.
export async function cree() {
  const selPrf = hasard(32);
  const cle = await navigator.credentials.create({ publicKey: {
    challenge: hasard(32), rp: { id: rpId(), name: 'Muscu' },
    user: { id: hasard(16), name: 'Muscu', displayName: 'Muscu' },
    pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }],
    authenticatorSelection: { authenticatorAttachment: 'platform', residentKey: 'preferred', userVerification: 'required' },
    attestation: 'none', timeout: 60000, extensions: { prf: { eval: { first: selPrf } } },
  } });
  const idCle = new Uint8Array(cle.rawId);
  return { idCle, selPrf, secret: await demande({ idCle, selPrf }) };
}
