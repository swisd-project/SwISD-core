// 1. Relative path: test/capacity.test.ts
// 2. Description: Unit tests for the elastic capacity allocation engine (storage/capacity.ts).
// 3. Expects: node:test runner; pure math only.
// 4. Provides: Coverage for calculateTargetReplicationFactor and selectHostPeers.
// 5. SPDX-License-Identifier: MPL-2.0
// 6. Copyright (c) 2026 Homahuki GmbH

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateTargetReplicationFactor,
  selectHostPeers,
  type SwarmCapacitySnapshot,
  type PeerStorageCapacity,
} from '../src/storage/capacity.js';

function peer(id: string, availableBytes: number): PeerStorageCapacity {
  return { peerId: id, availableBytes, totalBytes: availableBytes * 2, lastUpdated: 0 };
}

function snapshot(peers: Record<string, number>): SwarmCapacitySnapshot {
  const peerCapacities = new Map(Object.entries(peers).map(([id, bytes]) => [id, peer(id, bytes)]));
  const totalCapacityBytes = [...peerCapacities.values()].reduce((s, p) => s + p.totalBytes, 0);
  const usedCapacityBytes = totalCapacityBytes - [...peerCapacities.values()].reduce((s, p) => s + p.availableBytes, 0);
  return { totalCapacityBytes, usedCapacityBytes, peerCapacities };
}

describe('calculateTargetReplicationFactor', () => {
  it('refuses a non-positive or non-finite payload size', () => {
    const snap = snapshot({ 'pi-1': 1_000_000 });
    assert.throws(() => calculateTargetReplicationFactor(0, snap), /positive finite/);
    assert.throws(() => calculateTargetReplicationFactor(-1, snap), /positive finite/);
    assert.throws(() => calculateTargetReplicationFactor(Number.NaN, snap), /positive finite/);
  });

  it('refuses a non-integer replica floor', () => {
    const snap = snapshot({ 'pi-1': 1_000_000 });
    assert.throws(() => calculateTargetReplicationFactor(1000, snap, 2.5));
    assert.throws(() => calculateTargetReplicationFactor(1000, snap, 0));
  });

  it('returns the minimum replicas for a comfortably-sized swarm', () => {
    // 100 MB free, 10 MB payload, 3 replicas → ratio 3.33, no scale-up.
    const snap = snapshot({ 'pi-1': 60_000_000, 'pi-2': 40_000_000 });
    assert.equal(calculateTargetReplicationFactor(10_000_000, snap, 3), 3);
  });

  it('over-replicates when excess capacity is extreme (ratio > 5)', () => {
    // 600 MB free, 10 MB payload, 3 replicas → ratio 20 → min+2.
    const snap = snapshot({ 'pi-1': 400_000_000, 'pi-2': 200_000_000 });
    assert.equal(calculateTargetReplicationFactor(10_000_000, snap, 3), 5);
  });

  it('falls back to physical capacity when the swarm cannot hold minReplicas', () => {
    // 25 MB free, 10 MB payload, 3 replicas → only 2 fit → floor(25/10) = 2.
    const snap = snapshot({ 'pi-1': 20_000_000, 'pi-2': 5_000_000 });
    assert.equal(calculateTargetReplicationFactor(10_000_000, snap, 3), 2);
  });

  it('never returns fewer than 1 replica even when the swarm is nearly full', () => {
    // 4 MB free, 10 MB payload → floor(4/10) = 0 → clamped to 1.
    const snap = snapshot({ 'pi-1': 4_000_000 });
    assert.equal(calculateTargetReplicationFactor(10_000_000, snap, 3), 1);
  });

  it('returns 1 for a swarm with zero available bytes', () => {
    const snap = snapshot({ 'pi-1': 0 });
    assert.equal(calculateTargetReplicationFactor(1_000, snap, 3), 1);
  });
});

describe('selectHostPeers', () => {
  it('returns no peers for an invalid count', () => {
    const snap = snapshot({ 'pi-1': 1000 });
    assert.deepEqual(selectHostPeers(snap, 0), []);
    assert.deepEqual(selectHostPeers(snap, -1), []);
    assert.deepEqual(selectHostPeers(snap, 1.5), []);
  });

  it('sorts peers by available space, richest first', () => {
    const snap = snapshot({ 'pi-1': 1000, 'pi-2': 5000, 'pi-3': 3000 });
    assert.deepEqual(selectHostPeers(snap, 3), ['pi-2', 'pi-3', 'pi-1']);
  });

  it('slices to the requested count', () => {
    const snap = snapshot({ 'pi-1': 1000, 'pi-2': 5000, 'pi-3': 3000 });
    assert.deepEqual(selectHostPeers(snap, 2), ['pi-2', 'pi-3']);
  });

  it('excludes excluded peers', () => {
    const snap = snapshot({ 'pi-1': 1000, 'pi-2': 5000 });
    assert.deepEqual(selectHostPeers(snap, 5, new Set(['pi-2'])), ['pi-1']);
  });

  it('skips peers with no usable capacity', () => {
    const snap = snapshot({ 'pi-1': 0, 'pi-2': 2000, 'pi-3': Number.NaN });
    assert.deepEqual(selectHostPeers(snap, 5), ['pi-2']);
  });

  it('returns an empty swarm gracefully', () => {
    const snap = snapshot({});
    assert.deepEqual(selectHostPeers(snap, 3), []);
  });
});
