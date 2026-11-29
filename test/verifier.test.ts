// 1. Relative path: test/verifier.test.ts
// 2. Description: Unit tests for the release artifact verifier (delivery/verifier.ts).
// 3. Expects: node:test runner; a temp directory and Ed25519 keys from swisd-core crypto.
// 4. Provides: Coverage for checksum verification, signature verification, and failure paths.
// 5. SPDX-License-Identifier: MPL-2.0
// 6. Copyright (c) 2026 Homahuki GmbH

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { verifyReleaseArtifact } from '../src/delivery/verifier.js';
import { generateEd25519KeyPair, signEd25519 } from '../src/crypto/index.js';

async function makeReleaseDir(): Promise<string> {
  return mkdtemp(join(tmpdir(), 'swisd-verifier-'));
}

async function writeRelease(
  dir: string,
  artifact: Buffer,
  options: { sha256?: string; sign?: (data: Uint8Array) => Uint8Array } = {},
): Promise<{ artifactPath: string; sha256Path: string; sigPath: string }> {
  const artifactPath = join(dir, 'app.bin');
  const sha256Path = join(dir, 'app.bin.sha256');
  const sigPath = join(dir, 'app.bin.sig');

  await writeFile(artifactPath, artifact);
  const checksum = options.sha256 ?? createHash('sha256').update(artifact).digest('hex');
  await writeFile(sha256Path, checksum + '\n');
  const signature = options.sign?.(artifact) ?? new Uint8Array(64);
  await writeFile(sigPath, signature);

  return { artifactPath, sha256Path, sigPath };
}

describe('verifyReleaseArtifact', () => {
  it('accepts an artifact with a matching checksum and valid signature', async () => {
    const dir = await makeReleaseDir();
    try {
      const { publicKey, privateKey } = generateEd25519KeyPair();
      const artifact = Buffer.from('swisd release payload');
      const files = await writeRelease(dir, artifact, { sign: (data) => signEd25519(privateKey, data) });

      const result = await verifyReleaseArtifact(files.artifactPath, files.sha256Path, files.sigPath, publicKey);
      assert.deepEqual(result, { isValid: true });
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });

  it('rejects a checksum mismatch', async () => {
    const dir = await makeReleaseDir();
    try {
      const { publicKey, privateKey } = generateEd25519KeyPair();
      const artifact = Buffer.from('swisd release payload');
      const files = await writeRelease(dir, artifact, {
        sha256: 'deadbeef'.repeat(8),
        sign: (data) => signEd25519(privateKey, data),
      });

      const result = await verifyReleaseArtifact(files.artifactPath, files.sha256Path, files.sigPath, publicKey);
      assert.equal(result.isValid, false);
      assert.match(result.error!, /SHA-256 mismatch/);
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });

  it('rejects a garbage signature', async () => {
    const dir = await makeReleaseDir();
    try {
      const { publicKey } = generateEd25519KeyPair();
      const artifact = Buffer.from('swisd release payload');
      const files = await writeRelease(dir, artifact); // default: 64 zero bytes, no real signature

      const result = await verifyReleaseArtifact(files.artifactPath, files.sha256Path, files.sigPath, publicKey);
      assert.equal(result.isValid, false);
      assert.match(result.error!, /signature verification failed/);
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });

  it('rejects a signature from a different key', async () => {
    const dir = await makeReleaseDir();
    try {
      const { publicKey } = generateEd25519KeyPair();
      const { privateKey: otherKey } = generateEd25519KeyPair();
      const artifact = Buffer.from('swisd release payload');
      const files = await writeRelease(dir, artifact, { sign: (data) => signEd25519(otherKey, data) });

      const result = await verifyReleaseArtifact(files.artifactPath, files.sha256Path, files.sigPath, publicKey);
      assert.equal(result.isValid, false);
      assert.match(result.error!, /signature verification failed/);
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });

  it('throws DeliveryArtifactError on a missing artifact file', async () => {
    const dir = await makeReleaseDir();
    try {
      const { publicKey } = generateEd25519KeyPair();
      await assert.rejects(
        verifyReleaseArtifact(
          join(dir, 'does-not-exist.bin'),
          join(dir, 'does-not-exist.sha256'),
          join(dir, 'does-not-exist.sig'),
          publicKey,
        ),
        (err: Error) => {
          assert.match(err.message, /Failed to read or verify release artifact files/);
          return true;
        },
      );
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });
});
