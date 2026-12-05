# CR-S03 concurrency test report

## Environment and method

Windows, Node `24.21.0`, pnpm `11.22.0`, Prisma `7.10.0` and disposable PostgreSQL from `postgres:17.11-bookworm`. The CR-S02 runner owns each isolated container and applies the project's migrations with the migration role. CR-S03 runs through the actual Nest Calendar Projects, Identity and database providers. Requests exercise real sessions, scoped owner lookups and Serializable transactions. The test supplies synthetic server-side retained media evidence. No shared database or real media provider is used.

The normal order is account → session → owned Project → intent/owned history lookup → CR-S02 AR and ordered media locks → graph, pins and receipt → commit. The app reuses the same transaction context from Identity through capture. When a race requires a restart, the previous transaction ends before the next active-account check. PostgreSQL `pg_blocking_pids` verifies the contender is waiting before the fixture releases the winning transaction. Challengers start outside the winner's async transaction context. [Application ordering](CR-S03-intent-and-replay-matrix.md) · [Test runner](../backend/test/database/finalization-intent-cases.mjs)

## Observed PostgreSQL results

| Case | Result |
| --- | --- |
| Same actor, Project, revision and key | Both simultaneous callers returned the identical six-field receipt. One root, one receipt, twelve Months, one AR snapshot, one ordinal and the expected pins committed. |
| Different keys at one revision | Simultaneous commands committed distinct UUIDs and ordinals 1 and 2. Both captured revision 1. |
| Same actor/key across different owned Projects | The winning Project kept the only receipt and the contender returned `IDEMPOTENCY_CONFLICT`. A separate direct write exercised the real intent primary-key violation and verified targeted classification and full rollback. |
| Edit against capture | Edit-first forced a Serializable restart, then stale creation failed with the current revision. Capture-first committed saved revision 1. The later edit advanced to 2 and old replay returned the original result. |
| Archive and delete | Archive-first denied creation. Capture-first allowed archive and preserved replay. Delete-first produced safe `NOT_FOUND`. Capture-first preserved history, refused deletion and allowed replay. |
| Account and Project authorization | Disable-first denied capture. Capture-first preserved history and subsequent replay was denied. Expired sessions, missing Origin/CSRF, unrelated users and Admins were denied. A different actor could independently use the same raw key on their own Project. |
| Rollback | Injected failure after root, after children, after pins, before receipt and after receipt. Each left every graph, pin, receipt and allocator count at zero. A healthy same-key retry allocated 1. |
| Media fences | The existing CR-S02 harness proved both pin/fence race orders. The CR-S03 command preserved a pinned asset after detaching it, and rejected a forged conflicting fixture representing a committed cleanup fence even with staged facts. Without staged evidence, fresh capture also failed closed. |
| Deadlock and recovery | PostgreSQL reported zero deadlocks during normal race cases. A test-only advisory-lock cycle then forced a real deadlock. One transaction aborted and the newly authorized retry completed at ordinal 1. |
| Lost response and uncertain commit | Discarded a committed response, edited and archived the Project, and recovered the original version. A simulated lost commit acknowledgement happened after a real commit and was reconciled by a newly authorized receipt lookup. Both cases retained one graph and receipt. |
| Commerce | CR-S02 pre-change Order snapshot fixture survived migration by row equality. CR-S03 left CheckoutIntent, Order, OrderCalendarVersion, PaymentAttempt, Fulfillment and recipient Share table counts unchanged. |

## Validation commands

| Status | Working directory and exact command | Result |
| --- | --- | --- |
| PASS | `backend` · `pnpm.cmd typecheck` | Prisma generation and TypeScript checks passed. |
| PASS | `backend` · `pnpm.cmd build` | Backend generated and built successfully. |
| PASS | Worktree root · `pnpm.cmd --dir backend lint` | ESLint passed. |
| PASS | Worktree root · `pnpm.cmd --dir backend db:validate` | Existing Prisma schema validated. |
| PASS | `backend` · `node --experimental-vm-modules node_modules/jest/bin/jest.js --runInBand create-finalization.spec prisma-finalization-capture.spec` | 2 suites, 38 tests. |
| PASS | `backend` · `node --experimental-vm-modules node_modules/jest/bin/jest.js --runInBand` | 38 suites, 568 tests. |
| PASS | `backend` · `node --test scripts/media-privacy-gates.test.mjs` | 4 tests. |
| PASS | Worktree root · `pnpm.cmd --dir backend test:e2e --runInBand` | 7 existing Supertest regression tests. |
| PASS | Worktree root · `pnpm.cmd contract:check` | Published OpenAPI and generated client match. |
| PASS | `backend` · `node scripts/test-finalization-capture.mjs` | Combined CR-S02 and CR-S03 suites, with all ten CR-S03 proof groups passing. |
| PASS | Worktree root · `pnpm.cmd --dir backend test:db` | All ten database scripts completed, covering migrations, Commerce checkout uniqueness, I02, I04, I05, I07, I08, I06 upload and cleanup, and the combined CR-S02/CR-S03 proof. |

Two early focused runs failed in the test harness. The cross-Project race originally required one specific Prisma error, although PostgreSQL could resolve it before that unique insert. The expired-session fixture originally put the expiry before creation and hit the database binding check. Both fixtures were corrected, and the final focused run passed. The pg driver emitted a query concurrency deprecation warning while the suite ran. The suite used the locked repository driver versions.

Public Finalization HTTP, hosted deployment, production writer/provider acceptance, and named human review were outside this local execution.
