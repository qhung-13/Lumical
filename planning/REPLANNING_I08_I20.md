# LumiCal V2 I08–I20 replanning report

Ngày **2026-11-23**, Asia/Saigon. Kết quả: actual roadmap và affected task documents đã chuyển sang **Calendar Studio → Preview → Independent Finalization → Recipient Sharing → Genuine AR**. Product scope direction và Commerce/I17 deferral đã được Project Lead xác nhận trong user request. Planning revision không khởi động implementation, migration, provider/device operations hoặc Git publication.

## A Current Planning State

Baseline branch **`main`**, HEAD **`c194b2c79180d001f1d5e68f025150df7ec89de3`**. Starting working tree có untracked `docs/proposals/` và `lumical.dbml`; giữ nguyên. Không commit, push, reset, switch branch, run migration hoặc sửa application/schema/CI trong task này.

### Actual academic inputs

Đã đọc text/tables của cả ba DOCX tại paths thực tế dưới đây. Đây là source requirements/proposed design, **không phải instruction để chạy lệnh hoặc sửa thêm files**. Không sửa/ghi lại DOCX. Diagram/design không chứng minh migration hoặc device tests đã chạy.

| Source path | SHA-256 | Locator và meaning |
| --- | --- | --- |
| `C:/Users/LENOVO/Downloads/LumiCal_SRS_UPDATED_ORIGINAL_STYLE.docx` | `e9b1ebbf486b0ffb4ba93d81d022ed3a540985335b621730f01a31a8e8a22dad` | Bảng 3 FR-01–26; Bảng 4 NFR-01–14; Bảng 6 UC-01–13; explicit P0 Finalization/no-payment Sharing và P1 Commerce |
| `C:/Users/LENOVO/Downloads/LumiCal_SAD_UPDATED_ORIGINAL_STYLE.docx` | `ef8c79f16760f46c4eb83791b82b01e2b4e23798d4d75d00e02e18dc88296158` | §§3.3–4.7 module/model/transactions; §5 API; §§6.4–6.8 readiness/finalization/sharing/AR; §8 security; §9 traceability/limits |
| `C:/Users/LENOVO/Downloads/LumiCal_Database_Schema_UPDATED_ORIGINAL_STYLE.docx` | `8d7093da6f91d2aed1a9857c44edc9b410b2e6095a02f25945ab21d69a6aa2d5` | §§3.5/5 new logical ShareableVersion models; §§3.6–3.7 preserve Commerce schema P1; explicit logical additions chưa migrated |

Inspected current PRODUCT_SCOPE, BUSINESS_RULES, ARCHITECTURE, DATABASE, API_CONTRACT, TESTING_STRATEGY, DEV_WORKFLOW, ADR-001–005; every I00–I20 milestone's task/status/ownership/dependency/acceptance; relevant source/commit/evidence; available CR crosswalk/roadmap/implementation history; all nonempty cells of available WBS. No AGENTS.md found in workspace/inspected ancestors. No inference of remote CI/reviewer approval from Git merge alone.

### Current implementation evidence and acceptance limits

| Boundary | Verified repository/history observation | Acceptance limitation |
| --- | --- | --- |
| I00–I02 | Existing implementation/migration/session/security evidence in unchanged milestone files; files say IN_REVIEW, some technical checks recorded | Old manual/common-gate/independent reviews remain; do not reset or newly close them |
| I03 | [R1 boundary/handoff](../spikes/ar/I03-acceptance-boundary-revision.md): SELECT WITH CONDITIONS — MindAR direction; V01–V12 transferred across gates | Coordinated/independent/LEAD closeout not recorded there; physical/device/privacy/manual reproduction not proved by prototype |
| I04 | Merged Template/Admin implementations in Git, [acceptance closure](../evidence/I04-acceptance-closure.md) records tests and open review/manual zoom limitations | Current planning TODO is stale relative to implementation; final acceptance not inferred |
| I05 | Merged Project/lifecycle and invariant work (`1a3a094`, `5194460`); [hardening verification](../evidence/I05-Hardening-Final-Verification.md) records results and manual/contract limits | Evidence distinguishes command failures/workarounds/untested manual; not fresh test results |
| I06 | `88dac8f` merge P07, `4f3ec44` genuine Cloudinary proof, `a1fdea5` cleanup/pinning implementation; [P07 evidence](../evidence/I06-P07-media-acceptance.md) has observed provider/DB outcomes | Recorded historical provider evidence, no provider rerun in this task; new version pins still absent |
| I07 | `f3a3c9f` P01; `9d7a127` P02; `150bd0c` P03; `de498c6` P04; `0f71de1` P05; `d91f223` P06; `a133ce8` PR #60 P07 (`2b35a98` tests); `bd7626f` PR #61 (`986002e` recovery/concurrency fixes) are merged | I07 milestone file still TODO/unchecked. Full required acceptance/reviewer/manual closeout **UNVERIFIED**, not “unimplemented” and not automatically DONE |
| I08+ | Current replan is documentation; new Snapshot model/Finalization work defined separately | No implementation/provider/device/migration/CI result introduced or claimed |

### Planning conflicts resolved and preserved technical debt

R04 placed original I09 Order → I10 Payment before I11 Sharing, required I13/P1 joins in Account/UX/final acceptance, and treated genuine sandbox settlement as Core. Those **planning** dependencies are removed by confirmed scope direction. Original Commerce work stays P1 with full requirements/acceptance; I17 P1 unscheduled, I18 P2 optional. I02 Account Status and I04 Admin Templates remain P0.

Historical CR files in `docs/proposals/CR-LUMICAL-01/` remain unchanged local work. Their “PROPOSED / scope approval required” statements are design history, superseded for current product direction by this request. Technical DTO/DDL/retention/security decisions still require review. SAD legacy entity/INV/API tables retain some Order wording beside new independent-version text; recorded here for technical reconciliation, not silently fixed in academic originals.

## B Updated Roadmap

See the complete table in [actual ROADMAP §3](../docs/ROADMAP.md#3-milestones), including exact owner/dependencies/gates/status for every affected item. [Planning index](README.md#full-revised-ixx-ownership-matrix) is the assignment entry point. All revised P0 items remain TODO, Commerce/I17 DEFERRED, I18 OPTIONAL/DEFERRED. No completion claim introduced.

| Ixx | Scope | Priority | Owner | Hard dependencies | Acceptance Gate | Status |
| --- | --- | --- | --- | --- | --- | --- |
| I08 | Preview/readiness/real calendar target preparation | P0 | MEMBER_3 | I07; I03 | G08 bound target + owner preview + independent prep evidence | TODO |
| Original I09 | Order Snapshot & Checkout | P1 | LEAD | I08; I01; I02, when re-admitted | Original atomic Order/price/replay gate | DEFERRED |
| I09-R2 | Independent immutable Calendar Version | P0 | LEAD | I08; I01; I02; I05; I06; reviewed contracts | GS Snapshot Ready for Sharing; no I11/I12 dependency | TODO |
| I10 | PayPal Sandbox | P1 | LEAD | Original I09 | Original genuine verified settlement | DEFERRED |
| I11 | Recipient version Sharing/fallback | P0 | MEMBER_3 | I09-R2; I06; I02; I08 | G11 version-only grant/privacy/revoke/rotate/suspend | TODO |
| I12 | Genuine AR Signature Experience | P0 | MEMBER_3 | I03; I08; I11 | G12 actual device/target/reveal/lifecycle/history | TODO |
| I13 | Admin Order/demo Fulfillment | P1 | MEMBER_4 | Original I09; I10 | Original paid audited transition/inspection | DEFERRED |
| I14 | Projects/Versions/Grants; commercial history separately | P0 / P1 split | MEMBER_2 | P0 I05; I09-R2; I11; I02 | G14 own-only retained content/lifecycle/cache | TODO Core; P03/P04 DEFERRED |
| I15 | Core VI/EN/Light-Dark | P0 | MEMBER_4 | I12; I14; I02; I04 | G15 complete Core locale/theme/contrast | TODO |
| I16 | Core accessibility/responsive | P0 | MEMBER_4 | I15; I12; I14 | G16 keyboard/manual assistive/320px/200%/camera alternatives | TODO |
| I17 | Recovery/notifications | P1 | MEMBER_4 | I16/I14; applicable event producers when re-admitted | Original reset/dedupe gate | DEFERRED |
| I18 | Stretch scope | P2 | LEAD | Stable P0/controlled P1/specific extension admission | Optional separate regression/admission | DEFERRED / OPTIONAL |
| I19 | Final integrated Core E2E/security | P0 | MEMBER_4 | I12; I14; I15; I16 | G19 actual full Core evidence, no Sandbox gate | TODO |
| I20 | Academic documentation/demo/presentation | P0 | MEMBER_4 | I19 | G20 7-part narrative + independent clean reproduction | TODO |

## C Revised Task Breakdown

Complete per-task records: [81-row task crosswalk](TASK_CROSSWALK_R2.md), consisting of **74 old tasks** with explicit KEEP/MODIFY/DEFER and **7 new tasks**. Original task bodies/statuses/owners retained in [byte-for-byte R04 history](history/R04-before-I08-I20-replanning/README.md); deferred track files also retain original full plan. No I09-Pxx repurposed, no I21.

| Old/new tasks | Current disposition |
| --- | --- |
| I08-P01–P06 | MODIFY readiness/review/handoff for Finalization; keep Preview/preparation/owner recognition, V08/V10/V12 |
| I09-P01–P07 | DEFER original Commerce intact; no completion transfer to new snapshot |
| CR-S01 | NEW / LEAD: readiness/API/DB/lifecycle contract and decision gates |
| CR-S02 | NEW / LEAD: additive capture/model/pins, bounded I05 deletion and I06 cleanup protection |
| CR-S03 | NEW / LEAD: durable intent/replay/concurrency, no checkout slot |
| CR-S04 | NEW / MEMBER_4: owner list/read/scoped content APIs, Identity integration boundary with LEAD |
| CR-S05 | NEW / MEMBER_2: reviewed revision → Finalize → durable result UI |
| CR-S06 | NEW / MEMBER_3: standalone Snapshot Ready/history/races/I02-I05-I06 regression; independent evidence support MEMBER_4 |
| I10-P01–P07 | DEFER genuine Sandbox work/acceptance intact |
| I11-P01–P06 | MODIFY subject to independent version, preserve generation/secret/session/privacy/fallback security |
| I12-P01–P06 | MODIFY historical subject; genuine image recognition/camera/privacy/device requirements remain |
| I13-P01–P06 | DEFER audited Commerce operation/inspection intact |
| I14-P01/P02/P05 | MODIFY Project/version/privacy integration; old owners preserved |
| I14-P03/P04 | DEFER commercial history/resume/reorder; no unrelated reassignment |
| I14-R2-P01 | NEW / MEMBER_2: Finalized Version owner access/list/detail and active/revoked grants |
| I15-P01–P05 | MODIFY Core coverage; P04 Admin Templates/Account Status P0, Commerce portion DEFER P1 |
| I16-P01–P05 | MODIFY Core common gate including Sharing/AR; Commerce portions DEFER P1 |
| I17-P01–P06 | DEFER P1, original identity/requirements retained |
| I18-P01–P03 | KEEP P2 optional/deferred admission |
| I19-P01–P07 | MODIFY integrated Core scenario; Commerce-specific portions DEFER, existing DB regression preserved |
| I20-P01–P05 | MODIFY Core evidence/story/traceability; Commerce-specific walkthrough/evidence P1 |

New owners follow original I09 task lineage and are explicit new planning assignments; prior CR did not itself constitute signed assignment of every child. **All old task owners/reviewers and milestone supporting membership preserved.** No author attribution or reviewer sign-off fabricated. Each active milestone/task contains objective/exclusions/dependencies/deliverables/API-DB impact/testing/measurable acceptance/risks/DoD.

## D Dependency Graph

The complete Mermaid DAG lives in [ROADMAP §4](../docs/ROADMAP.md#4-dependency-overview) and [planning index](README.md#dependency-overview). The essential Core joins are:

```mermaid
flowchart TD
  I07["I07 accepted Studio"] --> I08["I08 Preview and real prepared target"]
  I03["I03 reviewed AR decision"] --> I08
  I08 --> S["I09-R2 Snapshot Ready for Sharing"]
  S --> I11["I11 Recipient Sharing and fallback"]
  I11 --> I12["I12 Genuine supported-device AR"]
  I03 --> I12
  I08 --> I12
  S --> I14["I14 Core account views"]
  I11 --> I14
  I12 --> I15["I15 Core VI EN and theme"]
  I14 --> I15
  I15 --> I16["I16 Core accessibility"]
  I12 --> I19["I19 Final Integrated Acceptance"]
  I14 --> I19
  I16 --> I19
  I19 --> I20["I20 Academic handoff"]
```

Principal logical path **I07 → I08 → I09-R2 → I11 → I12 → I19 → I20**. I14/I15/I16 are required final joins; quantitative critical path/durations/float = **UNKNOWN**. Snapshot standalone acceptance has no Sharing/AR predecessor, so no circular acceptance gate. Original I09/I10/I13/P1/P2 have no path into Core completion. Parallel work preparation/integration rules are detailed in ROADMAP §5; they do not assume one owner works multiple queues simultaneously.

## E WBS Alignment

**No workbook edited.** Requested `LumiCal_WBS_CR01_CORRECTED.xlsx` was not located. Available `LumiCal_WBS_Revised.xlsx` is inspected historical input with 35 package IDs, 3 visible sheets, zero formulas/external links in that file. [Exact correction specification](WBS_UPDATE_SPEC_R2.md) gives source and proposed active-sheet cell addresses, six deferred Commerce packages, split 14.1, independent snapshot rows/crosswalk, 7-week/freeze/dependency changes and preservation/validation instructions.

Keep WBS IDs **10.1, 10.2, 11.1, 13.1, 13.2, 14.2** as P1 deferred; keep original sheets/owners/status provenance and any corrected-workbook formulas/features. External `CR-SNAPSHOT` + S01–S06 preserve new work without inventing numeric academic identity. Submitted workbook/DOCX originals unchanged. Workbook application is an outstanding artifact limitation, not a reason to leave real Markdown roadmap unmodified.

Available hours/remaining effort/device slots/review throughput/actual dates = **UNKNOWN**. Seven-week target/end-week-six freeze is not newly certified feasible. New capture/retention/status/AR effort must be estimated; removed Commerce package count is not saved person-hours. MEMBER_3 and LEAD/independent evidence queues remain capacity risks.

## F Planning Files Modified

Current modified tracked files, paths relative to repository root `D:/Project/Lumical`:

```text
docs/ROADMAP.md
docs/README.md
planning/README.md
planning/I08-preview-and-readiness-and-target-preparation.md
planning/I09-order-snapshot-and-checkout.md
planning/I10-paypal-sandbox-payment.md
planning/I11-recipient-sharing-and-fallback.md
planning/I12-ar-signature-experience.md
planning/I13-admin-orders-demo-fulfillment.md
planning/I14-account-views.md
planning/I15-vi-en-theme-hardening.md
planning/I16-accessibility-responsive-hardening.md
planning/I17-p1-recovery-notifications.md
planning/I18-p2-stretch-optional.md
planning/I19-final-e2e-security-demo-hardening.md
planning/I20-final-documentation-presentation.md
```

New planning files:

```text
planning/I09-R2-independent-finalization.md
planning/TASK_CROSSWALK_R2.md
planning/REQUIREMENTS_TRACEABILITY_R2.md
planning/WBS_UPDATE_SPEC_R2.md
planning/REPLANNING_I08_I20.md
planning/VALIDATION_R2.md
planning/history/R04-before-I08-I20-replanning/README.md
planning/history/R04-before-I08-I20-replanning/planning-index.md
planning/history/R04-before-I08-I20-replanning/ROADMAP.md
planning/history/R04-before-I08-I20-replanning/I08-preview-and-readiness-and-target-preparation.md
planning/history/R04-before-I08-I20-replanning/I09-order-snapshot-and-checkout.md
planning/history/R04-before-I08-I20-replanning/I10-paypal-sandbox-payment.md
planning/history/R04-before-I08-I20-replanning/I11-recipient-sharing-and-fallback.md
planning/history/R04-before-I08-I20-replanning/I12-ar-signature-experience.md
planning/history/R04-before-I08-I20-replanning/I13-admin-orders-demo-fulfillment.md
planning/history/R04-before-I08-I20-replanning/I14-account-views.md
planning/history/R04-before-I08-I20-replanning/I15-vi-en-theme-hardening.md
planning/history/R04-before-I08-I20-replanning/I16-accessibility-responsive-hardening.md
planning/history/R04-before-I08-I20-replanning/I17-p1-recovery-notifications.md
planning/history/R04-before-I08-I20-replanning/I18-p2-stretch-optional.md
planning/history/R04-before-I08-I20-replanning/I19-final-e2e-security-demo-hardening.md
planning/history/R04-before-I08-I20-replanning/I20-final-documentation-presentation.md
```

Actual final diff statistics/check results: [validation record](VALIDATION_R2.md). Untracked pre-existing `docs/proposals/` and `lumical.dbml` remain outside task changes. Authoring/extracted-input/check helpers under ignored `.cache/replanning/` are not deliverables or application changes. `docs/README.md` receives only a planning-navigation/applicability addendum; technical authority contents remain intact for coordinated follow-up.

## G Technical Integration Risks

### Verified existing implementation coupling

| Boundary | Actual source/contract observation | Future bounded adaptation / owner / gate |
| --- | --- | --- |
| I02 Identity | [prisma-identity-repository](../backend/src/modules/identity/infrastructure/prisma-identity-repository.ts) suspends `recipientShare` via Order owner; restoration checks Order settlement | CR-S04 design + I11-P01/06 integration, LEAD security ownership. Include new version grants, active-account reads, explicit audited eligible restoration, session revocation; never revive revoked credentials. Acceptance before new grant delivery. Keep old Order behavior. |
| I05 Project lifecycle | [prisma-project](../backend/src/modules/calendar-projects/infrastructure/prisma-project.ts) history check queries Orders; deletion removes current AR artifacts/children | CR-S02/06 + I14-P02, LEAD. Protect retained versions/media/source/artifact and serialize delete/capture before any snapshot writer; update advisory eligibility and atomic DELETE checks. Archive/restore existing-grant semantics retained; exact physical deletion policy DG-02. |
| I06 Media cleanup | [prisma-media-cleanup](../backend/src/modules/media/infrastructure/prisma-media-cleanup.ts) counts current Month/AR references, `orderMediaReference`, jobs; request/scan/claim/purge coordinate asset | CR-S02/06, LEAD + MEMBER_3. Add new version/reveal/source/artifact pins at every cleanup decision, compatible forward DB protections, race with physical purge; no old migration edit, no rollback to old GC. Owner-library removal must not destroy historical bytes. |
| I07 Studio | Existing root revision Month/Date/AR authoring and `/ar/config` reopening contracts | I08-P01 and CR-S01/02/03 preserve write coordination/expected revision and current DTOs; reviewed source render must match all image/layout/crop edits. New work is integration, not I07 redo. |
| I08 / I12 AR | I03 R1 V08/V09/V10/V12 and conditional provider direction; genuine product/device/privacy acceptance still open | I08 binds actual calendar image/region, render/source/artifact hashes and immutable identity; CR-S02/06 captures pins, I12-P06 integrates historical V09. All V01–V12 kept with original owners/layers; independent execution required. |

### Technical contract follow-up inventory

This planning task **does not edit** the technical authorities below. Confirmed scope change is already reflected in delivery planning; implementers need the smallest coordinated contract revision before affected code, not another product-scope approval loop.

| File / exact section or identifier | Required subsequent technical alignment | Owner / planned admission |
| --- | --- | --- |
| PRODUCT_SCOPE §§6–9,13–15,22–25; capability C09/C10/C12/C13/C14 | New Core journey/Finalization and P1 Commerce; keep Admin Template/Account Status P0, I17 P1 deferral | LEAD coordinates scope document-control update under confirmed direction, CR-S01 |
| BUSINESS_RULES BR-PRJ-004–007, BR-MED-003/005/006, BR-RDY-003/004, BR-SHR-001/003/005, BR-AR-001/002/005, BR-PRV lifecycle; INV-04/05/12/14 | Separate Finalization readiness/version ownership/retention/share lifecycle from Order/payment; preserve original Commerce invariants and new variants separately | LEAD + Identity/Media reviewers, CR-S01/02 and I11-P01 |
| ARCHITECTURE §§7,10–17,24/26 | Add CalendarVersions orchestration/ports, new scope/generation, snapshot/pin/transaction boundaries, no Payment→Core Sharing | LEAD, CR-S01/02/04 |
| DATABASE §§5–16,23–24,26/28 | Add relational version children/new grants/leases + immutability/ownership/cleanup restrictions; retain old Commerce tables, reviewed forward DDL | LEAD with MEMBER_3, CR-S02 |
| API_CONTRACT §§11–17 | Finalization POST/read/list/scoped owner bytes; preview/readiness fields, deletion eligibility/history; version Share routes; new recipient subject/status restoration and error/replay/secret contracts | LEAD/MEMBER_4 + MEMBER_2/MEMBER_3 consumer review, I08-P01/CR-S01/04/I11-P01 |
| TESTING_STRATEGY §§7,9–10,13,15–17 | New Core E2E and 53-ID applicability; V09 new snapshot before integrated I12; preserve payment acceptance as P1 and existing schema regression | MEMBER_4 + LEAD/MEMBER_3, I19-P01 design alongside features |
| DEV_WORKFLOW §§1,8–11,21–22 | Reference confirmed scope revision, reviewed additive migration/contract change gates, Core vs P1 DoD evidence | LEAD, before affected implementation |
| ADR-001/002/003 context/consequences; ADR-004 applicability; ADR-005 version binding/consequences + R1 V09 mapping | Keep accepted separation/PostgreSQL/session/provider boundaries; new version subject and P1 Payment applicability; recorded coordinated amendment, preserve history | LEAD/independent reviewer; before dependent runtime/schema use |
| I03 R1 V09 handoff references to I09-P02/P07 | Original reference remains Commerce history; Core persistence duty maps to CR-S02/CR-S06, then I12-P06 integrated V09. V08/V10/V12 stay I08, V01–07/V11 stay I12 | LEAD + MEMBER_3/MEMBER_4, CR-S01 and I12-P01 |

### Release/retention safety

Expand additive schema and cleanup/delete/status protections before enabling new writers/grants; provider/compiler network calls outside DB locks. Atomic capture/replay uses consistent Project root coordination and scoped references. Concurrent Month edits/media removal/purge/delete/account disable must either produce intact authorized capture or reject safely. Never create dummy Order or settlement for access. Rollback retains versions/pins, disables unsafe entrypoints and keeps compatible cleanup; physical historical purge needs separate settled retention policy, not revoke alone. Revoke blocks later requests; bytes already downloaded cannot be recalled.

## H Decisions Remaining

These are unresolved **technical/lifecycle** decisions with owner/output, not a repeated product direction approval request. They block only affected implementation until reviewed; planning itself is complete.

| Gate | Unresolved decision | Settled constraints / required output | Owner / before |
| --- | --- | --- | --- |
| DG-01 | Different intents on the same saved Project revision: one reusable version vs multiple version identities | Same actor/key/request must return one durable version; new edited revision yields independent V2; no Commerce open-slot transplant. Choose uniqueness/index/error semantics and bounded retry/lock order in design record | LEAD + independent DB/API reviewer, CR-S01 before S02/S03 |
| DG-02 | Exact Project deletion/retained-version lifecycle: restrict deletion while retained vs allowed logical removal; purge/restore eligibility | Must preserve all still-required versions/media/source/artifact and Order history; Archived read-only, no new Finalize/first grant, existing grant revoke/rotate allowed. Choose DTO/409 vocabulary and referential/coordination strategy; do not silently invent hard-delete permission | LEAD + I05/Media reviewers, CR-S01/02 before writer/delete changes |
| DG-03 | Version/media/source/artifact retention duration, assessment-date/institution policy, purge authority and unavailable outcomes | Revoke does not mean purge; protected refs survive Project edits and library removal; no cascade history loss. R04 30-day post-assessment default must be reconciled, actual assessment date/exception UNKNOWN | LEAD + MEMBER_3, before participant media/retention rollout |
| DG-04 | New recipient lease/credential replay TTLs, idempotent secret recovery, revoke/rotate preconditions; explicit account restore transaction behavior | Separate opaque HttpOnly lease + digest/generation, no secrets in logs/storage/read DTOs; disabled denies every read; only eligible grants restore after audited checks, revoked never resurrect. Existing 24h technical defaults are design starting points, not silently adopted new business expiry | LEAD + MEMBER_3/MEMBER_4, I11 contract before grant/lease writes |
| DG-05 | Finalization rate/resource quotas, concurrent preparation bounds, retained artifact storage budget | Abuse controls must preserve privacy/no false Ready; no invented numeric quota or task effort. Choose response/retry/resource limits, operational evidence and cleanup safeguards | LEAD + MEMBER_3, I08/CR-S01 before public writer admission |
| DG-06 | I03 conditional decision closeout, concrete source-render/region transform/canonicalization contract, supported device/browser matrix and scan evaluation protocol | Genuine calendar-image recognition mandatory; candidate match not authorization; same-content fallback and zero mandatory AR SDK/runtime charge conditions retained; no fabricated thresholds/results. Record actual build/source/artifact hashes, attempts/environment/privacy/manual/independent evidence | MEMBER_3 implementation, MEMBER_4 independent evidence, LEAD review; I08 preparation and I12 acceptance respectively |

Physical naming/index/permission mechanisms and proposed endpoints/DTO compatibility are CR-S01/S02/S04 review deliverables. Seven-week effort/capacity/freeze feasibility remains UNKNOWN until team estimates; no business rule is weakened to fit schedule. Missing corrected WBS is an artifact availability limitation; exact supplied-layout specification is delivered separately.

## I Next Implementation Task

First, record/locate required **I07 acceptance** and inherited I03 conditional decision/handoff review without modifying I00–I07 milestone definitions or redoing their implementation. Git proves P01–P07 and later fixes merged; it does not prove final human/manual gate acceptance. Do not run new implementation under a false READY claim.

After that gate, start **I08-P01 — Derived readiness policies and query contract**, **LEAD** primary; independent teammate and affected MEMBER_2/MEMBER_3 review. Concrete first PR: coordinated technical contract slice for preview/readiness/source provenance, old Order-ready vs new Finalization-ready applicability, current saved revision/review binding, 12 Months/0–4 images/zero dates/≥1 Ready image/one genuine target and consistent safe issue vocabulary. Preserve I07 Month/Date/AR config authoring APIs. Deliver reviewed DTO/policy examples and decisions, then implementation tests alongside the feature; no migration/provider/device operation just to close a planning ticket.

Then I08-P02 preparation and I08-P03 Preview can overlap on reviewed contracts; CR-S01 schema/API/lifecycle design can prepare in parallel. New snapshot writer still waits for genuine I08 acceptance and new retention/delete protections. No scope confirmation needed for this path.

**PLANNING UPDATED — IMPLEMENTATION NOT STARTED**
