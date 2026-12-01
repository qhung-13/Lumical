# CR-S03 intent and replay matrix

## Canonical identity and durable response

The `FinalizationIntent` primary key is `actorId, operation, keyDigest`. The operation is `FINALIZATION_CREATE`. Keys are opaque, exact and case-sensitive. They follow the Project creation convention for nonblank, well-formed, control-free values of at most 1024 UTF-8 bytes. Only digests are persisted. The key digest is independent of the session-signing secret, so session rekeying does not open a new intent namespace.

| Digest | SHA-256 input as UTF-8 JSON |
| --- | --- |
| Key | Array `["FINALIZATION_CREATE", "key/v1", actorId, exactKey]` |
| Request | Array `["FINALIZATION_CREATE", "request/v1", canonicalProjectId, expectedRevision, reviewedProjectVersion]` |

The request cannot include media facts, readiness or a client timestamp. Expected and reviewed revisions must be equal positive integers. The strong Project ETag parser is shared with existing Project mutations. The durable result is projected from immutable columns in the version referenced by the receipt. It contains `versionId`, `projectId`, `versionNumber`, `sourceProjectRevision`, `reviewedProjectVersion`, and the original ISO UTC `createdAt`. CR-S04 owns mapping to HTTP status, `Location`, and the response envelope.

## Decision ordering

| Condition under current authorization | Outcome |
| --- | --- |
| Invalid Origin or CSRF | Existing I02 refusal before lookup. |
| Expired, revoked, disabled or missing session | Existing I02 unauthenticated outcome before lookup. |
| Unknown or foreign Project, including an unrelated Admin | Safe `NOT_FOUND` before intent lookup. |
| Missing `If-Match` | `PRECONDITION_REQUIRED` for an owned Project. |
| Invalid Project ETag, key or body, or mismatched revisions | `VALIDATION_FAILED` before intent lookup. |
| Matching completed intent for its accessible owned historical version | Return original result, including after edit, archive or changed current readiness. |
| Existing accessible intent and changed valid request | `IDEMPOTENCY_CONFLICT`, including a different owned Project. |
| Known receipt whose bound version is inaccessible or mismatched | Safe `NOT_FOUND`. No capture is attempted. DG-03 policy-driven tombstones and exact public response remain **DECISION REQUIRED**. |
| Fresh key with stale revision | `VERSION_CONFLICT` and current Project revision. |
| Fresh key with current Archived Project | `INVALID_TRANSITION`. |
| Fresh current Working Project with verified stage evidence | CR-S02 captures and atomically binds its receipt. Under DG-01, different keys can allocate different version identities for the same revision. |
| Fresh current Working Project with unavailable evidence or invalid content | Existing CR-S02 failure. No durable outcome is bound. |

## Retry classification

| Failure | Handling |
| --- | --- |
| Prisma `P2034` or PostgreSQL `40001` / `40P01` in Prisma adapter metadata | Up to three whole authorized transaction attempts. |
| Prisma `P2002` specifically identifying `finalization_intents_pkey` | Restart the whole authorized transaction so it can see and compare the winning receipt. |
| Other uniqueness, FK, domain or content errors before capture returns | Propagate. |
| Connection or timeout codes recognized by the adapter | Surface safe unavailable. If the capture callback returned, first perform a single authorized receipt lookup. |
| Unclassified failure after callback returns | Perform the same single lookup because the commit outcome may be unknown. Propagate the original failure if no receipt is found. |
| Retry exhaustion | One authorized receipt lookup, then safe unavailable when there is no durable result. |

Reconciliation can use the standard I02 session activity update. It performs no Finalization writes. A subsequent caller repeats the original key, expected revision and reviewed revision to recover from a lost response.
