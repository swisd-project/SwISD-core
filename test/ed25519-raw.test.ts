/**
 * 1. Relative path: test/ed25519-raw.test.ts
 * 2. Description: Unit tests for raw-key Ed25519 interoperability (crypto/ed25519.ts).
 * 3. Expects: node:test runner.
 * 4. Provides: Raw 32-byte keys interop with SPKI/PKCS8 DER keys for sign/verify.
 * 5. SPDX-License-Identifier: MPL-2.0
 * 6. Copyright (c) 2026 Homahuki GmbH
 */

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  generateEd25519KeyPair,
  rawPublicKeyFromSpki,
  signEd25519,
  verifyEd25519,
} from '../src/crypto/ed25519.js';

describe('rawPublicKeyFromSpki', () => {
  it('extracts the raw 32-byte key from an SPKI keypair', () => {
    const kp = generateEd25519KeyPair();
    const raw = rawPublicKeyFromSpki(kp.publicKey);
    assert.equal(raw.length, 32);
    assert.deepEqual([...raw], [...kp.publicKey.slice(-32)]);
  });

  it('rejects a non-SPKI-length input', () => {
    assert.throws(() => rawPublicKeyFromSpki(new Uint8Array(32)), /44 bytes/);
  });
});

describe('raw-key sign/verify interop', () => {
  it('verifies a signature made from a DER private key against the raw public key', () => {
    const kp = generateEd25519KeyPair();
    const raw = rawPublicKeyFromSpki(kp.publicKey);
    const data = new TextEncoder().encode('ledger payload');
    const sig = signEd25519(kp.privateKey, data);
    assert.equal(verifyEd25519(raw, data, sig), true);
  });

  it('rejects a signature from a different raw key', () => {
    const kp = generateEd25519KeyPair();
    const raw = rawPublicKeyFromSpki(kp.publicKey);
    const other = generateEd25519KeyPair();
    const data = new TextEncoder().encode('ledger payload');
    const sig = signEd25519(other.privateKey, data);
    assert.equal(verifyEd25519(raw, data, sig), false);
  });
});
