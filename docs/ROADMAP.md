# LumiCal — Execution Roadmap

Active planning revision **2026-11-23 (Asia/Saigon)**. Project Lead xác nhận Core MVP: **Calendar Studio → Preview → Independent Finalization → Recipient Sharing → Genuine AR**. Commerce/I17 P1 và optional P2 được giữ backlog. Không implementation, schema/migration, provider/device execution hoặc commit trong task planning này.

## 1. Completed planning baseline

R00–R04 là historical planning baseline; không reset acceptance/completion của I00–I07. [R04 original roadmap](../planning/history/R04-before-I08-I20-replanning/ROADMAP.md) được lưu byte-for-byte. Latest agreed SRS/SAD/Database DOCX và current Project Lead direction thay dependency `Order → Payment → Sharing → AR` bằng `Independent Finalized Version → Sharing → AR` **cho planning từ I08**. Đây là intentional scope revision, không accidental inconsistency.

Technical authority Markdown/ADR vẫn chứa R04 paid-Order contracts và cần coordinated follow-up trước affected implementation. [Reconciliation and decision register](../planning/REPLANNING_I08_I20.md) phân biệt confirmed product direction, proposed API/DDL và unresolved technical/lifecycle decisions; không xin lại scope approval. [Older CR proposal](proposals/CR-LUMICAL-01/ROADMAP_PROPOSAL.md) là supporting history, không còn scope-approval blocker cho current planning.

Current repo evidence: branch `main`, HEAD `c194b2c79180d001f1d5e68f025150df7ec89de3`. I07 P07 merge PR #60 và recovery/concurrency fix merge PR #61 hiện có trong Git; manual/common-gate/independent acceptance không được suy từ merge. [Evidence status](../planning/REPLANNING_I08_I20.md#a-current-planning-state).

## 2. Execution principles

I00–I07 implementation/source/schema/applied migrations và milestone files giữ nguyên. New bounded Identity/Project deletion/Media retention adaptations nằm ở CR-S02/S04 và I11, không redo I02/I05/I06. Exactly 12 Months; 0–4 displayed images/tháng; zero Special Dates valid; Finalize cần ít nhất một Ready personal image toàn lịch, current reviewed saved revision và một genuine prepared target/reveal từ actual calendar image/region. AR readiness không đồng nghĩa Order/Payment readiness.

Snapshot là insert/read immutable capture, no Order/Payment/Grant tự tạo; Working Project tiếp tục edit. V1 grants không chuyển sang V2. Revoke/rotate/disable chặn subsequent reads, kể cả target/media/fallback GET/HEAD/Range. Same-content camera-free fallback không thay genuine recognition acceptance. Existing Admin Templates (I04) và Account Status (I02) giữ P0.

## 3. Milestones

### Preserved I00–I07 definitions

Các row dưới giữ nguyên literal definitions/dependencies/deliverables/acceptance/non-goals từ pre-revision ROADMAP; old Order wording trong preservation boundary là lịch sử cần adaptation ở future plan, không current I08+ entitlement. Không reset statuses trong các milestone documents.

| Milestone | Goal and scope | Dependencies | Deliverables | Acceptance gate | Explicit non-goals |
| --- | --- | --- | --- | --- | --- |
| **I00 Repository / Project Foundation** | Establish new separate Next.js frontend + NestJS backend workspace, typed API/build/config and shared DS foundation | R04 accepted | New repo/app skeletons, pinned supported versions/lockfile, documented env examples, CI, safe same-origin dev setup, VI/EN/theme shells | Both apps build/typecheck/lint; public/form/dialog/Admin DS slice passes common gate; no secrets or frontend DB import | Behavior outside approved authority, feature implementation, production deploy |
| **I01 Database Foundation** | Initialize PostgreSQL/Prisma and reviewed initial P0 model/constraint migrations | I00 | Empty-DB history, disposable test DB, synthetic seeds and transaction abstraction | Blank/upgrade migration tests, exact-money/FK/unique protections and least-privilege roles | SQLite, schema push, production dump/baseline |
| **I02 Identity & Sessions** | Register/login/logout, opaque durable sessions, Origin/CSRF, disable/re-enable audit | I01 | Identity API/UX and ownership principal checks | Session expiry/logout/disable, unique email, cross-actor rejection and cookie tests | Recovery/email verification/OAuth/account self-delete |
| **I03 Early AR Technology Spike** | Establish early recognition/preparation/provider feasibility and a conditional direction before downstream integration | I00; I02 optional for authenticated spike harness | Prepared-target prototype, observed recognition, version-scoped reveal/fallback, evidence/risk inventory, reviewed conditional decision and reproducible handoff | Reviewed feasibility evidence and SELECT WITH CONDITIONS; V01–V12 assigned to I08/I09/I12; independent/LEAD approval and inherited gates. Device/product tests are not falsely marked passed | Production scanner, product-device certification, advanced effects, participant media, global target lookup |
| **I04 Template Catalog + Admin Templates** | Active discovery, complete revisions/presets/USD price and Admin availability | I01, I02 | Public/admin typed API and UI, synthetic catalog | Inactive new Project blocked; published baseline immutable; Admin audit | Discounts, Template hard delete, marketplace |
| **I05 Calendar Project / Twelve Months** | Private Working/Archived ownership and exact year/month foundation | I02, I04 | Project create/read/edit/archive/restore/delete eligibility, twelve-Month persistence and list | Exactly twelve, owner isolation, captured Template survival, expected-version checks | Transfer ownership, freeze-on-order state, free-form editor |
| **I06 Private Media Pipeline** | Backend-authorized Cloudinary adapter intake/finalization, scoped delivery and retention | I02, I01; Project attachment follows I05 | Media port/adapter, Pending/Ready states, private stream proxy, immutable keys/pinning tests | Actual private originals/derivatives denied anonymously; verified limits, duplicate finalize and no public private-media URLs | Public upload library, arbitrary remote fetch, storage-dependent business rules |
| **I07 Studio Personalization** | Edit all Months, image/message, optional personal dates and one owner AR configuration | I05, I06, I03 selected approach | Guided forms/tools, media attachment, leap-date/event editing and AR authoring | All twelve editable; same photo reuse allowed; date optional; image/video/audio alternative and owned media checks | Twelve unique uploads requirement, holidays, event media, multi-target/advanced AR |

### Revised I08–I20 delivery baseline

| Ixx | Scope | Priority | Owner | Hard dependencies | Acceptance Gate | Status |
| --- | --- | --- | --- | --- | --- | --- |
| [I08](../planning/I08-preview-and-readiness-and-target-preparation.md) | Calendar Preview, Readiness & AR Preparation | P0 | MEMBER_3 | I07; I03 | G08: incomplete + zero-date Preview, bound real target và owner fallback; V08/V10/V12 | TODO |
| [I09](../planning/I09-order-snapshot-and-checkout.md) | Order Snapshot & Checkout | P1 | LEAD | I08; I01; I02 | P1: atomic fixed Order, exact USD/idempotency và retained pins | DEFERRED |
| [I09-R2](../planning/I09-R2-independent-finalization.md) | Independent Calendar Version Finalization | P0 | LEAD | I08; I01; I02; I05; I06 | GS: standalone 12-month immutable capture/pins/replay và I02/I05/I06 compatibility | TODO |
| [I10](../planning/I10-paypal-sandbox-payment.md) | PayPal Sandbox | P1 | LEAD | original I09 | P1: genuine backend-verified Sandbox, unique settlement/recovery | DEFERRED |
| [I11](../planning/I11-recipient-sharing-and-fallback.md) | Recipient Sharing & Fallback | P0 | MEMBER_3 | I09-R2; I06; I02; I08 | G11: no-payment version grant, private projection, revoke/rotate/suspend | TODO |
| [I12](../planning/I12-ar-signature-experience.md) | AR Signature Experience | P0 | MEMBER_3 | I03; I08; I11 | G12: actual supported-device recognition, scoped reveal/fallback/history | TODO |
| [I13](../planning/I13-admin-orders-demo-fulfillment.md) | Admin Orders / Demo Fulfillment | P1 | MEMBER_4 | original I09; I10 | P1: audited legal transitions after verified settlement | DEFERRED |
| [I14](../planning/I14-account-views.md) | Account Views | P0 Core / P1 Commerce | MEMBER_2 | I05; I09-R2; I11; I02 | G14: own Projects/Versions/Grants, history/cache/lifecycle isolation | TODO |
| [I15](../planning/I15-vi-en-theme-hardening.md) | VI/EN and Theme Hardening | P0 | MEMBER_4 | I12; I14; I02; I04 | G15: all Core states VI/EN × Light/Dark, no semantic change | TODO |
| [I16](../planning/I16-accessibility-responsive-hardening.md) | Accessibility & Responsive Hardening | P0 | MEMBER_4 | I15; I12; I14 | G16: keyboard/manual assistive checks, 320px/200%, AR alternatives | TODO |
| [I17](../planning/I17-p1-recovery-notifications.md) | Recovery & Notifications | P1 | MEMBER_4 | I16; I14; applicable event producers for notification slice | P1: single-use recovery/reset and deduplicated notices | DEFERRED |
| [I18](../planning/I18-p2-stretch-optional.md) | Optional Stretch Scope | P2 | LEAD | Stable P0, controlled P1, specific optional admission | P2: specific extension admission and isolated regression | DEFERRED / OPTIONAL |
| [I19](../planning/I19-final-e2e-security-demo-hardening.md) | Final Integration, Security & E2E Hardening | P0 | MEMBER_4 | I12; I14; I15; I16 | G19: integrated Core security/history/AR/E2E/NFR acceptance | TODO |
| [I20](../planning/I20-final-documentation-presentation.md) | Documentation, Demo & Presentation | P0 | MEMBER_4 | I19 | G20: 7-part academic evidence, clean reproduction, actual review | TODO |

Original I09-P01–P07 vẫn là Commerce P1; **I09-R2** là separately traceable workstream, new **CR-S01–CR-S06** theo existing CR crosswalk. Không reuse old I09-Pxx, không I21. I14-P03/P04 commercial history/resume giữ P1; new I14-R2-P01 dành Versions/Grants. Partial Commerce work trong I15/I16/I19/I20 cũng deferred có explicit task traceability.

Mọi revised P0 milestone có scope/exclusions, preserved owner/reviewer/support, hard/soft dependencies, Pxx/subtasks, deliverables/API/DB impact, tests, measurable acceptance, risks và DoD tại linked file. [Full task dispositions](../planning/TASK_CROSSWALK_R2.md), [FR/NFR/UC coverage](../planning/REQUIREMENTS_TRACEABILITY_R2.md).

## 4. Dependency overview

```mermaid
flowchart TD
  R["R04 foundation retained"] --> I00["I00 Foundation"]
  I00 --> I01["I01 Database"]
  I00 --> I03["I03 AR decision and handoff"]
  I01 --> I02["I02 Identity"]
  I01 --> I04["I04 Templates and Admin"]
  I02 --> I04
  I02 --> I05["I05 Projects and twelve Months"]
  I04 --> I05
  I01 --> I06["I06 Private Media"]
  I02 --> I06
  I03 --> I07["I07 Studio"]
  I05 --> I07
  I06 --> I07
  I07 --> I08["I08 Preview and real target preparation"]
  I03 --> I08
  I08 --> S["I09-R2 Snapshot Ready for Sharing"]
  I01 --> S
  I02 --> S
  I05 --> S
  I06 --> S
  S --> I11["I11 Recipient Sharing and fallback"]
  I02 --> I11
  I06 --> I11
  I08 --> I11
  I11 --> I12["I12 Genuine recipient AR"]
  I03 --> I12
  I08 --> I12
  I05 --> I14["I14 Core Project Version Grant views"]
  I02 --> I14
  S --> I14
  I11 --> I14
  I12 --> I15["I15 Core VI EN and themes"]
  I14 --> I15
  I02 --> I15
  I04 --> I15
  I15 --> I16["I16 Core accessibility and responsive"]
  I12 --> I16
  I14 --> I16
  I12 --> I19["I19 Final Integrated Acceptance"]
  I14 --> I19
  I15 --> I19
  I16 --> I19
  I19 --> I20["I20 Documentation Demo Presentation"]
  I08 --> C["Original I09 Commerce P1 DEFERRED"]
  I01 --> C
  I02 --> C
  C --> I10["I10 PayPal P1 DEFERRED"]
  C --> I13["I13 Admin Orders P1 DEFERRED"]
  I10 --> I13
  I14 --> AC["I14 commercial portions P1 DEFERRED"]
  C --> AC
  I10 --> AC
  I13 --> AC
  I16 --> I17["I17 Recovery Notifications P1 DEFERRED"]
  I14 --> I17
  I13 --> N["I17 Commerce notification producer P1"]
  I17 --> N
  I18["I18 P2 OPTIONAL DEFERRED admission"]
```

Principal Core logical path: **I07 → I08 → I09-R2 → I11 → I12 → I19 → I20**. Final join còn cần I14/I15/I16; đây là logical dependency, không định lượng critical path/float. Snapshot Ready for Sharing = CR-S06 standalone acceptance trước I11; Final Integrated Acceptance = I19 sau recipient/AR. Không có back-edge từ I11/I12 vào snapshot acceptance. Original I09/I10/I13/I17/P2 không là ancestor của Core completion. I18 là standalone optional node; admission theo stable P0/controlled P1 và specific extension review, không thêm release prerequisite.

## 5. Parallel work without drift

- I08-P01 contract trước P02 preparation và P03 Preview UI; hai nhánh này có thể overlap. P04 owner AR preview sau preparation, P05 reviewed-revision handoff, P06 independent evidence.
- CR-S01 model/API design review có thể song song I08; persistence/guards trước writer, CR-S03 intent/capture trước S04 API và S05 UI integration. Snapshot acceptance không đợi Sharing.
- Sharing frontend trên approved DTO fixtures có thể chuẩn bị; integrated grant/delivery chờ snapshot acceptance và Identity/security adaptations. I11 recipient fallback trước I12 final runtime integration.
- My Projects slice I14-P01/P02 có thể tiến hành theo I05; version/grant integration chờ CR-S04/I11. Không đợi I13/I10.
- I15/i18n/theme, I16/a11y/responsive, integration-test design và I20 documentation draft theo từng feature PR; final I15/I16 acceptance phải gồm Sharing và AR. Không serialize mọi frontend work theo milestone graph.
- Mỗi role có work queue; MEMBER_3 preparation→Sharing→AR, LEAD schema/security/reviews và MEMBER_4 independent/manual evidence cần capacity riêng. Không giả định hai assignments cùng owner là hai người.

## 6. Current focus and admission

Sau khi I07 required acceptance và I03 conditional decision/handoff đã được recorded review, task đầu tiên là **I08-P01 — Derived readiness policies and query contract**, LEAD owner, independent teammate review. Đối chiếu latest academic Finalization và actual I07 saved-revision/AR config contract; deliver reviewed readiness/preview/source provenance DTOs và decision record. [Next task details](../planning/REPLANNING_I08_I20.md#i-next-implementation-task).

I07 đã có merged code/tests/fixes; signed full-gate acceptance vẫn **UNVERIFIED** từ inspected repository, không gọi TODO là bằng chứng chưa implement. Không đóng I00–I07 bởi planning update. Scope confirmation không là blocker mới; technical contracts/lifecycle review vẫn là admission cho affected code.

## 7. WBS and schedule

Không thấy `LumiCal_WBS_CR01_CORRECTED.xlsx` tại workspace/attachments/Downloads đã inspect. Available historical workbook là `C:/Users/LENOVO/Downloads/LumiCal_WBS_Revised.xlsx`; không đánh đồng hai revision hoặc overwrite submitted source. [Exact WBS correction specification](../planning/WBS_UPDATE_SPEC_R2.md) chỉ rõ sheets/cells/owners/dependencies và external Snapshot keys để áp dụng khi controlled workbook có sẵn. Seven-week/end-week-six freeze chỉ historical target; effort, capacity, remaining hours, review/device slots và feasibility **UNKNOWN**.

**PLANNING UPDATED — IMPLEMENTATION NOT STARTED**
