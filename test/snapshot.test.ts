/**
 * 1. Relative path: test/snapshot.test.ts
 * 2. Description: Unit tests for the SwarmSnapshot builder (observability/snapshot.ts).
 * 3. Expects: node:test runner.
 * 4. Provides: Source-assembly, event-bus wiring, and discriminator guarantees.
 * 5. SPDX-License-Identifier: MPL-2.0
 * 6. Copyright (c) 2026 Homahuki GmbH
 */

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { buildSwarmSnapshot } from '../src/observability/snapshot.js';
import { ObservabilityEventBus } from '../src/observability/eventBus.js';
import type { ObservabilitySource } from '../src/observability/schema.js';

function makeSource(): ObservabilitySource {
  return {
    getProcessInfo: () => ({ peerId: 'peer-1', version: '1.0.0' }),
    getNetworkInfo: () => ({}),
    getLoadInfo: () => ({}),
    getCrdtInfo: () => ({}),
    getTaskInfo: () => ({}),
    getDeliveryInfo: () => ({}),
    getPeerInfo: () => [],
  } as unknown as ObservabilitySource;
}

describe('buildSwarmSnapshot', () => {
  it('assembles every source section into one snapshot', () => {
    const source = makeSource();
    const bus = new ObservabilityEventBus(10);
    const snapshot = buildSwarmSnapshot(source, bus);

    assert.equal(snapshot.process.peerId, 'peer-1');
    assert.equal(snapshot.process.version, '1.0.0');
    assert.deepEqual(snapshot.network, {});
    assert.deepEqual(snapshot.load, {});
    assert.deepEqual(snapshot.crdt, {});
    assert.deepEqual(snapshot.tasks, {});
    assert.deepEqual(snapshot.delivery, {});
    assert.deepEqual(snapshot.peers, []);
    assert.equal(snapshot.source, 'live');
    assert.ok(snapshot.timestamp <= Date.now());
  });

  it('defaults the discriminator to live', () => {
    const snapshot = buildSwarmSnapshot(makeSource(), new ObservabilityEventBus(10));
    assert.equal(snapshot.source, 'live');
  });

  it('accepts an explicit replay discriminator', () => {
    const snapshot = buildSwarmSnapshot(makeSource(), new ObservabilityEventBus(10), 'replay');
    assert.equal(snapshot.source, 'replay');
  });

  it('carries recent bus events into the snapshot', () => {
    const bus = new ObservabilityEventBus(10);
    bus.publish({ topic: 'delivery', level: 'info', message: 'chunk sent' });
    const snapshot = buildSwarmSnapshot(makeSource(), bus);
    assert.equal(snapshot.recentEvents.length, 1);
    assert.equal(snapshot.recentEvents[0]!.message, 'chunk sent');
    assert.equal(snapshot.recentEvents[0]!.sequence, 1);
  });

  it('reads the source fresh on every call (no caching)', () => {
    const bus = new ObservabilityEventBus(10);
    let peerId = 'first';
    const source = {
      getProcessInfo: () => ({ peerId, version: '1.0.0' }),
      getNetworkInfo: () => ({}),
      getLoadInfo: () => ({}),
      getCrdtInfo: () => ({}),
      getTaskInfo: () => ({}),
      getDeliveryInfo: () => ({}),
      getPeerInfo: () => [],
    } as unknown as ObservabilitySource;

    const first = buildSwarmSnapshot(source, bus);
    peerId = 'second';
    const second = buildSwarmSnapshot(source, bus);
    assert.equal(first.process.peerId, 'first');
    assert.equal(second.process.peerId, 'second');
  });
});
