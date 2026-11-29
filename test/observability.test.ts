// 1. Relative path: test/observability.test.ts
// 2. Description: Unit tests for the observability plane — event bus ring semantics and snapshot building.
// 3. Expects: node:test runner; no external services.
// 4. Provides: Coverage for ObservabilityEventBus (publish, ring bound, since) and buildSwarmSnapshot.
// 5. SPDX-License-Identifier: MPL-2.0
// 6. Copyright (c) 2026 Homahuki GmbH

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { ObservabilityEventBus } from '../src/observability/eventBus.js';
import { buildSwarmSnapshot } from '../src/observability/snapshot.js';
import type { ObservabilityEventInput, ObservabilitySource } from '../src/observability/schema.js';

function eventInput(overrides: Partial<ObservabilityEventInput> = {}): ObservabilityEventInput {
  return {
    topic: 'network',
    level: 'info',
    message: 'test event',
    ...overrides,
  };
}

describe('ObservabilityEventBus', () => {
  it('refuses a non-positive capacity', () => {
    assert.throws(() => new ObservabilityEventBus(0), /capacity must be a positive integer/);
    assert.throws(() => new ObservabilityEventBus(-5), /capacity must be a positive integer/);
    assert.throws(() => new ObservabilityEventBus(1.5), /capacity must be a positive integer/);
  });

  it('assigns a monotonic sequence and timestamp to each event', () => {
    const bus = new ObservabilityEventBus(10);
    const first = bus.publish(eventInput({ message: 'one' }));
    const second = bus.publish(eventInput({ message: 'two' }));

    assert.equal(first.sequence, 1);
    assert.equal(second.sequence, 2);
    assert.ok(first.timestamp <= second.timestamp);
    assert.equal(first.message, 'one');
    assert.equal(first.topic, 'network');
    assert.equal(first.level, 'info');
    assert.deepEqual(first.details, {});
  });

  it('carries structured details through', () => {
    const bus = new ObservabilityEventBus(10);
    const event = bus.publish(eventInput({ details: { peerId: 'pi-1', bytes: 42 } }));
    assert.deepEqual(event.details, { peerId: 'pi-1', bytes: 42 });
  });

  it('bounds the ring to capacity, dropping the oldest events', () => {
    const bus = new ObservabilityEventBus(3);
    for (let i = 1; i <= 5; i++) bus.publish(eventInput({ message: `e${i}` }));

    const recent = bus.recent(10);
    assert.equal(recent.length, 3);
    assert.deepEqual(recent.map((e) => e.message), ['e3', 'e4', 'e5']);
    // Sequences survive ring eviction — they are the durable order.
    assert.deepEqual(recent.map((e) => e.sequence), [3, 4, 5]);
  });

  it('recent() clamps nonsensical limits to the default', () => {
    const bus = new ObservabilityEventBus(5);
    bus.publish(eventInput());
    assert.equal(bus.recent(0).length, 1);
    assert.equal(bus.recent(-1).length, 1);
    assert.equal(bus.recent(Number.NaN).length, 1);
  });

  it('since() returns only events after the given sequence', () => {
    const bus = new ObservabilityEventBus(10);
    for (let i = 1; i <= 5; i++) bus.publish(eventInput());

    assert.deepEqual(bus.since(0).map((e) => e.sequence), [1, 2, 3, 4, 5]);
    assert.deepEqual(bus.since(3).map((e) => e.sequence), [4, 5]);
    assert.deepEqual(bus.since(5), []);
    assert.deepEqual(bus.since(999), []);
    // limit clamps the window
    assert.deepEqual(bus.since(0, 2).map((e) => e.sequence), [1, 2]);
  });
});

describe('buildSwarmSnapshot', () => {
  it('assembles a full snapshot from the source and event bus', () => {
    const bus = new ObservabilityEventBus(10);
    bus.publish(eventInput({ topic: 'system' }));

    const source = {
      getProcessInfo: () => ({ pid: 1234, uptimeMs: 1000, nodeVersion: 'v22.0.0' }),
      getNetworkInfo: () => ({ connectedPeers: 2, listenAddresses: [] }),
      getLoadInfo: () => ({ loadScore: 0.5, backpressure: 'idle' }),
      getCrdtInfo: () => ({ roots: {}, pendingOps: 0 }),
      getTaskInfo: () => ({ active: 0, completed: 0, failed: 0 }),
      getDeliveryInfo: () => ({ updates: 0, rollbacks: 0 }),
      getPeerInfo: () => [],
    } as unknown as ObservabilitySource;

    const snapshot = buildSwarmSnapshot(source, bus);
    assert.equal(snapshot.source, 'live');
    assert.deepEqual(snapshot.recentEvents, bus.recent());
    assert.equal(snapshot.recentEvents.length, 1);
    assert.ok(snapshot.timestamp > 0);
    assert.deepEqual(snapshot.process, { pid: 1234, uptimeMs: 1000, nodeVersion: 'v22.0.0' });
  });

  it('marks replay snapshots with the replay discriminator', () => {
    const bus = new ObservabilityEventBus(10);
    const source = {
      getProcessInfo: () => ({}),
      getNetworkInfo: () => ({}),
      getLoadInfo: () => ({}),
      getCrdtInfo: () => ({}),
      getTaskInfo: () => ({}),
      getDeliveryInfo: () => ({}),
      getPeerInfo: () => [],
    } as unknown as ObservabilitySource;

    const snapshot = buildSwarmSnapshot(source, bus, 'replay');
    assert.equal(snapshot.source, 'replay');
  });
});
