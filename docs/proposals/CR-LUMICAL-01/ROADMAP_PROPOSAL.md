# Revised Roadmap Proposal — I08–I20

**PROPOSED — DECISION REQUIRED. Revision 2 — Academic reconciliation.** Không thay [approved Roadmap](../../ROADMAP.md#3-milestones), [execution plan](../../../planning/README.md#full-ixx-ownership-matrix), task status, ownership đã giao hoặc WBS. Baseline HEAD `0f71de1`, ngày 2026-11-21. [Academic crosswalk](ACADEMIC_CROSSWALK.md#6-academic-wbs-to-technical-roadmap) đối chiếu đầy đủ35 WBS packages, còn [Timeline assessment](ACADEMIC_CROSSWALK.md#7-timeline-và-week-6-freeze-assessment) giữ nguyên7 proposed weekly windows để đánh giá, không áp dụng schedule mới.

## 1. Priority, dependencies, scope và acceptance

I00–I06 giữ implementation; reconcile acceptance records riêng, không reopen để redesign. I07 tiếp tục P06/P07 và review theo scope hiện tại. Contract preparation có thể chạy song song, nhưng admission cho integrated I08 cần I07 acceptance và conditional AR decision đã review.

| Item / proposed priority / owner | Hard dependencies đề xuất | In scope | Exclusions / deferred work | Milestone acceptance |
| --- | --- | --- | --- | --- |
| I08 — P0 / MEMBER_3 | I07; I03 reviewed direction | Year/month saved preview + readable list; separate preview/AR/finalization readiness; genuine immutable target preparation; owner preview/fallback | Recipient grant; checkout UI; fake READY; print-fidelity/export guarantee | Incomplete draft preview được; 12 months; Ready image+one reveal; zero dates valid; matching saved revision; stale job không overwrite; actual finalized-calendar-image/defined-region source hash→artifact provenance, không generic spike target; V08/V10 và V12 trước dependency use. Academic FR-11/12, WBS8.1/8.2. |
| I09-R2 — P0 / LEAD | I08; I01/I02 contracts; approved CR/API/DB/lifecycle | Dedicated shareable snapshot; atomic capture/pins; finalization replay/conflict; retained-history/delete/status integration; proposed FR-26/UC-13 | Original FR-15/16 và WBS10.1/10.2 Checkout pricing/quantity/contact/cancel/Fulfillment Waiting giữ P1; new CR-SNAPSHOT child có lineage riêng | Consistent reviewed revision +12 children; pinned actual calendar image/target/reveal; history immutable sau edits; no Order/Payment created; cleanup/delete races an toàn; blank+upgrade; V09. |
| I10 — MOVE_TO_P1 / LEAD | Khi mở lại: original checkout/I09 commerce + approved P1 plan | Giữ gateway/attempt/verification/inbox/job/real sandbox tasks nguyên identity trong backlog | Không mandatory provider flow/configuration/acceptance cho Core | Core gate chứng minh không dependency PayPal; tương lai vẫn phải pass original verified-settlement acceptance, không fake Done. |
| I11 — P0 / MEMBER_3 | I09-R2; I06; I02 lifecycle adaptation | Owner grant/rotate/revoke; fragment exchange; version-bound anonymous leases; safe DTO/media/fallback | Paid entitlement prerequisite; mutable draft share; contribution/analytics | Một current generation mỗi snapshot; owner-only mutation, recipient read-only; invalid/expired/rotated/revoked/disabled deny; archive semantics; no private leak; GET/HEAD/Range rechecks; forward-link explanation. |
| I12 — P0 / MEMBER_3 | I03; I08; I11 | Genuine recipient recognition on prepared target/version; scanner lifecycle; equivalent authorized fallback | QR-only substitute, multi-target/effects, video-only requirement | Real mobile HTTPS scans correct content; wrong/unknown/version-negative deny; denial/unsupported/leave camera stop; missing media honest; no remap after edit; V01–V07/V11 và integrated V09/V12 sign-off. |
| I13 — MOVE_TO_P1 / MEMBER_4 | Khi mở lại: original checkout + I10 | Giữ original Admin Order/Fulfillment/inspection tasks trong backlog | Không implement simulated fulfillment trong Core | Không mất I02 security status API và I04 Admin Template/audit; Core không có Admin draft editor/payment override; P1 giữ original paid-before-prepare gate. |
| I14 — MODIFY_P0 / MEMBER_2 | I05; I09-R2 cho version list; I11 cho share controls | My Projects/Working/Archived/returning work; essential version/share navigation; owner scope/cache clearing | Order/payment/fulfillment history; resume payment/reorder | Own-only lists; latest draft phân biệt immutable version; logout/actor change xóa private cache; return/edit/share đúng version; deletion eligibility/message đúng historical snapshot. |
| I15 — P0 / MEMBER_4 | I12; I14; retained I02/I04 Admin surfaces | VI/EN/Light/Dark completeness cho remaining Core, media/camera/error/share copy | Checkout/Payment/Fulfillment dictionaries mới; redesign DS, UGC translation | Hai ngôn ngữ/hai theme xuyên suốt Core; preference nhất quán; không đổi state/access khi switch. Foundation có sẵn được reuse. |
| I16 — P0 / MEMBER_4 | I15 | Common gate across final Core UI, keyboard/screen-reader/zoom/320px/camera alternatives | Commerce accessibility không thuộc Core; không bỏ manual evidence vì axe pass | Manual + automated evidence, focus/dialog/status/reduced motion, alt/transcripts, readable preview alternative; reviewed exceptions nếu có. |
| I17 — P1 deferred / MEMBER_4 | Khi mở lại: I16 + applicable domain events | Giữ Recovery/EmailSender/Notifications tasks, không xóa | Xin explicit scope-owner deferral khỏi I19 Core admission | Approval record nêu P1 không bắt buộc semester release; nếu không được duyệt, I19 vẫn bị baseline gate chặn. Notifications commerce không chuyển thành phát triển share notifications mới. |
| I18 — KEEP_P2, deferred / LEAD | Stable accepted P0; controlled P1; selected extension approval | Chỉ backlog/admission của optional capability | Không mandatory P2; OUT capabilities không được promote | Không edge tới I19/I20, không feature optional nào được tạo trong CR. |
| I19 — P0 / MEMBER_4 | I12; I14; I15; I16; approved I10/I13/I17 deferrals | Core E2E + all applicable invariants; security/concurrency/device/accessibility; reproducible setup | Không bắt PayPal/Fulfillment provider evidence cho Core; không xóa foundation commerce DB tests | Full revised Core acceptance, zero-date case và one-date demo; real target/device evidence; retained history/private ranges/revocation; no stale overwrite; reviewed required checks + independent sign-offs. |
| I20 — Required academic handoff / MEMBER_4 | I19 | Current setup/API/ERD/architecture, demo script, evidence, limitations, presentation, independent reproduction | Production commerce/printing/logistics; không tạo I21 | Member khác reproduce clean checkout; authorities và implementation đã approved khớp; reviewer ký final checklist, recording chỉ là outage presentation backup. |

Owners/reviewer giữ theo planning: LEAD final review mọi PR; LEAD-owned work cần independent teammate. MEMBER_2 phụ trách UI/consumer, MEMBER_3 adapter/sharing/AR, MEMBER_4 operational/quality/manual evidence. Rebalancing chỉ là đề xuất khi có capacity thực tế; một người không được tính như làm hai task đồng thời.

## 2. Dependency graph (proposed)

```mermaid
flowchart TD
  CR["CR approval: scope, contracts, lifecycle, deferrals"] --> S["I09-R2 contract and migration design"]
  I07["I07 unchanged: complete and accept"] --> I08["I08 Preview, readiness, target preparation"]
  I03["I03 reviewed conditional direction"] --> I08
  I03 --> I12["I12 Genuine recipient AR"]
  F["I01/I02/I05/I06 compatibility gates"] --> S
  S --> I09["I09-R2 Shareable snapshot"]
  I08 --> I09
  I09 --> I11["I11 Sharing and fallback"]
  I11 --> I12
  I08 --> I12
  I05["I05 Project foundation"] --> I14["I14 My Projects and share management"]
  I09 --> I14
  I11 --> I14
  I12 --> I15["I15 VI/EN and themes"]
  I14 --> I15
  I15 --> I16["I16 Accessibility and responsive"]
  I12 --> I19["I19 Core acceptance"]
  I14 --> I19
  I15 --> I19
  I16 --> FF["WBS 17.3 end-week6 freeze target, not commitment"]
  FF --> I19
  CR --> D["Approved commercial and I17 deferrals"]
  D --> FF
  D --> I19
  I19 --> I20["I20 Documentation and presentation"]
  B["Original I09 Checkout backlog"] -.-> I10["I10 PayPal P1 deferred"]
  I10 -.-> I13["I13 Fulfillment P1 deferred"]
  I17["I17 Recovery and notifications P1 deferred"]
  I18["I18 P2 optional deferred"]
```

Đường găng dependency ứng viên: **I07 → I08 → I09-R2 → I11 → I12 → I15 → I16 → WBS17.3 feature freeze → I19 → I20**. Approval/contract/compatibility gates cũng có thể chặn I09/I19; I14 là nhánh join bắt buộc vào I15. VERIFIED: academic plan đặt freeze cuối tuần6, E2E/handoff tuần7. UNKNOWN: durations/remaining capacity/start dates, nên chưa xác lập critical path định lượng/float hay cam kết giữ schedule bằng CPM. Graph là đề xuất dependency, không phải tiến độ đã chạy.

## 3. Parallelizable work

- Sau CR approval: snapshot DB/API/security design song song với I07 completion và I08 adapter/preview, dùng reviewed source contracts; chưa merge finalization consumer khi I08 chưa chứng minh readiness.
- I08-P02 preparation (MEMBER_3), P03 preview (MEMBER_2), P01 policy (LEAD), evidence planning/manual setup (MEMBER_4) theo dependency Pxx hiện có. AR changes của I07 không bị ghi đè.
- My Projects hiện có thể audit độc lập; version/share UI dùng approved fixture sau contract review. Final integration I14 chờ I09/I11.
- Sau snapshot acceptance: sharing implementation, recipient UI preparation và quality/security case preparation có thể overlap theo owner capacity; final I12 recognition acceptance chờ real I11 scope.
- VI/EN/theme/a11y theo từng PR, I15/I16 chỉ consolidate. Draft documentation/reproduction instructions sớm; final I20 sign-off sau I19.
- MEMBER_4 không nhận toàn bộ task commerce được hoãn thành feature mới; dành capacity cho actual independent/manual/device acceptance còn thiếu.

## 4. Preserve I09 identity, history và WBS

| Approach | Ưu/nhược | Đánh giá |
| --- | --- | --- |
| Giữ nguyên I09 Order Snapshot + Checkout; tạo workstream mới `CR-LUMICAL-01-SNAPSHOT` | History/WBS I09 không đổi; dễ thấy commerce deferred; cần board hỗ trợ item non-Ixx và cross-reference dependency mới | Hợp lệ, không dùng I21; chọn nếu WBS identity bị ràng buộc rubric. |
| Formal revision `I09-R2` dưới canonical I09 | Giữ I00–I20 map; mỗi old task retained và revision crosswalk; nếu rename file/ticket thiếu provenance sẽ gây hiểu nhầm | Khuyến nghị khi Lead quản lý revision được. `R2` là revision label, không phải milestone sequence mới. |

**Minimal task migration sau approval:** lưu original description/acceptance/owner/status/PR links như baseline R1; thêm CR link và revision metadata; giữ original Pxx không đổi nghĩa; new tasks dùng identifiers riêng `CR-LUMICAL-01-S01…`, không đặt tên new finalization là I09-P03 vốn mang nghĩa checkout/cancel. WBS gốc nay đã đọc: giữ10.1/10.2 commerce identity và old dependencies trong history; new snapshot child external key `CR-LUMICAL-01-SNAPSHOT`, academic numeric ID DECISION REQUIRED. Không tự cấp10.3 hoặc tạoI21. Cập nhật dependent12.1/14.1/15.1/17.2/17.3 references sau review. Không sửa các old DONE entries, originals hoặc chuyển task cũ thành DONE theo chức năng mới.

| Original task identity | Disposition đề xuất | New lineage nếu có |
| --- | --- | --- |
| I08-P01/P05/P06 | MODIFY_P0: finalization readiness/review/handoff, acceptance thêm version capture | Giữ old wording/history; new child acceptance gắn CR. |
| I09-P01 | Commerce pricing/checkout policy MOVE_TO_P1; snapshot policy cần Core | CR-S01 contract/readiness/lifecycle, không silently đổi P01. |
| I09-P02 | Original Order capture retained P1; reuse design/constraints cho Core capture | CR-S02 snapshot persistence/capture/pins, giữ source lineage. |
| I09-P03 | Checkout slot/cancel MOVE_TO_P1; snapshot retry cần implementation riêng | CR-S03 finalize intent/replay/conflict. |
| I09-P04 | Order REST MOVE_TO_P1 | CR-S04 version owner read/list/media APIs. |
| I09-P05/P06 | Checkout UI/result/resume/cancel MOVE_TO_P1 | CR-S05 finalize review/result UI; không pretend tương đương toàn bộ P05/P06. |
| I09-P07 | Original checkout race proof retained P1; history capture proof vẫn cần Core | CR-S06 snapshot/retention/security concurrency acceptance. |
| I10-P01–P07 | MOVE_TO_P1 toàn bộ | Không thay bằng dummy payment tasks. |
| I11-P01 | Modify entitlement subject từ paid Order sang approved snapshot | Giữ generation/security; CR link và old acceptance retained. |
| I11-P02–P06 | Giữ outcomes, adapt subject/API bindings | Explicit revision, full privacy/revoke tests. |
| I12-P01–P06 | Genuine AR giữ P0, adapt historical subject | V09 và ordered wording đổi có trace; không giảm device gate. |
| I13-P01–P06 | MOVE_TO_P1 toàn bộ commerce operations | Draft-denial/security checks vẫn có ở I19 và existing tests. |
| I14-P01/P02/P05 | Keep/modify P0 My Projects/return/privacy | Share/version management thêm acceptance, không commercial history. |
| I14-P03/P04 | MOVE_TO_P1 commercial history/resume/reorder | Không xóa WBS references. |
| I15-P04; I16-P02/P04 | Chỉ remaining Admin/account/Core hardening; commerce portions P1 | Template/security Admin giữ, không bỏ accessibility. |
| I17-P01–P06 | Giữ P1; explicit semester deferral | Remove final gate edge chỉ khi được authority approve. |
| I18-P01–P03 | KEEP_P2, chưa admission | Không dependency release. |
| I19-P01–P07; I20-P01–P05 | Revise scenario/invariant/docs applicability | Commerce evidence P1, Core snapshot/sharing/device evidence không giảm. |

Rủi ro identifier: ticket/WBS/PR acceptance mất liên kết; dashboard task count nhầm new work thành done; old Payment tests bị xóa để fit demo; paid Order semantics bị thay lén. Kiểm soát bằng immutable R1 crosswalk, new CR child IDs, revision dates/approvers và retained backlog. Không tạo I21.

## 5. Academic WBS and I08 I20 joins R2

Full35-package table giữ exact rows/owners/week/status tại [Academic WBS Crosswalk](ACADEMIC_CROSSWALK.md#6-academic-wbs-to-technical-roadmap); đây là dependency joins chính để Lead review.

| Ixx / formal scope | Historical WBS identity | Proposal dependency/ownership impact |
| --- | --- | --- |
| I08 / FR-11/12 |8.1 Member2,8.2 Member3; week4, deps7.1/7.2/7.3/9.1 |Giữ owners/I07, replace checkout handoff bằng snapshot review;9.1 real-device/timing R1 cần reconcile. |
| I09-R2 / proposed FR-26/UC-13 |10.1 LEAD,10.2 Member2 đều original commerce week4 |Original identities P1, new CR-SNAPSHOT child Core; approved8.1/8.2+retention/delete/status gates trước capture. Không coi complete I01 là new migration already done. |
| I10 / FR-17/18 |11.1 LEAD week5 |MOVE_TO_P1; không còn Core predecessor của12.1/13.1/14.1. |
| I11 / FR-14/20 |12.1/12.2 Member3 week5 |12.1 bỏ11.1/commerce10.1, thêm new snapshot+6.1+3.1 adaptations;12.2 giữ12.1 dependency. |
| I12 / FR-12/13/14 |9.2 Member3 week6 |Giữ9.1/8.2/12.1/12.2; actual finalized-image recognition proof, independent device execution do Member4 theo technical plan. |
| I13 / FR-23 |13.1 Member4/13.2 Member3 week5 |MOVE_TO_P1. Admin Template4.2 và status3.1 giữ P0; draft-denial/security tests không bị hoãn. |
| I14 / FR-19 |14.1 Member2 weeks5–6;14.2 Member4 week6 |14.1 split Core Project/version/share vs commerce; bỏ commercial joins, thêm new snapshot/12.1.14.2 payment/Fulfillment entirely P1. |
| I15 / FR-24/25,NFR-11/12 |15.1 Member4 week6 |Core join9.2+revised14.1+remaining Admin; bỏ13.x/14.2 gate; language/theme thực hiện liên tục trước audit. |
| I16 / NFR-09/10/12 |16.1 Member4 week6, dep15.1 |Giữ full manual/automated a11y,200%/320px; dependency sequencing không biến mất. |
| I17 / P1 |19.1 LEAD recovery;19.2 Member4 notifications, week6 |Giữ exact package owners; Member4 coordinator I17 không thay LEAD recovery implementation ownership. Explicit deferral tháo17.2/17.3 gates. |
| I18 / P2 |Không có concrete P2 package; Legend21/Timeline week7 |Không thêm task để lấp tuần; no freeze/handoff dependency. |
| I19 / all applicable NFRs |17.1 continuous quality,17.2 week7 E2E;17.3 LEAD freeze week6 |17.2 không chờ deferred13.2/14.2 nhưng cần revised14.1+new snapshot+12.x+9.2+15.1+16.1 và approvedP1 deferral.17.3 giữ full Core done target. |
| I20 / academic handoff |18.1 Member4 weeks1–6;18.2 Member4 week7 |Documentation draft continuous, final17.2→18.2; preserve clean reproduction và exact academic amendments, không postpone all docs tới week7. |

## 6. Seven week feasibility and freeze R2

**VERIFIED baseline windows:** week1 foundations/spike; week2 catalog/Project/media; week3 Studio; week4 Preview/preparation/Order; week5 Payment rồi Sharing/Admin; week6 AR/Account/UX/P1→freeze; week7 final regression/demo/docs. Đây là submitted proposed distribution của toàn dự án, không phải “còn7 tuần” tại ngày21/11 và không phải deadline theo ngày.

**Reduction versus added effort:** six original WBS commerce packages10.1/10.2/11.1/13.1/13.2/14.2 hoãn khỏi Core;14.1 còn P0 phần Project/share. Capture/history/pins/concurrency của10.1 phải thay bằng new independent snapshot, thêm reviewed migration/cleanup/delete/status adapters và finalize UI/API/evidence. Không cộng package count với17Pxx tasks hoặc dùng FR count để tính productivity.

| Role | Baseline work removed khỏi mandatory gate | Work vẫn còn / mới | Capacity conclusion |
| --- | --- | --- | --- |
| LEAD | Order commerce rules/cancel; PayPal verification/settlement; P1 recovery nếu được hoãn | CR/contracts/new snapshot migration/finalization; security/retention/lifecycle reviews; every PR review |INFERRED ít provider work hơn; UNKNOWN review/security throughput. |
| Member2 | Checkout UI, commercial history/resume/reorder, recovery UI nếu deferred | I07 completion; preview/finalize UI; My Projects/version/share; locale/a11y fixes |Không thể tính entire14.1 saved; new version consumer effort cần estimate. |
| Member3 | Purpose-bound Admin Order inspection; P1 email nếu deferred | I08 preparation/provenance, I06 pins, Sharing/fallback, actual AR/camera/privacy |Vẫn là bottleneck tuần4–6; không có evidence đủ để hứa freeze. |
| Member4 | Admin Order/Fulfillment, commercial account status, P1 notifications nếu deferred | Independent prep/device runs, quality/evidence, existing Admin surfaces, I15→I16, I19/I20 |Capacity freed có thể support acceptance; transfer chỉ là proposal, không tự đổi owners. |

**Freeze pass conditions:** CR/SRS/WBS applicability approved; I07 accepted; actual rendered-target preparation và immutable capture/pins/replay hoàn tất; new version Sharing/fallback/security accepted; supported-device AR recognition và independent/manual proofs có thật; revised14.1/I15/I16 complete; I17 deferral approved. End-week6 không được gắn Done nếu thiếu gate hoặc mới có mocks/recordings.

**INFERRED:** Proposal B giảm mandatory external-provider/operational branches so với Baseline A, giữ I00–I07 capabilities bằng bounded adapters. **UNKNOWN:** liệu phần giảm bù đủ added snapshot/migration/device effort trong remaining real capacity. Team cần estimate slices, available hours, review slots, device access và run early integration/device trial. Nếu không fit trước freeze, Lead/lecturer phải rebaseline window/capacity hoặc phê duyệt scope khác; không tự hạ AR/security/UX gate hoặc kéo feature mới sang week7 dưới tên hardening.
