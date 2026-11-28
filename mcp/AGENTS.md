<!--
- Path: 12_SwISD-collection/SwISD-core/mcp/AGENTS.md
- Description: Binder and entry point for the swisd-core domain — document map, workflow, conflict and update policy per project-standard.md.
- Input: The four supporting documents in this folder, project-standard.md (workspace root), the codebase.
- Output: Orientation for any agent working in this domain.
- Provides: The map and rules of engagement. Definitions, paths, decisions, and tasks live in the supporting documents.
-->

# AGENTS.md — SwISD-Core domain binder

## 1. Purpose and scope

Governs `SwISD-core`: the SwISD base library (config, crypto, delivery OTA, provision, models, storage, performance, observability). Does not govern `SwISD-network` or `SwISD-cockpit` (no cross-domain content without owner instruction), the workspace standard, or other `03_Code` folders.

## 2. Project goal

SwISD-Core is the dependency-free base of the SwISD stack: Node 22+, strict ESM, TypeScript, `@noble/hashes` as the only runtime dep. What it is not: a network layer, a UI, a place for task semantics.

## 3. Document map

| File | Domain | Read when |
| --- | --- | --- |
| `GOSPEL.md` | Locked decisions (D-numbered); canonical home of the SwISD-wide shared laws | Always first, before any action. |
| `GUIDE.md` | Architecture: stack, layout, module conventions | Before adding or changing modules. |
| `FILETREE.md` | Target tree: paths, module boundaries, naming | Before creating/moving files; diff after large changes. |
| `BACKLOG.md` | Work: phases, tasks, state | Before starting any task; record state while working. |
| `README.md` | Human-facing repo readme | On demand only. |

## 4. AI workflow

1. Analyze the prompt; identify the affected documents.
2. Binder first; read GOSPEL, then only the relevant documents.
3. Generate; flag conflicts; point instead of copy.

## 5. Do's and Don'ts

- Do: state changes only after owner confirmation (standard §5.3). Don't: restate a law that lives in GOSPEL — point to it.
- Do: put paths in FILETREE only. Don't: hardcode paths in GOSPEL or GUIDE.
- Do: new code ships with a node:test + tsx test (GOSPEL D-004). Don't: add test dependencies.

## 6. Conflict resolution

Each document is the expert authority of its domain. Conflicts are flagged to the owner; the owner decides; no autonomous resolution.

## 7. Document update policy

After a major change, the agent proposes an update to the relevant document; the owner approves. Minor edits happen on explicit task.

## 8. Glossary pointers

| Term | Canonical location |
| --- | --- |
| Ledger key format | GOSPEL D-001 |
| Ledger integrity law | GOSPEL D-002 |
| Dependency direction | GOSPEL D-003 |
| Test harness | GOSPEL D-004 |
| Module layout | GUIDE "Layout"; paths in FILETREE |

## 9. Pending reminders

- Shared SwISD laws live here (GOSPEL D-001…D-005); `SwISD-network` and `SwISD-cockpit` point at them. If a law changes, update here and check the two pointers.
- Swarm task I/O open items — BACKLOG.
