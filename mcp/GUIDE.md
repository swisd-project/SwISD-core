<!--
- Path: 12_SwISD-collection/SwISD-core/mcp/GUIDE.md
- Description: Architecture of swisd-core — stack, concepts, module conventions.
- Input: The codebase and GOSPEL.md (decisions).
- Output: Concepts, module layout, build/test recipes.
- Provides: The canonical architecture reference for swisd-core.
-->

# SwISD-Core guide

- Node 22+, strict ESM, TypeScript.
- Install: `npm install`. Build: `npm run build` (tsc → dist/). Test: `npm test` (`node --import tsx --test test/*.test.ts`).
- Runtime dep: `@noble/hashes` only. Dev: tsx, typescript, @types/node.
- Layout: `src/<module>/` with `index.ts` barrel per module. Modules: config, crypto, delivery, provision, models, storage, performance, observability. Shared: `errors.ts`, `utils.ts`, `types.ts`.
- New module: `src/<name>/index.ts` + add export to `src/index.ts` + add `./<name>` entries to package.json exports.
- New code needs a test in `test/` (node:test + tsx only).
- Dependency direction: core depends on nothing. Network and cockpit depend on core — never the reverse.
- Remote: github.com/swisd-project/SwISD-Core.
