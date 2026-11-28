<!--
- Path: 12_SwISD-collection/SwISD-core/mcp/GOSPEL.md
- Description: Locked decisions (D-numbered) and environment law for swisd-core.
- Input: Owner decisions and the codebase.
- Output: D-numbered law for swisd-core; the canonical home of the SwISD-wide shared laws.
- Provides: The law for this domain, and the shared SwISD laws pointed at by SwISD-network and SwISD-cockpit.
-->

# SwISD-Core gospel

Locked decisions — stated once here; other SwISD domains point here (standard §3: pointer, never a copy).

- **D-001 — Ledger key format:** Ed25519 keys in ledgers are raw 32-byte hex — `0x` + 64 hex digits. DER is for signing internals only.
- **D-002 — Ledger integrity:** ownership-ledger fields = signed payload only (`keystonePublicKey`/`signature` excluded from the hash). Trust decisions are keystone-signed events, never memory-only. Corrupt ledger / tampered line = hard error — never silent truncation. Strict parsers throw `LedgerCorruptError` with surgical messages.
- **D-003 — Dependency direction:** core depends on nothing, ever. network → core; cockpit → network. Never the reverse.
- **D-004 — Test harness:** node:test + tsx only. Zero new test dependencies.
- **D-005 — READMEs dry:** no fluff.
- **D-006 — Ops skin lives in core:** deployment/installation is core's job — `scripts/install.sh` + `scripts/sign-release.ts` + `systemd/*.service` units. Repo pointer in install.sh: `swisd-project/SwISD-Core`. Migrated from the 03_Swisd monolith (2026-11). Scenario/replay engine: dropped by owner decision — do not migrate, do not rebuild.

Environment

- Node 22+, strict ESM, TypeScript. Install `npm install`, build `npm run build`, test `npm test`.
- Remote: github.com/swisd-project/SwISD-Core.
- Tooling, paths, layout: GUIDE.md and FILETREE.md own them; this file does not.
