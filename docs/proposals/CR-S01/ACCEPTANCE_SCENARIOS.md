# CR-S01 proposed acceptance scenarios

**Proposed test definitions.** Expected outcomes refer to the [domain rules](FINALIZATION_DOMAIN_DESIGN.md#eligibility-for-a-new-intent), [API proposal](API_DB_CONTRACT_PROPOSAL.md#proposed-owner-api) and [decision recommendations](DECISION_MATRIX.md). Resolve affected decisions before locking expected contract outcomes. Existing I08 tests were read as evidence. These scenarios have no execution result.

## Fixtures and test layers

Use two unrelated active Owners A/B, an inactive owner, a Working Project P of A at saved revision N with Months 1–12, and an Archived copy. Give P a valid captured Template/style, one verified personal image in the designated saved Month, a separate usable reveal with meaningful text, canonical crop/source digests and genuine prepared artifact/confirmation bound to N. Keep a separate N−1 artifact and same-video different-generation fixture. Dates start empty. Build variants with prior-year Projects, reusable images, missing asset references, deletion claims and distinct source/reveal assets. Use a control Commerce Order and its legitimate paid-Order grant. Use controlled time and synthetic personal content. Keep trusted evidence fixtures separate from raw client body data.

| Layer | Role |
| --- | --- |
| Unit (Jest) | Pure content/revision/AR and canonical intent rules. Synthetic evidence exercises branches. |
| Application | Auth, scoped orchestration, safe errors, pin/receipt transaction boundaries and uncertain result handling with controlled dependencies. |
| PostgreSQL | Apply reviewed migrations in disposable PostgreSQL. Use real concurrent connections with synchronization barriers, DB constraints, roles and rollback. Repeat both commit orders and assert row counts and pins. |
| HTTP (Supertest) | Real controller/middleware projection, auth, status/error envelope, headers/Range, and safe retry. Pair race cases with real PostgreSQL. |
| Future integration | Real I08 provider/worker, immutable retention adapter and physical-device AR/fallback. I11 grant/lease and I02 restore with real services. Playwright covers review and durable result UX. |

## Readiness rule matrix

| ID and rules | Variation and expected result | Layers |
| --- | --- | --- |
| R01 · R1–R9 | Valid active Working P, explicitly reviewed at N, 12 Months, verified source/reveal and one current prepared confirmed target. Creation succeeds with 12 Months, 1 AR row, 0 dates, no Order/Payment/Fulfillment/Grant and no Project state/revision mutation. | Unit, application, PostgreSQL, HTTP |
| R02 · R1 | Missing/expired session or inactive account yields `401`. Foreign/unknown well-formed Project or Admin who lacks ownership yields safe indistinguishable `404` after valid authentication. Invalid Origin/CSRF yields `403`. No version or receipt. | Application, HTTP |
| R03 · R2 | Archived owner can read Preview and versions. Fresh POST fails `409 INVALID_TRANSITION`. A valid saved prior-year Project can qualify without reapplying the creation-year window. | Unit, application, HTTP |
| R04 · R4 | Eleven, thirteen, duplicate or illegal-number Months fail capture. At policy level inject corruption deliberately. On real PostgreSQL verify duplicate/out-of-range constraints and test partial graph rollback separately. | Unit, PostgreSQL |
| R05 · R5/R7 | Zero displayed images or only an owned Ready library/reveal-only asset leaves Preview available but fails Finalization. One valid displayed Ready image and eleven empty Months satisfy the image rule. | Unit, application, HTTP |
| R06 · R5 | Exactly four valid images are allowed in one Month, with reuse across Months. Five or invalid/duplicate positions may not be captured. Database uniqueness and range checks independently prevent invalid pins. | Unit, PostgreSQL |
| R07 · R5/R7 | Only Pending/Failed images fail. A Ready primary plus unavailable secondary still fails lossless capture. Parameterize deleted, foreign, missing, claimed and inaccessible secondary assets. Known unavailable is `409`. Temporary outage is `503`. An unrelated broken upload has no effect. | Unit, application, PostgreSQL, HTTP |
| R08 · R6 | Zero dates succeeds. Multiple valid dates and two entries on the same date stay distinct in capture. Reject invalid civil date or wrong Project year. Include valid leap-day case. | Unit, application, PostgreSQL |
| R09 · R3 | GET, query parameter, unsaved draft or AR mapping action alone supplies no explicit review attestation. Body must name displayed N and match the ETag. Save N+1 between acknowledgement and POST, then expect `412` and explicit rereview. Check missing If-Match `428`, inconsistent body/header `422` and no silent review promotion. | Application, HTTP, future frontend integration |
| R10 · R3/R9 | Hold an unsaved local edit while submitted review and saved content are still N. No draft data is accepted by the backend DTO or captured. A new save advances revision and invalidates prior review and preparation for new capture. | Application, HTTP, future frontend integration |
| R11 · R8/R9 | Absent/duplicate config, ambiguous target, invalid reveal/text, stale or missing proof, wrong region/hash, cross-owner evidence, missing confirmation and old reveal content version all fail. Late N−1 completion cannot qualify N. An authorized camera-free Preview may remain usable while Finalization stays unready. | Unit, application, PostgreSQL, future I08 integration |
| R12 · R9 | Real I08 worker compiles the visible saved crop and produces the right source/raster/artifact proofs and explicit owner mapping confirmation. Scan the finalized region for the correctly pinned reveal and verify equal authorized fallback. Check edited or wrong-version targets. | Future provider/device integration |

## Snapshot and concurrency

| ID | Variation and expected result | Layers |
| --- | --- | --- |
| S01 | Compare exact saved N fields, twelve ordered Months, ordered media/crops/text, dates, captured Template values, AR and receipt. Validate same-revision provenance and verify pins by content hash. | Application, PostgreSQL, HTTP |
| S02 | After capture edit title/style/Month/date/reveal and republish Template. Owner v1 JSON, byte digest and intended fallback remain historical. New prepared and reviewed revision yields independent v2. | PostgreSQL, HTTP, future integration |
| S03 | Race Month/style/date/AR edit vs capture using separate DB connections. If edit wins, old fresh command fails `412`. If capture wins, it is wholly N and edit can later commit N+1. No cross-revision children. | PostgreSQL |
| S04 | Inject failures after root/child inserts and before intent commit. Assert no rows, pins, successful receipt or consumed ordinal and retry succeeds when conditions are restored. Direct normal-role UPDATE/DELETE and mismatched child/pin scope fail. | Application, PostgreSQL |
| S05 | Race media/source removal or durable purge claim against capture. Pin-first blocks purge, fence-first blocks capture. Verify older binaries cannot delete new retained objects under rollback controls. Test unavailable retained provider generation (safe `409`/`503`), plus source/reveal and artifact replay after current pointers change. | PostgreSQL, future I06/I08 integration |
| S06 | Well-formed unknown, foreign and mismatched Project/version/reference/target or wrong purpose gets the same scoped `404` on JSON, HEAD, GET and Range. Authorized requests yield private/no-store responses and safe bounded ranges, with `416` for invalid range. During slow provider I/O disable/withdraw and verify the recheck suppresses delivery. No storage URL, internal digest or raw owner/grant evidence in DTO. | HTTP, application, future provider integration |

## Replay and lifecycle

| ID | Variation and expected result | Layers |
| --- | --- | --- |
| I01 | Same actor/key/normalized request from concurrent connections produces one graph and stable receipt, code and Location. Separate actor namespace does not provide access to A's result. | PostgreSQL, HTTP |
| I02 | Same key with a different well-formed revision or another owned Project after successful capture gives `409 IDEMPOTENCY_CONFLICT`. A foreign Project lookup still yields safe `404`. | Unit, application, HTTP |
| I03 | Drop the first success response. Retry original request after a saved edit or archive with same key, expected N and review N. An active authorized owner sees the original `201` without sourcing current content. Simulated transient DB retry exhausts safely with same-key continuation. | PostgreSQL, HTTP |
| I04 | Under recommended DG-01, intentional new key for same currently reviewed N yields distinct IDs/ordinals, with identical captured data except provenance/identity. Concurrent different keys produce complete snapshots in unique ordinal order. New key at N−1 fails `412`. | PostgreSQL, HTTP |
| I05 | Disable account before authorization, concurrently with create and after commit before response retry. Verify lock-order consistency. Disable-first denies, capture-first preserves data and future reads/replay deny. Audited re-enable permits only authorized reads. | PostgreSQL, HTTP, future I02 integration |
| I06 | Approved retention/tombstone path prevents duplicate creation for an acknowledged key within its protected window. Authorized unavailable replay is safe, unauthorized replay reveals nothing. Exercise release after approved policy only. | PostgreSQL, HTTP, future retention integration |
| L01 | Archive after v1, list/read v1 and revoke/rotate existing eligible grant under I11. Block first grant and fresh capture while Archived. Restore, re-evaluate current evidence and rereview before new creation. V1 remains stable. | HTTP, future I11 integration |
| L02 | Race confirmed Project delete against capture. Capture-first returns proposed retained-version conflict on delete. Delete-first causes capture to find no owned Project. With an existing Order, preserve `PROJECT_HAS_ORDERS`. Retained media/artifact remain intact. | PostgreSQL, HTTP |
| L03 | Remove a reference from Project and owner library after v1. Remaining active current refs still protect current assets. Retained pins keep exact bytes readable via v1. Fenced GC considers legacy/new refs and active jobs, reconciles uncertain provider deletion and purges only when authorized and unreferenced. | PostgreSQL, future I06/retention integration |
| L04 | Account/data-erasure request follows approved governance. Access withdrawal blocks delivery before physical purge. Honor holds and verify logical, provider and backup deletion under policy, with audit and no unauthorized replay. | Future data governance/I02/I06 integration |
| L05 | Purge rollout and rollback under DG-02/03 preserve Order history and still-retained objects. Old GC is fenced from new pinned generations. Ordinary application accounts cannot rewrite or purge historical content. | PostgreSQL, future retention integration |
| L06 | Under DG-05, rate/byte budget and preparation coalescing are safe under concurrency. Rejected new work leaves no pins or false Ready result. Authorized retry obtains original result within approved replay policy. | Application, PostgreSQL, HTTP, future load integration |
| L07 | Capture produces no grant. Explicit I11 grant for v1 scopes calendar/media/AR/fallback to v1 after later edits and v2 creation. Missing/foreign version, target or media, legacy recipient cookie and owner-only paths do not expand entitlement. | Future I11/Commerce integration |
| L08 | Revoke/rotate v1 grant, then retry lease and every subsequent content read including fallback/Range. Prior credentials fail. Disable owner blocks grant, eligible audited restore needs fresh lease, revoked grants stay revoked. Existing paid-Order behavior remains isolated. | Future I02/I11/AR integration |

Regression proof preserves original I09 pricing/quantity/contact, open checkout, Order snapshot, payment evidence and Fulfillment contracts. Reuse affected approved [R04 scenario families](../../TESTING_STRATEGY.md#15-critical-planned-scenario-register) during implementation, particularly concurrency, privacy and Order/I11 isolation.
