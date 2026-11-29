/**
 * 1. Relative path: src/crypto/ed25519.ts
 * 2. Description: Ed25519 control-plane cryptographic primitives for identity, capability registration, and CRDT event signing.
 * 3. Expects: Uint8Array for keys, data, and signatures.
 * 4. Provides: Key generation, signing, and verification using Node's native crypto module with zero type ambiguity.
 */

import { generateKeyPairSync, createPrivateKey, createPublicKey, sign, verify } from 'node:crypto';

export interface Ed25519KeyPair {
  readonly publicKey: Uint8Array;
  readonly privateKey: Uint8Array;
}

export function generateEd25519KeyPair(): Ed25519KeyPair {
  const { publicKey, privateKey } = generateKeyPairSync('ed25519');
  
  const pubExport = publicKey.export({ format: 'der', type: 'spki' });
  const privExport = privateKey.export({ format: 'der', type: 'pkcs8' });

  return {
    publicKey: pubExport instanceof Buffer ? new Uint8Array(pubExport) : new Uint8Array(Buffer.from(pubExport)),
    privateKey: privExport instanceof Buffer ? new Uint8Array(privExport) : new Uint8Array(Buffer.from(privExport)),
  };
}

export function signEd25519(privateKeyDer: Uint8Array, data: Uint8Array): Uint8Array {
  const key = createPrivateKey({
    key: Buffer.from(privateKeyDer),
    format: 'der',
    type: 'pkcs8',
  });

  return new Uint8Array(sign(null, data, key));
}

export function verifyEd25519(
  publicKey: Uint8Array,
  data: Uint8Array,
  signature: Uint8Array,
): boolean {
  // Accept a raw 32-byte Ed25519 public key or a full SPKI DER.
  const key =
    publicKey.length === 32
      ? createPublicKey({
          key: { kty: 'OKP', crv: 'Ed25519', x: Buffer.from(publicKey).toString('base64url') },
          format: 'jwk',
        })
      : createPublicKey({ key: Buffer.from(publicKey), format: 'der', type: 'spki' });

  return verify(null, data, key, Buffer.from(signature));
}

/** Extract the raw 32-byte Ed25519 public key from an SPKI DER export. */
export function rawPublicKeyFromSpki(publicKeySpki: Uint8Array): Uint8Array {
  if (publicKeySpki.length < 44) {
    throw new Error(`Ed25519 SPKI DER must be at least 44 bytes, got ${publicKeySpki.length}`);
  }
  // The Ed25519 SPKI DER wraps the 32-byte raw key as its final 32 bytes.
  return publicKeySpki.slice(-32);
}