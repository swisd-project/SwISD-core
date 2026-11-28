<!--
- Path: 12_SwISD-collection/SwISD-core/mcp/FILETREE.md
- Description: Target tree of swisd-core — the single owner of all paths and module boundaries.
- Input: The actual repository shape.
- Output: The tree as it should look.
- Provides: Paths, module boundaries, naming. Concepts and decisions live in GUIDE/GOSPEL.
-->

# SwISD-Core file tree

```
12_SwISD-collection/SwISD-core/
├── src/
│   ├── index.ts                 # barrel export
│   ├── errors.ts                # LedgerCorruptError + typed errors
│   ├── utils.ts                 # shared helpers
│   ├── types.ts                 # shared types
│   ├── config/                  # loader, schema, credentials
│   ├── crypto/                  # ed25519 (raw/DER), hex, argon2, hmac
│   ├── delivery/                # OTA: updater, installer, verifier, watchdog, heartbeat, identity, localSupervisor, mockReleaseGenerator
│   ├── provision/               # wifi portal: captiveDns, portal, wizardPage, apply, setupAgent
│   ├── models/                  # registry, manager, downloader, ingest, signing, framing, approval, intent, huggingface
│   ├── storage/                 # capacity
│   ├── performance/             # monitor, load
│   └── observability/           # snapshot, eventBus, schema
├── scripts/                     # install.sh (REPO=swisd-project/SwISD-Core), sign-release.ts — migrated from 03_Swisd
├── systemd/                     # *.service units — migrated from 03_Swisd
├── test/                        # node:test + tsx, one file per module
│   ├── ed25519.test.ts / ed25519-raw.test.ts
│   ├── errors.test.ts / framing.test.ts / argon2.test.ts / hex.test.ts
│   ├── hmac.test.ts / utils.test.ts / config-schema.test.ts
│   ├── snapshot.test.ts
├── dist/                        # tsc output (gitignored)
├── package.json                 # exports map per module; deps: @noble/hashes only
├── tsconfig.json
├── README.md
├── LICENSE                      # MPL-2.0
└── mcp/                         # this folder (docs, uncommitted)
```
