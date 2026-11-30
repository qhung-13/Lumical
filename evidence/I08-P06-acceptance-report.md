# I08-P06 — Preparation and readiness acceptance report

**Status: BLOCKED — the I08-P06 acceptance gate is not satisfied.**
Genuine preparation, source binding, owner reveal/fallback and every negative
path are demonstrated with a real adapter, a disposable PostgreSQL and the real
API. The integrated readiness gate, the V10 independent human reproduction and
real-device recognition are **not** met, so this report does not claim
acceptance, LEAD approval or Snapshot Ready.

- Environment/commit/toolchain: `evidence/I08-P06-acceptance-run.json`
  (`environment` block), base revision `d8d0ba76` (`test(preview): expect
  content readiness in preview response`) on
  `feature/I08-P06-readiness-acceptance-proof`.
- Machine-readable run: `evidence/I08-P06-acceptance-run.json`.
- Source/artifact gate: `evidence/I08-P06-V08-source-artifact-evidence.md`.
- Compatibility/license gate: `evidence/I08-P06-V12-compatibility.md`.
- Independent-human gate: `evidence/I08-P06-V10-reproduction-record.md`
  (**NOT EXECUTED**).
- Device gate: `evidence/I08-P06-device-evidence.md` (**NOT EXECUTED**).

## Method — what is real and what is substituted

| Layer | In this run |
| --- | --- |
| AR adapter | **Real** `MindARTargetCompiler` (`worker_threads`, MindAR 1.2.5 + TFJS 4.22.0 + Sharp 0.35.5), no fake compiler |
| Job pipeline | **Real** `AR_PREPARE` claim / lease / atomic publish / stale cancellation |
| Database | **Real** disposable PostgreSQL `postgres:17.11-bookworm`, tmpfs, migrations deployed from the repository |
| HTTP | **Real** Nest application (`AppModule` + `configureApp`) and the real controller/auth/CSRF/ETag paths |
| Readiness query | **Real** `PrismaReadinessRepository` + `projectReadiness` domain policy |
| Media bytes | **Substituted**: `MediaContent.fetch` returns the committed synthetic
  `spikes/ar/fixtures/targets/version-a.png`; no Cloudinary account exists in
  this environment. Nothing else about the media boundary is mocked. |
| Content | Synthetic only (fictional owner, image, message, project) |
| Device camera | **Not executed** — no supported mobile browser/HTTPS session here |
| V10 human reproduction | **Not executed** — requires a named human other than the implementer |

`MediaContent.fetch` is the only substituted provider boundary; the harness
asserts it was called exactly once for the genuine preparation.

## Reproduction (fresh clone)

```bash
pnpm install --frozen-lockfile
pnpm --dir backend test:readiness-acceptance     # builds and runs the harness
```

The harness itself provisions and destroys one labelled disposable PostgreSQL
container; no development database, volume or fixture is reused.

Regression commands run on the same revision:

```bash
pnpm --dir backend typecheck
pnpm --dir backend lint
pnpm --dir backend test
pnpm --dir frontend typecheck
pnpm --dir frontend lint
pnpm --dir frontend test
pnpm --dir frontend build
git diff --check
```

## Executed results (2026-11-30, synthetic data)

| Case | What it proves | Result |
| --- | --- | --- |
| P06-01 | Fresh setup: owner month write (v2) → `PUT /ar` (v3, PREPARING) → after-commit `AR_PREPARE` job → real compile → revision-pinned READY artifact; DB row, digests, reference and job state checked | PASS 12.5 s |
| P06-02 | Owner target + reveal and the authorized camera-free fallback resolve identical config/readable text, identical reveal bytes, and the exact compiled artifact bytes (plus a valid range request) | PASS 0.34 s |
| P06-03 | Anonymous 401, foreign owner 404, unknown project/target 404, stale revision 412, PREPARING/UNAVAILABLE serve no target but keep fallback, corrupt reference rejected `23514`, unverified provenance fails closed | PASS 0.27 s |
| P06-04 | Twelve empty Months preview at v1 with zero dates; zero Special Dates add no eligibility issue; genuine artifact yields `preparation: VERIFIED`; integrated readiness still not AR-ready (see below); trusted-evidence policy check only | PASS 0.04 s |
| P06-05 | Late compile finishing after a content edit → job `CANCELLED`/`AR_SOURCE_STALE`, no artifact row, config not READY, readiness `STALE`, public `arReady: false` | PASS 12.4 s |
| P06-06 | New AR write pins a second artifact at the new revision; prior reference/bytes/target unchanged; prior target no longer served; new artifact download verified by SHA-256 | PASS 12.3 s |
| V12 | License/notice/compatibility/runtime-cost gates recorded from the installed packages and the scanner runtime script | PASS <0.01 s |

Machine-readable summary: **7/7 PASS**, exit code 0.
Genuine artifact: 752,457 bytes,
source `sha256 = 7e48cd1f…258ea`, pixel digest `003a2953…d958`,
artifact `sha256 = c9a3a21c…3d3`.

## Requirement-by-requirement status

| Requirement | Evidence | Status |
| --- | --- | --- |
| Verify actual AR preparation against saved calendar source/render/region | P06-01: real compile of the saved primary Month image, `crop = null` requirement, compiler/transform identity and source digests in `adapter_metadata` | PASS |
| Reproduce source-to-target preparation independently | One documented command; harness creates owner/project/media/AR from scratch and recompiles. Human reproduction: V10 | Automated PASS, **human NOT EXECUTED** |
| Incomplete Project Preview | P06-04: twelve empty Months, zero dates, `previewReady: true`, `AR_SETUP_REQUIRED` only | PASS |
| Zero-Special-Date eligibility | P06-04: both the empty and the prepared Project have zero dates; no date/event code appears in AR or finalization issues; policy check reaches ready with trusted facts | PASS (policy); integrated AR blocked |
| Owner recognition and authorized fallback | P06-02: target-bound reveal equals camera-free fallback in config, text and bytes; both `private, no-store`; target bytes are the compiled artifact | PASS (API/bytes); **device recognition NOT EXECUTED** |
| Wrong-owner, stale, missing, unready failures | P06-03 | PASS |
| Source/artifact integrity | P06-01 + P06-03 + V08 file: full SHA-256 pinning, digest/reference constraint, immutable prior bytes, unverified provenance rejected | PASS |
| Late-job race conditions | P06-05: `CANCELLED`/`AR_SOURCE_STALE`, no promotion | PASS |
| V08 record | `I08-P06-V08-source-artifact-evidence.md` | PASS (reviewable) |
| V10 record | `I08-P06-V10-reproduction-record.md` | **NOT EXECUTED** |
| V12 record | `I08-P06-V12-compatibility.md` | PASS (reviewable) |
| Required dependency compatibility/license/runtime-cost gates | V12 case + file: MIT/Apache-2.0, license/notice shipping, local-only CPU, no paid SDK/service | PASS |
| Actual device/manual, real adapter, PostgreSQL and API evidence | Adapter/PostgreSQL/API executed; device/manual absent | **PARTIAL** |
| Record environment, commit, toolchain, independent reproduction result | `acceptance-run.json` environment block; MATCH/DIFFER pending V10 | **PARTIAL (no MATCH/DIFFER yet)** |
| Real adapter, PostgreSQL, API and device/manual evidence recorded | Same as above | **BLOCKED on device/manual** |
| VI/EN, theme, keyboard, accessibility regressions | Frontend suite (30 files / 370 tests) includes preferences/theme, identity language switch, dialog/controls keyboard and a11y-focused component tests; see `Regression results` | PASS (automated only) |
| LEAD review of V08/V10/V12 | This package is reviewable, but V10 is missing | **BLOCKED** |
| No mock-only or procedure-only result presented as genuine acceptance | This report explicitly separates automated adapter/DB/API proof from absent human/device proof | PASS (honesty gate) |

## Integrated readiness truth (why acceptance is still blocked)

With the **genuine** READY artifact, `PrismaReadinessRepository` returns
`proof.fallback: null`, `mappingReview: null` and `review: null`
(`backend/src/modules/calendar-projects/infrastructure/prisma-readiness.ts`).
Consequently the real owner query at revision 3 reports:

- `ar.preparation = VERIFIED` (real source/artifact verified),
- AR issues `AR_FALLBACK_UNVERIFIED`, `AR_MAPPING_REVIEW_REQUIRED`
  → public `AR_CONTENT_INVALID`, `AR_OWNER_CONFIRMATION_REQUIRED`,
- Finalization issues `FINALIZATION_AR_REQUIRED`,
  `FINALIZATION_REVIEW_REQUIRED` → public `AR_REQUIREMENTS_INCOMPLETE`,
  `PROJECT_REVIEW_REQUIRED`,
- `arReady: false`, `orderReady: false`.

Injecting those trusted facts into the reviewed policy object (snapshot-only,
**not** integrated acceptance) yields `arReady: true` and
`finalizationReady: true` with zero Special Dates — showing the domain policy
is not the blocker; the missing P02/P04/P05 evidence persistence is.

`GET /api/v1/projects/{id}/readiness` also still returns 404: the readiness
DTO/route decision is I08-P01 D1 and remains unapproved.

## Regression results

- Backend `tsc --noEmit`: pass.
- Backend ESLint: pass.
- Backend Jest: 33 suites / 501 tests pass.
- Frontend `tsc --noEmit`: pass.
- Frontend ESLint: pass.
- Frontend Vitest: 30 files / 370 tests pass (includes theme/preferences,
  VI/EN language switching, dialog/controls keyboard and a11y assertions).
- `git diff --check`: clean.
- **Not run:** Playwright E2E/visual suites (no browser binaries installed),
  real-device camera checks, manual screen-reader pass. These are not claimed.

## Blocking findings

1. **Trusted readiness evidence is not persisted.** No fallback binding,
   mapping acknowledgement or review record exists, so a real owner query can
   never return AR/Finalization Ready even with a genuine READY artifact.
2. **Readiness HTTP route is not approved/published** (I08-P01 D1), so there is
   no API-level readiness acceptance surface.
3. **V10 has no execution evidence.** A named human other than the implementer
   must run the fresh reproduction and record MATCH/DIFFER. Procedure text or
   this automated rerun does not count.
4. **T16/T17 device recognition has no execution evidence.** Deterministic API
   and compiler tests are not device camera proof.

## Required before I08-P06 can be accepted

- Implement and review the trusted readiness evidence adapters (verified
  fallback binding, mapping confirmation, version-bound review) and re-run this
  harness so the integrated API can reach AR/Finalization Ready.
- Obtain the LEAD contract decision for `GET /projects/{id}/readiness` and the
  owner reveal surface.
- Execute V10 with a named human ≠ MEMBER_3 and record commit/toolchain and
  MATCH/DIFFER in `I08-P06-V10-reproduction-record.md`.
- Execute T16/T17 on a supported mobile browser over HTTPS and record it in
  `I08-P06-device-evidence.md`.
- LEAD review of V08/V10/V12 before declaring Snapshot Ready.
