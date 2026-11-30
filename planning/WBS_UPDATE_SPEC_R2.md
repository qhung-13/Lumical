# WBS correction specification R2

Ngày 2026-11-23 (Asia/Saigon). **SPECIFICATION ONLY — workbook chưa được sửa.** Không tìm thấy `LumiCal_WBS_CR01_CORRECTED.xlsx` trong workspace, Codex attachments hoặc Downloads đã inspect. File available là `C:/Users/LENOVO/Downloads/LumiCal_WBS_Revised.xlsx`, SHA-256 `e7d07e46d70ddd21243d2066c5bab988a2d1e8ab98d10d99036d4b729d3bb8d4`. Không tự coi file này là corrected CR01 revision. Không có technical blocker đối với Markdown planning; việc áp dụng workbook delta cần đúng controlled workbook.

Đã đọc mọi nonempty cell của cả ba visible sheets **WBS, Timeline, Legend** qua OOXML. Available source có 35 concrete packages, không formula và không external link; đây không chứng minh corrected workbook cũng giống nó. Không recalculation/export/visual QA hoặc workbook-edit claim. Nếu corrected workbook xuất hiện, đối chiếu IDs và headers trước khi áp dụng; không paste theo số dòng nếu row layout khác.

## Preservation and application procedure

1. Giữ nguyên source/submitted/history sheets, WBS IDs, member assignments, historical task references, formulas/styles/validations/objects. Không sửa workbook trong Downloads. Controlled output phải nằm trong repository authorized planning directory.
2. Trên available historical layout, tạo active revision copies `WBS_R2`, `Timeline_R2`, `Legend_R2`, giữ original sheets nguyên vẹn. Copy native sheet features trước khi sửa; không import/export làm mất formatting/validations. Nếu corrected workbook đã có active revision sheets, update sheet đó sau cell/ID reconciliation, không tạo duplicate history.
3. Exact cells dưới đây áp dụng cho proposed active copies, có original source sheet/cell cùng coordinate. Cột A = WBS ID, E = primary member, F = dependencies, G = deliverable, H = proposed window, I = reported status, J = technical reference. Không sửa original A8:A42 hoặc E8:E42. Không suy `Chưa xác nhận` = TODO/chưa bắt đầu hoặc `Hoàn thành` = verified acceptance.
4. New Snapshot dùng external keys `CR-SNAPSHOT`/`CR-S01–CR-S06`, không cấp numeric WBS ID như 10.3, không tái dùng 10.1/10.2. Numeric academic identifier còn là document-control mapping nếu rubric đòi; không là scope-confirmation blocker.

## Exact WBS cell corrections

| WBS ID / source locator | Active copy cells | Replacement value / change |
| --- | --- | --- |
| Overview, WBS!A4 | WBS_R2!A4 | `LumiCal — Core Finalization/Sharing/AR; 7-week historical target; feasibility UNKNOWN` |
| Overview, WBS!A5 | WBS_R2!A5 | `Active R2 scope; original WBS/Timeline/Legend retained. Weeks are target windows, not a current capacity commitment.` |
| 8.1, WBS!A21:J21 | WBS_R2!D21; G21; J21 | D21: `Year/Month/readable incomplete Preview, current saved revision review for Finalization; no Checkout gate.` G21: `Preview UI + revision-bound Finalize handoff.` J21: `I08-P03/P05; FR-11; UC-05` |
| 8.2, WBS!A22:J22 | WBS_R2!D22; G22; J22 | D22: `Actual finalized calendar image/region source hash/revision/transform → immutable target artifact; separate Preview/AR/Finalization readiness.` G22: `Genuine preparation, Owner preview/fallback; V08/V10/V12 evidence.` J22: `I08-P01/P02/P04/P06; FR-12` |
| 9.2, WBS!A24:J24 | WBS_R2!D24; F24; G24; J24 | D24: `Genuine authorized Finalized Version image-target recognition; camera lifecycle and same-content fallback.` F24 stays `9.1; 8.2; 12.1; 12.2`. G24: `Actual supported-device/privacy/independent V01–V07/V09/V11 proof; wrong-version denied.` J24: `I12; FR-13/14; UC-10` |
| 10.1, WBS!A25:J25 | WBS_R2!H25; I25; J25 | H25: `P1 — unscheduled`. I25: `DEFERRED — P1`. J25: `Original I09-P01/P02/P03/P04/P07; FR-15/16; history retained`. Keep A25:G25 unchanged. |
| 10.2, WBS!A26:J26 | WBS_R2!H26; I26; J26 | H26: `P1 — unscheduled`. I26: `DEFERRED — P1`. J26: `Original I09-P05/P06; FR-15/16`. Keep identity/content/owner/dependencies. |
| 11.1, WBS!A27:J27 | WBS_R2!H27; I27; J27 | H27: `P1 — unscheduled`. I27: `DEFERRED — P1`. J27: `I10-P01–P07; FR-17/18; genuine Sandbox required only for future P1 acceptance`. Keep provider verification acceptance. |
| 12.1, WBS!A28:J28 | WBS_R2!D28; F28; G28; J28 | D28: `Explicit grant for one independent Finalized Version, rotate/revoke, recipient exchange/lease, no Order/Payment prerequisite.` F28: `CR-SNAPSHOT (CR-S06 accepted); 6.1; 3.1; 8.2`. G28: `Generation-bound private read, account suspension/eligible restoration and cross-version isolation.` J28: `I11; FR-20/22; UC-09`. E28 stays Member 3. |
| 12.2, WBS!A29:J29 | WBS_R2!D29; G29; J29 | D29: `Same authorized pinned version/reveal without camera; safe revoked/unsupported/unavailable states.` G29: `Read-only recipient calendar/fallback; no account/contact/Order/Payment/unrelated media.` J29: `I11-P03/P05; FR-14; UC-10`. F29 stays `12.1`. |
| 13.1, WBS!A30:J30 | WBS_R2!H30; I30; J30 | H30: `P1 — unscheduled`. I30: `DEFERRED — P1`. J30: `I13-P01/P02/P04/P05/P06; FR-23; Admin Template/Account Status remain P0 elsewhere`. Keep paid-before-prepare/audit. |
| 13.2, WBS!A31:J31 | WBS_R2!H31; I31; J31 | H31: `P1 — unscheduled`. I31: `DEFERRED — P1`. J31: `I13-P03/P06; purpose-bound Order inspection`. E31 stays Member 3. |
| 14.1, WBS!A32:J32 | WBS_R2!C32; D32; F32; G32; J32 | C32: `My Projects, Finalized Versions and grant management`. D32: `P0 owner Project/lifecycle/history/grants; original Order/payment resume/reorder portion retained P1 in source/history.` F32: `5.1; CR-SNAPSHOT (CR-S04/06); 12.1`. G32: `Own-only draft vs V1/V2 views, owner retained content, active/revoked grants, logout cache isolation.` J32: `I14-P01/P02/P05 + I14-R2-P01; FR-19 P0; I14-P03/P04 P1`. E32 stays Member 2. |
| 14.2, WBS!A33:J33 | WBS_R2!H33; I33; J33 | H33: `P1 — unscheduled`. I33: `DEFERRED — P1`. J33: `I14-P03/P04; FR-19 commercial history portion`. Keep original commercial description/owner/dependencies. |
| 15.1, WBS!A34:J34 | WBS_R2!D34; F34; G34 | D34: `VI/EN + Light/Dark across revised Core including Finalize, Sharing, Recipient AR, Admin Templates and Account Status; Commerce portion P1.` F34: `9.2; 14.1; 4.2; 3.1`. G34: `Both locales/themes, unchanged dates/access/UGC, reviewed contrast/focus.` |
| 16.1, WBS!A35:J35 | WBS_R2!D35; G35 | D35: `Keyboard/semantics/focus, 320px/actual 200% zoom, reduced motion, accessible forms/feedback and camera alternatives across Core Sharing/AR.` G35: `Automated + manual screen-reader/zoom/device evidence; final acceptance after 15.1 and recipient AR.` F35 stays `15.1`. |
| 17.1, WBS!A36:J36 | WBS_R2!D36; G36 | D36: `Continuous feature-level unit/API/PostgreSQL/UI/security and actual preparation/device evidence; Commerce cases classified P1.` G36: `53 academic IDs + INV/T applicability and honest result/evidence register.` |
| 17.2, WBS!A37:J37 | WBS_R2!D37; F37; G37 | D37: `Create→Personalize→Preview→Finalize→Share→Recipient AR; immutable V1/V2, privacy/retention/concurrency and UX/security.` F37: `CR-SNAPSHOT; 9.2; 12.1; 12.2; 14.1; 15.1; 16.1`. G37: `Core E2E/device/manual acceptance; Commerce E2E retained P1, no Sandbox gate.` |
| 17.3, WBS!A38:J38 | WBS_R2!D38; F38; G38; H38 | D38: `Feature freeze only after mandatory Core features, independent/manual/device/security/UX gates accepted; week-seven regression/evidence/docs follow.` F38: `CR-SNAPSHOT; 9.2; 12.1; 12.2; 14.1; 15.1; 16.1`. G38: `Reviewed Core feature-freeze record with open risks and actual evidence.` H38: `End week 6 historical target — feasibility UNKNOWN`. E38 stays LEAD. |
| 18.1, WBS!A39:J39 | WBS_R2!D39; G39 | D39: `Continuous current setup/architecture/ERD/API/Core walkthrough and academic traceability, no submitted DOCX edits.` G39: `Draft documentation for accepted implementation; P1/P2/limitations explicit.` |
| 18.2, WBS!A40:J40 | WBS_R2!D40; G40 | D40: `Seven-part academic story: problem/difference/personalization/Preview+version/sharing/genuine AR/privacy+fallback; independent clean reproduction.` G40: `Reviewed report/slides/demo with genuine evidence and clear limitations; no printing/logistics claim.` F40 stays `17.2; 18.1`. |
| 19.1, WBS!A41:J41 | WBS_R2!H41; I41; J41 | H41: `P1 — unscheduled`. I41: `DEFERRED — P1, Project Lead scope direction 2026-11-23`. J41: `I17 recovery tasks; original LEAD ownership retained`. Existing recovery requirements stay intact, no Core edge. |
| 19.2, WBS!A42:J42 | WBS_R2!H42; I42; J42 | H42: `P1 — unscheduled`. I42: `DEFERRED — P1, Project Lead scope direction 2026-11-23`. J42: `I17 notification tasks; original Member 4 ownership retained`. Original consequential events/dedupe stay intact. |

Cells not explicitly listed retain existing values/features. H21/H22/H24/H28/H29/H32/H34:H37/H39:H40 are historical windows until estimates/capacity permit a schedule rebaseline; add the global A4/A5 warning, không silently promise week assignments. Source I9/I11/I12 “Hoàn thành” giữ nguyên history, không dùng chúng để auto-close current repository acceptance.

## New independent Snapshot rows with exact planned cells

Add external grouping record at `WBS_R2!A43:J43`: A43 `CR-SNAPSHOT`; B43 `Independent Finalization`; C43 `I09-R2 workstream`; D43 `Summary only, do not add to leaf effort`; E43 `LEAD`; F43 `8.1; 8.2; 2.1; 3.1; 5.1; 6.1; reviewed technical decisions`; G43 `Snapshot Ready for Sharing (CR-S06)`; H43 `UNKNOWN`; I43 `PLANNED — no implementation claim`; J43 `I09-R2; FR-26; UC-13`.

| Exact row | A: key | B/C/D: work/deliverable | E: owner | F: prerequisites | G: acceptance output | H/I/J |
| --- | --- | --- | --- | --- | --- | --- |
| WBS_R2!A44:J44 | CR-S01 | B `Independent Finalization`; C `Contract/readiness/lifecycle`; D `Schema/API/version/replay/retention decision review` | LEAD | `8.1; 8.2; 2.1; 3.1; 5.1; 6.1` (design preparation may overlap) | `Reviewed decision/contract set` | H `UNKNOWN`; I `TODO`; J `I09-R2#cr-s01` |
| WBS_R2!A45:J45 | CR-S02 | B `Independent Finalization`; C `Additive capture and retention`; D `Atomic 12 months/dates/media/AR + new I05/I06 protection adapters` | LEAD | `CR-S01; 8.2 accepted` | `Immutable persistence + cleanup/delete guards before writer` | H `UNKNOWN`; I `TODO`; J `I09-R2#cr-s02` |
| WBS_R2!A46:J46 | CR-S03 | B `Independent Finalization`; C `Intent/replay/concurrency`; D `Same-intent one result, new stale intent denied` | LEAD | `CR-S01; CR-S02` | `Durable authorized replay and race proof` | H `UNKNOWN`; I `TODO`; J `I09-R2#cr-s03` |
| WBS_R2!A47:J47 | CR-S04 | B `Independent Finalization`; C `Owner APIs and Identity integration`; D `Version list/read/scoped bytes, status-adaptation boundary with LEAD` | Member 4 | `CR-S01; CR-S02; CR-S03` | `Typed owner contracts; I02 integration ready before I11` | H `UNKNOWN`; I `TODO`; J `I09-R2#cr-s04` |
| WBS_R2!A48:J48 | CR-S05 | B `Independent Finalization`; C `Finalize review/result UI`; D `Revision review, retry/conflict and durable version navigation` | Member 2 | `CR-S03; CR-S04; 8.1` | `Owner Finalize result without automatic sharing/order` | H `UNKNOWN`; I `TODO`; J `I09-R2#cr-s05` |
| WBS_R2!A49:J49 | CR-S06 | B `Independent Finalization`; C `Snapshot Ready acceptance`; D `History/pins/concurrency/I02-I05-I06 regression; independent evidence support Member 4` | Member 3 | `CR-S02; CR-S03; CR-S04; CR-S05` | `Standalone snapshot accepted before 12.1, no dependency on 9.2` | H `UNKNOWN`; I `TODO`; J `I09-R2#cr-s06` |

New assignments derive from original I09 task ownership lineage; these are new planning assignments, not a claim prior CR formally assigned every child. Independent acceptance executor must differ from implementer; preserve same review policy as technical plan. No numeric academic ID is invented.

## Exact Timeline and Legend corrections

Original seven windows remain on `Timeline`. On `Timeline_R2`, A8:A14 keep week identities; B8:F10 remain historical foundation/Studio distribution except `F10` replace “mỗi đơn” with `mỗi lịch Finalize; original I00–I07 acceptance not reset`.

| Active cells | Replacement |
| --- | --- |
| Timeline_R2!A4; A5 | A4 `7 historical weekly windows; end-week6 freeze target; actual feasibility UNKNOWN`; A5 `No start/end dates, effort or team capacity supplied; windows below are candidates pending estimates, not seven weeks remaining from today.` |
| Timeline_R2!B11:F11 | B11 `I08-P01 + snapshot contract/schema/security review`; C11 `Preview/current-revision review; Finalize UI after DTO/API gates`; D11 `Real calendar target preparation/Owner preview`; E11 `Independent preparation/readiness evidence; snapshot API/proof at their gates`; F11 `I08 acceptance then Snapshot Ready; dates/capacity UNKNOWN` |
| Timeline_R2!B12:F12 | B12 `Capture/replay/retention/status reviews`; C12 `Finalize result, My Projects/Versions/Grants`; D12 `Sharing/recipient fallback after snapshot acceptance`; E12 `Owner APIs and independent security/history evidence`; F12 `Sharing does not wait for Payment; no deadline commitment` |
| Timeline_R2!B13:F13 | B13 `Final AR/security review, preserve review capacity`; C13 `Core Account/i18n/a11y fixes`; D13 `Genuine Recipient AR and media/version correctness`; E13 `Independent mobile/privacy/manual proof; I15/I16 integrated acceptance`; F13 `End-week6 feature freeze candidate only if all Core feature/device/UX gates pass; P1/P2 deferred` |
| Timeline_R2!B14:F14 | B14 `Core/security regression and handoff review`; C14 `Create/Finalize/Account E2E fixes and academic walkthrough`; D14 `Media/Sharing/AR evidence and limits`; E14 `Final Core E2E, clean reproduction, demo/slides/report`; F14 `No new features disguised as hardening; no Sandbox prerequisite; genuine AR remains mandatory` |
| Timeline_R2!A17 | `Effort/available hours/review throughput/device slots/remaining capacity UNKNOWN. Seven-week feasibility and feature freeze unverified; estimates required before dated commitment.` |
| Legend_R2!B11 | `LEAD: foundation/DB/Identity/Project, new Finalization and security/AR decisions; reviews all PRs. Order/Payment work remains assigned P1.` |
| Legend_R2!B12 | `Member 2: Template/Studio/Preview/Finalize/Project-Version-Grant UI; Checkout remains P1.` |
| Legend_R2!B13 | `Member 3: AR/Media/preparation/Sharing/fallback; Snapshot acceptance primary with independent Member 4 support; Order inspection P1.` |
| Legend_R2!B14; C14 | B14 `Member 4: owner snapshot APIs, Admin retained P0 support, independent device/manual evidence, language/theme/a11y/hardening/handoff; Fulfillment/notifications P1.` C14 `Account Status security primary remains LEAD; no old task owner changed.` |
| Legend_R2!B19; C19 | B19 `P0: Identity, Templates/Admin Templates, Projects/Studio/Media/Dates, Preview, Independent Finalization, Sharing, genuine AR/fallback, essential Account, Account Status Admin, VI/EN/themes/a11y/security.` C19 `Zero dates valid per Finalized Version; demonstrate date capability separately. Exactly 12 Months, 0–4 displayed images/month.` |
| Legend_R2!B20; C20 | B20 `P1: original 10.1/10.2/11.1/13.1/13.2/14.2 and commercial 14.1 portion; 19.1/19.2 recovery/notifications retained.` C20 `Project Lead direction 2026-11-23 defers P1 from Core; original acceptance still applies when implemented.` |
| Legend_R2!B22; C22 | B22 `Core real supported-device calendar-image recognition and genuine private media; Sandbox evidence only future P1.` C22 `Device/privacy/license and retention decision/evidence still required; no test result inferred from schema/design.` |
| Legend_R2!B23; C23 | B23 `End-week6 historical target; week7 regression/evidence/docs only.` C23 `UNKNOWN feasibility without estimates/capacity; no inferred critical path durations/float.` |
| Legend_R2!B24; C24 | B24 `Latest SRS/SAD/Database UPDATED_ORIGINAL_STYLE inputs; docs/ROADMAP.md; planning R2 report/task crosswalk; originals retained.` C24 `Current planning direction supersedes old paid-order Core gate; technical contracts need coordinated review.` |

Original history/Legend!B15:C17 preserve reported completion provenance. Do not edit old academic DOCX, submitted workbook or old “Hoàn thành” cells to force current acceptance. New revision must point to repository evidence register and distinguish report from verification.

## Workload and schedule limits

Principal logical path: I07 → I08 → I09-R2 → I11 → I12 → I19 → I20; final joins I14/I15/I16. Six Commerce packages deferred are **10.1, 10.2, 11.1, 13.1, 13.2, 14.2**; 14.1 commercial portion and 19.1/19.2 also deferred. New snapshot effort/Identity/Project/Media adaptations and genuine device evidence consume capacity; package count is not effort saved.

| Role | Remaining/new concentration | Estimate/capacity |
| --- | --- | --- |
| LEAD | Readiness/schema/capture/replay/security/lifecycle decisions + every PR review + independent review coordination | UNKNOWN |
| Member 2 | Preview/Finalize, essential Versions/Grants/Account, locale/theme/a11y | UNKNOWN |
| Member 3 | Preparation → Sharing → genuine AR; retention/snapshot evidence coordination | UNKNOWN; potential bottleneck, no quantified criticality claim |
| Member 4 | Snapshot APIs; independent preparation/device/privacy/manual, I15/I16, I19/I20 | UNKNOWN; one capacity queue |

Need estimates per slice, available hours/member, review slots, supported devices, remaining acceptance work and start/deadline before CPM/float or seven-week feasibility can be stated. Current feature-freeze feasibility, remaining schedule and workload balance = **UNKNOWN**. No printed-calendar/logistics/provider run is assumed.

## Workbook validation when applied

Re-read all changed cells and compare original IDs/owners/history/native features; confirm no P1 package is a Core predecessor and snapshot acceptance has no dependency on recipient AR. Validate dependency DAG, hyperlinks/named ranges/data validations, formulas/caches/external links and recalculate in intended supported engine after actual edits. Render changed sheets and inspect unclipped text/row heights/widths. Export controlled `.xlsx` only after checks; report any engine or preservation limitation. These checks have **not** been executed on an edited workbook because that workbook is absent.
