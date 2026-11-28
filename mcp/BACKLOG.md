<!--
- Path: 12_SwISD-collection/SwISD-core/mcp/BACKLOG.md
- Description: Work ledger for swisd-core — phases, tasks, state.
- Input: Owner tasks and completed work.
- Output: Open and done items with state markers.
- Provides: Task state. Never holds locked decisions (GOSPEL.md owns those).
-->

# SwISD-Core backlog

State markers (standard §3): `[ ]` open · `[~]` under development · `[x]` done and tested.

- Repo hygiene only: nothing open.
- Pushed to github.com/swisd-project/SwISD-Core.

## Swarm task I/O (shared)
- [ ] Shared stream helpers if needed (frame encode/decode primitives for core consumers); keep core free of task semantics
