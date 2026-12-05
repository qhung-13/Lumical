# LumiCal Implementation Plan

Active revision **2026-11-23**: Studio → Preview → Independent Finalization → Sharing → Genuine AR. [Actual roadmap](../docs/ROADMAP.md) và [replanning report](REPLANNING_I08_I20.md) định nghĩa delivery scope từ I08; latest academic source manifest nằm trong report. Product direction và Commerce/I17 deferral đã confirmed. Technical API/DDL/lifecycle decisions phải review trước affected code.

## Foundation Preservation and Evidence

I00–I07 milestone documents/source/schema/applied migrations giữ nguyên bytes/status. Assigned owners: I00 LEAD; I01 LEAD; I02 LEAD; I03 MEMBER_3; I04 MEMBER_2; I05 LEAD; I06 MEMBER_3; I07 MEMBER_2. Original task statuses vẫn trong từng file; I04–I07 TODO entries đã stale so với merged evidence. Không reset hoặc auto-mark DONE; [evidence register](REPLANNING_I08_I20.md#a-current-planning-state) tách implementation/acceptance.

- [I00 LEAD](I00-repository-project-foundation.md)
- [I01 LEAD](I01-database-foundation.md)
- [I02 LEAD](I02-identity-and-sessions.md)
- [I03 MEMBER_3](I03-early-ar-technology-spike.md)
- [I04 MEMBER_2](I04-template-catalog-and-admin-templates.md)
- [I05 LEAD](I05-calendar-project-twelve-months.md)
- [I06 MEMBER_3](I06-private-media-pipeline.md)
- [I07 MEMBER_2](I07-studio-personalization.md)

Historical index/evidence/ownership narrative giữ nguyên tại [R04 history](history/R04-before-I08-I20-replanning/planning-index.md). Các prohibitions/old approval requests trong history hoặc old CR là source content, không override current user authorization.

## Team Ownership

LEAD giữ core model/database/Identity/Project invariants, new Finalization và security/contracts/final review; Commerce Order/Payment ownership giữ P1. MEMBER_2 giữ Template/Studio/Preview/owner UX và Account consumers. MEMBER_3 giữ Media/AR preparation/Sharing/recognizer. MEMBER_4 giữ Admin operations/quality/i18n/a11y/evidence/handoff. **Account Status security implementation owner vẫn LEAD (I02)**; MEMBER_4 support không chuyển ownership. Existing Ixx và old Pxx owners/reviewer/support giữ nguyên; new CR-S assignments theo prior crosswalk và new I14-R2-P01 owner MEMBER_2 được ghi explicit.

## Milestone Map

M0 I00; M1 I01–I03; M2 I04–I08 giữ existing foundations/calendar creation. M3 thêm I09-R2 + I11/I12 P0, original I09/I10 P1. M4 I14 Core/I15/I16 P0; I13/I17 P1; I18 P2 optional. M5 I19/I20 Core acceptance/academic handoff. Groups không là extra serial barriers.

## Full Revised Ixx Ownership Matrix

| Ixx | Scope | Priority | Owner | Hard dependencies | Acceptance Gate | Status |
| --- | --- | --- | --- | --- | --- | --- |
| [I08](I08-preview-and-readiness-and-target-preparation.md) | Calendar Preview, Readiness & AR Preparation | P0 | MEMBER_3 | I07; I03 | G08: incomplete + zero-date Preview, bound real target và owner fallback; V08/V10/V12 | TODO |
| [I09](I09-order-snapshot-and-checkout.md) | Order Snapshot & Checkout | P1 | LEAD | I08; I01; I02 | P1: atomic fixed Order, exact USD/idempotency và retained pins | DEFERRED |
| [I09-R2](I09-R2-independent-finalization.md) | Independent Calendar Version Finalization | P0 | LEAD | I08; I01; I02; I05; I06 | GS: standalone 12-month immutable capture/pins/replay và I02/I05/I06 compatibility | TODO |
| [I10](I10-paypal-sandbox-payment.md) | PayPal Sandbox | P1 | LEAD | original I09 | P1: genuine backend-verified Sandbox, unique settlement/recovery | DEFERRED |
| [I11](I11-recipient-sharing-and-fallback.md) | Recipient Sharing & Fallback | P0 | MEMBER_3 | I09-R2; I06; I02; I08 | G11: no-payment version grant, private projection, revoke/rotate/suspend | TODO |
| [I12](I12-ar-signature-experience.md) | AR Signature Experience | P0 | MEMBER_3 | I03; I08; I11 | G12: actual supported-device recognition, scoped reveal/fallback/history | TODO |
| [I13](I13-admin-orders-demo-fulfillment.md) | Admin Orders / Demo Fulfillment | P1 | MEMBER_4 | original I09; I10 | P1: audited legal transitions after verified settlement | DEFERRED |
| [I14](I14-account-views.md) | Account Views | P0 Core / P1 Commerce | MEMBER_2 | I05; I09-R2; I11; I02 | G14: own Projects/Versions/Grants, history/cache/lifecycle isolation | TODO |
| [I15](I15-vi-en-theme-hardening.md) | VI/EN and Theme Hardening | P0 | MEMBER_4 | I12; I14; I02; I04 | G15: all Core states VI/EN × Light/Dark, no semantic change | TODO |
| [I16](I16-accessibility-responsive-hardening.md) | Accessibility & Responsive Hardening | P0 | MEMBER_4 | I15; I12; I14 | G16: keyboard/manual assistive checks, 320px/200%, AR alternatives | TODO |
| [I17](I17-p1-recovery-notifications.md) | Recovery & Notifications | P1 | MEMBER_4 | I16; I14; applicable event producers for notification slice | P1: single-use recovery/reset and deduplicated notices | DEFERRED |
| [I18](I18-p2-stretch-optional.md) | Optional Stretch Scope | P2 | LEAD | Stable P0, controlled P1, specific optional admission | P2: specific extension admission and isolated regression | DEFERRED / OPTIONAL |
| [I19](I19-final-e2e-security-demo-hardening.md) | Final Integration, Security & E2E Hardening | P0 | MEMBER_4 | I12; I14; I15; I16 | G19: integrated Core security/history/AR/E2E/NFR acceptance | TODO |
| [I20](I20-final-documentation-presentation.md) | Documentation, Demo & Presentation | P0 | MEMBER_4 | I19 | G20: 7-part academic evidence, clean reproduction, actual review | TODO |

Supporting Members giữ exact membership trong linked milestone file, reviewer LEAD; independent teammate cho LEAD-owned work. Task counts không là effort/capacity estimate; [task crosswalk](TASK_CROSSWALK_R2.md) là complete old/new ID disposition.

## Dependency Overview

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

Core principal path I07 → I08 → I09-R2 → I11 → I12 → I19 → I20; I14/I15/I16 join before I19. Full graph acyclicity/link/ownership validation ghi tại [validation record](VALIDATION_R2.md). GS snapshot gate trước I11, integrated acceptance tại I19 để tránh cycle. Commerce/P1/P2 không block Core.

## Parallel Work Guidance

Approved DTO contract trước consumer integration. Preview UI/preparation có thể song song; snapshot design/fixtures trước I08 final acceptance, snapshot writer sau protection gates; Sharing UI trên approved fixtures trước final integration; I14 Project list theo existing I05; locale/theme/accessibility/tests/docs đi cùng feature. Final I15/I16 vẫn cần Recipient Sharing/AR. Một người chỉ có một capacity queue; schedule còn UNKNOWN, xem [WBS specification](WBS_UPDATE_SPEC_R2.md).

## Review Rules

LEAD final review mọi implementation MR; LEAD-owned work cần independent teammate. Affected DB/API/Identity/Media/DS reviewers tham gia model/transaction/pinning/generation/projection/source-artifact decisions. Scope direction đã confirmed, không xin lại; review unresolved technical decisions theo [DG register](REPLANNING_I08_I20.md#h-decisions-remaining). [DEV_WORKFLOW](../docs/DEV_WORKFLOW.md) tiếp tục governs small PRs/testing/migration/security, với scope/dependency delta được ghi explicit và coordinated technical contract follow-up còn cần làm.

## Task Status Convention

TODO = planned chưa claim implementation; READY chỉ sau actual admission/contract/predecessor acceptance; IN_PROGRESS/IN_REVIEW theo evidence; DONE cần checks + required human/device/review; DEFERRED = retained unscheduled backlog. Current revision không tăng completion status nào. Existing I00–I07 status giữ nguyên; TODO cũ không phủ nhận merged implementation. No inherited old payment gate cho Core.

## Definition of Done

Task và parent acceptance được chứng minh đúng lớp; relevant static/build/contract/DB/E2E/security/VI-EN/theme/a11y checks pass; real provider/device/manual evidence tại applicable gate, LEAD/independent review thật; no secret/leak/history mutation. Core không đòi Sandbox settlement, Fulfillment/I17/P2; future P1 vẫn giữ full original acceptance. Empty/upgrade PostgreSQL là future schema validation, không sửa migration cũ. Planning không authorize application implementation hoặc migration execution trong task này.

## Planning References

- [A–I replanning report](REPLANNING_I08_I20.md)
- [Task dispositions](TASK_CROSSWALK_R2.md)
- [Requirements and INV/T applicability](REQUIREMENTS_TRACEABILITY_R2.md)
- [WBS exact correction specification](WBS_UPDATE_SPEC_R2.md)
- [R04 byte-for-byte history and hashes](history/R04-before-I08-I20-replanning/README.md)
