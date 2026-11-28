// 1. Relative path: src/main.ts
// 2. Description: Node runtime entrypoint — the always-on app loop behind swisd-app.service.
// 3. Expects: SWISD_DELIVERY_ROOT / SWISD_STATE_DIR from the unit, Node 22+.
// 4. Provides: A signal-aware process that keeps the delivery heartbeat alive and never exits on its own.
// 5. SPDX-License-Identifier: MPL-2.0
// 6. Copyright (c) 2026 Homahuki GmbH

import { readFileSync } from 'node:fs';
import { hostname } from 'node:os';
import { HeartbeatWriter } from './delivery/heartbeat.js';

const deliveryRoot = process.env['SWISD_DELIVERY_ROOT'] ?? '/opt/swisd';
const peerId = process.env['SWISD_PEER_ID'] ?? hostname();

function readVersion(): string {
  try {
    const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf-8')) as { version?: string };
    return pkg.version ?? '0.0.0';
  } catch {
    return '0.0.0';
  }
}

async function main(): Promise<void> {
  const heartbeat = new HeartbeatWriter({
    deliveryRoot,
    peerId,
    version: readVersion(),
    intervalMs: 5000,
  });

  await heartbeat.ensureStateDir();
  heartbeat.start();

  // HeartbeatWriter's timer is unref'd by design; this ref'd tick keeps the process alive
  // and re-asserts liveness once a minute.
  const keepAlive = setInterval(() => {
    void heartbeat.writeOnce();
  }, 60_000);

  const shutdown = (signal: string): void => {
    heartbeat.stop();
    clearInterval(keepAlive);
    console.log(`[swisd] ${signal} received, heartbeat stopped, exiting cleanly`);
    process.exitCode = 0;
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));

  console.log(`[swisd] node runtime up — peer=${peerId} version=${readVersion()} root=${deliveryRoot}`);
}

void main();
