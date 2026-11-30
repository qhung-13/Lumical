# I14 — Account Views

Revision: **2026-11-23 — active planning baseline**. Status: **TODO**; planning updated, implementation chưa bắt đầu trong task này. Không suy DONE từ proposal, task description hoặc merged predecessor.

## Priority

P0 Core / P1 Commerce. Scope direction và Commerce/I17 deferral đã được Project Lead xác nhận trong user request; không xin lại scope approval. Technical decisions còn mở nằm trong [decision gates](REPLANNING_I08_I20.md#h-decisions-remaining).

## Primary Owner

MEMBER_2

## Reviewer

LEAD final review mọi implementation PR. LEAD-owned work cần ít nhất một independent teammate; giữ [review rules](README.md#review-rules).

## Supporting Members

MEMBER_4, MEMBER_3, LEAD. Primary ownership mỗi old Pxx giữ nguyên.

## Objective and Scope

My Projects, lifecycle actions, owner Finalized Versions và active/revoked grant management; commercial history giữ P1 riêng.

## Explicit Exclusions

P0 không gồm Order/Payment/Fulfillment history, resume payment/reorder; không thay I14-P03/P04 bằng feature mới.

## Dependencies

- Hard dependencies / acceptance admission: [I05](I05-calendar-project-twelve-months.md); [I09-R2](I09-R2-independent-finalization.md); [I11](I11-recipient-sharing-and-fallback.md); [I02](I02-identity-and-sessions.md).
- Technical admission: reviewed relevant API/DB/lifecycle contracts; [baseline reconciliation](REPLANNING_I08_I20.md#g-technical-integration-risks). Đây không phải yêu cầu xác nhận lại product scope.
- Soft dependencies / parallel: preview/client fixtures, i18n/theme/a11y và integration test design theo approved DTOs. Final acceptance cần integrated artifacts thật; contracts trước dependent implementation.
- Blocks: xem complete [dependency graph](../docs/ROADMAP.md#4-dependency-overview), không có Commerce predecessor cho P0.

## Expected API and DB Impact

Own Project list/deletion eligibility adaptation; new version list/detail và grant metadata consumers. P1 Order/payment routes giữ trong deferred tasks.

## Task Disposition and Traceability

Original title/scope/owner/status/acceptance được giữ nguyên trong [R04 history](history/R04-before-I08-I20-replanning/I14-account-views.md). History không có hiệu lực điều khiển current scope. Mỗi dòng dưới là current disposition, không thay task identity bằng nghiệp vụ khác.

| Task | Disposition | Priority | Original owner | Change |
| --- | --- | --- | --- | --- |
| I14-P01 | MODIFY | P0 | MEMBER_2 | Giữ outcome/ownership, cập nhật revised Core subject/acceptance. |
| I14-P02 | MODIFY | P0 | MEMBER_2 | Giữ outcome/ownership, cập nhật revised Core subject/acceptance. |
| I14-P03 | DEFER | P1 | MEMBER_4 | Commerce nguyên identity; original acceptance giữ trong history. |
| I14-P04 | DEFER | P1 | MEMBER_2 | Commerce nguyên identity; original acceptance giữ trong history. |
| I14-P05 | MODIFY | P0 | MEMBER_3 | Giữ outcome/ownership, cập nhật revised Core subject/acceptance. |

## Work Breakdown

<a id="i14-p01"></a>

### I14-P01 — Account navigation and actor-scoped queries

- Disposition: **MODIFY**. Priority: **P0**. Status: **TODO**.
- Owner: MEMBER_2. Reviewer: LEAD; LEAD-owned work cần independent teammate review.
- Supporting Members: inherited từ milestone, giới hạn theo module bị ảnh hưởng; không đổi primary owner.
- Hard prerequisites: Milestone hard gates; contract review trước dependent integration. Inherited milestone gates áp dụng cho integrated acceptance.
- Parallel / soft dependencies: contract fixtures, i18n/a11y và test design có thể chuẩn bị sớm; chỉ integrate sau prerequisites. Một owner không được tính đồng thời hai task.

**Objective, scope và implementation deliverables:** Safe principal bootstrap, own Project/version/grant query scopes; commercial queries retained P1.

**Expected API/DB impact:** Theo milestone impact bên trên, chỉ phần task này. DTO/DDL/permission/retention changes phải được review trước consumer; không implementation trong planning revision.

**Testing requirements:** API/Query cache isolation và contract fixtures.

**Acceptance criteria:**

- [ ] Owner scope trước filter/paging; cross-owner safe 404.
- [ ] Latest draft tách historical version IDs và grant state.
- [ ] Logout/actor switch/disable clear private cache; no localStorage private state.

**Explicit exclusions:** P0 không gồm Order/Payment/Fulfillment history, resume payment/reorder; không thay I14-P03/P04 bằng feature mới.

**Integration risks / review focus:** Latest draft hiển thị như historical version; private cache giữa actors; deletion eligibility chỉ xét Order; commerce status trở thành Core gate. Test evidence phải phân biệt mocked/DB/API/provider/device/manual layers.

**Definition of Done:** Deliverable và các checks trên được review, đúng API/DB contract, relevant static/contract/regression gates pass và evidence thật được ghi; task này chưa DONE. Parent gate chỉ accepted khi tất cả P0 slices và required manual/device evidence đủ.

---

<a id="i14-p02"></a>

### I14-P02 — Own Project list and lifecycle continuity

- Disposition: **MODIFY**. Priority: **P0**. Status: **TODO**.
- Owner: MEMBER_2. Reviewer: LEAD; LEAD-owned work cần independent teammate review.
- Supporting Members: inherited từ milestone, giới hạn theo module bị ảnh hưởng; không đổi primary owner.
- Hard prerequisites: I14-P01. Inherited milestone gates áp dụng cho integrated acceptance.
- Parallel / soft dependencies: contract fixtures, i18n/a11y và test design có thể chuẩn bị sớm; chỉ integrate sau prerequisites. Một owner không được tính đồng thời hai task.

**Objective, scope và implementation deliverables:** Working/Archived list, loading/empty/error và I05 lifecycle actions với new retained-history eligibility.

**Expected API/DB impact:** Theo milestone impact bên trên, chỉ phần task này. DTO/DDL/permission/retention changes phải được review trước consumer; không implementation trong planning revision.

**Testing requirements:** Owner UI + project-delete-vs-finalize API/DB race và I05 regression.

**Acceptance criteria:**

- [ ] Open/archive/restore giữ version references và existing grant semantics.
- [ ] Delete precheck/confirmation dựa both Order và retained version history; server recheck atomic.
- [ ] No historic content lost; policy DG-02 settled trước delete adaptation.

**Explicit exclusions:** P0 không gồm Order/Payment/Fulfillment history, resume payment/reorder; không thay I14-P03/P04 bằng feature mới.

**Integration risks / review focus:** Latest draft hiển thị như historical version; private cache giữa actors; deletion eligibility chỉ xét Order; commerce status trở thành Core gate. Test evidence phải phân biệt mocked/DB/API/provider/device/manual layers.

**Definition of Done:** Deliverable và các checks trên được review, đúng API/DB contract, relevant static/contract/regression gates pass và evidence thật được ghi; task này chưa DONE. Parent gate chỉ accepted khi tất cả P0 slices và required manual/device evidence đủ.

---

<a id="i14-p03"></a>

### I14-P03 — Order/payment/demo progress operational view

- Disposition: **DEFER**. Priority: **P1**. Status: **DEFERRED**.
- Owner: MEMBER_4. Reviewer: LEAD; LEAD-owned work cần independent teammate review.
- Supporting Members: inherited từ milestone, giới hạn theo module bị ảnh hưởng; không đổi primary owner.
- Hard prerequisites: Milestone hard gates; contract review trước dependent integration. Inherited milestone gates áp dụng cho integrated acceptance.
- Parallel / soft dependencies: contract fixtures, i18n/a11y và test design có thể chuẩn bị sớm; chỉ integrate sau prerequisites. Một owner không được tính đồng thời hai task.

**Objective, scope và implementation deliverables:** Own commercial history/detail, fixed Order snapshot, attempt và Fulfillment status. Giữ nguyên original task trong P1 history.

**Expected API/DB impact:** Theo milestone impact bên trên, chỉ phần task này. DTO/DDL/permission/retention changes phải được review trước consumer; không implementation trong planning revision.

**Testing requirements:** Original Commerce acceptance được giữ ở archived I14-P03, sẽ thực hiện cùng P1.

**Acceptance criteria:**

- [ ] Owner-only historical Order/payment display.
- [ ] Verified payment tách simulated Fulfillment.
- [ ] Unpaid/error/loading states trung thực khi P1 được thực hiện.

**Explicit exclusions:** P0 không gồm Order/Payment/Fulfillment history, resume payment/reorder; không thay I14-P03/P04 bằng feature mới.

**Integration risks / review focus:** Latest draft hiển thị như historical version; private cache giữa actors; deletion eligibility chỉ xét Order; commerce status trở thành Core gate. Test evidence phải phân biệt mocked/DB/API/provider/device/manual layers.

**Definition of Done:** Deliverable và các checks trên được review, đúng API/DB contract, relevant static/contract/regression gates pass và evidence thật được ghi; task này chưa DONE. P1 không block Core acceptance.

---

<a id="i14-p04"></a>

### I14-P04 — Resume payment and deliberate reorder navigation

- Disposition: **DEFER**. Priority: **P1**. Status: **DEFERRED**.
- Owner: MEMBER_2. Reviewer: LEAD; LEAD-owned work cần independent teammate review.
- Supporting Members: inherited từ milestone, giới hạn theo module bị ảnh hưởng; không đổi primary owner.
- Hard prerequisites: Milestone hard gates; contract review trước dependent integration. Inherited milestone gates áp dụng cho integrated acceptance.
- Parallel / soft dependencies: contract fixtures, i18n/a11y và test design có thể chuẩn bị sớm; chỉ integrate sau prerequisites. Một owner không được tính đồng thời hai task.

**Objective, scope và implementation deliverables:** Same-Order payment resume/retry và deliberate reorder sau explicit confirmation. Không đổi task này thành Finalize.

**Expected API/DB impact:** Theo milestone impact bên trên, chỉ phần task này. DTO/DDL/permission/retention changes phải được review trước consumer; không implementation trong planning revision.

**Testing requirements:** Original I14-P04 Commerce component/API acceptance giữ P1.

**Acceptance criteria:**

- [ ] Resume cùng unpaid Order intent.
- [ ] Changed/new reorder cần deliberate confirmation và đúng slot eligibility.
- [ ] Failed/cancelled/uncertain result không giả success.

**Explicit exclusions:** P0 không gồm Order/Payment/Fulfillment history, resume payment/reorder; không thay I14-P03/P04 bằng feature mới.

**Integration risks / review focus:** Latest draft hiển thị như historical version; private cache giữa actors; deletion eligibility chỉ xét Order; commerce status trở thành Core gate. Test evidence phải phân biệt mocked/DB/API/provider/device/manual layers.

**Definition of Done:** Deliverable và các checks trên được review, đúng API/DB contract, relevant static/contract/regression gates pass và evidence thật được ghi; task này chưa DONE. P1 không block Core acceptance.

---

<a id="i14-p05"></a>

### I14-P05 — Returning workflow and privacy acceptance

- Disposition: **MODIFY**. Priority: **P0**. Status: **TODO**.
- Owner: MEMBER_3. Reviewer: LEAD; LEAD-owned work cần independent teammate review.
- Supporting Members: inherited từ milestone, giới hạn theo module bị ảnh hưởng; không đổi primary owner.
- Hard prerequisites: I14-P01, I14-P02, I14-R2-P01. Inherited milestone gates áp dụng cho integrated acceptance.
- Parallel / soft dependencies: contract fixtures, i18n/a11y và test design có thể chuẩn bị sớm; chỉ integrate sau prerequisites. Một owner không được tính đồng thời hai task.

**Objective, scope và implementation deliverables:** Two-owner Project/version/grant continuity, historical content after edits và cache clearing; commerce regression deferred.

**Expected API/DB impact:** Theo milestone impact bên trên, chỉ phần task này. DTO/DDL/permission/retention changes phải được review trước consumer; không implementation trong planning revision.

**Testing requirements:** Core browser/API two-actor/version scenarios, Commerce cases chạy riêng P1.

**Acceptance criteria:**

- [ ] Core return/edit/finalized-content/share flow không dùng Payment.
- [ ] V1/V2 details và active/revoked controls không leak cross-owner content.
- [ ] Archived/restore/delete feedback đúng; logout/private cache behavior pass.

**Explicit exclusions:** P0 không gồm Order/Payment/Fulfillment history, resume payment/reorder; không thay I14-P03/P04 bằng feature mới.

**Integration risks / review focus:** Latest draft hiển thị như historical version; private cache giữa actors; deletion eligibility chỉ xét Order; commerce status trở thành Core gate. Test evidence phải phân biệt mocked/DB/API/provider/device/manual layers.

**Definition of Done:** Deliverable và các checks trên được review, đúng API/DB contract, relevant static/contract/regression gates pass và evidence thật được ghi; task này chưa DONE. Parent gate chỉ accepted khi tất cả P0 slices và required manual/device evidence đủ.

---

<a id="i14-r2-p01"></a>

### I14-R2-P01 — Owner Finalized Versions and Share management

- Disposition: **NEW**. Priority: **P0**. Status: **TODO**.
- Owner: MEMBER_2. Reviewer: LEAD; LEAD-owned work cần independent teammate review.
- Supporting Members: inherited từ milestone, giới hạn theo module bị ảnh hưởng; không đổi primary owner.
- Hard prerequisites: I14-P01, CR-S04, CR-S05, I11-P04. Inherited milestone gates áp dụng cho integrated acceptance.
- Parallel / soft dependencies: contract fixtures, i18n/a11y và test design có thể chuẩn bị sớm; chỉ integrate sau prerequisites. Một owner không được tính đồng thời hai task.

**Objective, scope và implementation deliverables:** NEW task: list/detail immutable V1/V2, owner retained-content access, select version và active/revoked grant controls; phối hợp I11-P04, không tái sử dụng I14-P03/P04.

**Expected API/DB impact:** Theo milestone impact bên trên, chỉ phần task này. DTO/DDL/permission/retention changes phải được review trước consumer; không implementation trong planning revision.

**Testing requirements:** Owner two-version UI/API integration, unauthorized historical-media read và logout regression.

**Acceptance criteria:**

- [ ] Owner đọc đúng captured version không cần grant hoặc payment.
- [ ] Source revision/latest draft khác history; tạo V2 không chuyển G1.
- [ ] Revoke/rotate/archived/disabled feedback và cache isolation đúng reviewed contracts.

**Explicit exclusions:** P0 không gồm Order/Payment/Fulfillment history, resume payment/reorder; không thay I14-P03/P04 bằng feature mới.

**Integration risks / review focus:** Latest draft hiển thị như historical version; private cache giữa actors; deletion eligibility chỉ xét Order; commerce status trở thành Core gate. Test evidence phải phân biệt mocked/DB/API/provider/device/manual layers.

**Definition of Done:** Deliverable và các checks trên được review, đúng API/DB contract, relevant static/contract/regression gates pass và evidence thật được ghi; task này chưa DONE. Parent gate chỉ accepted khi tất cả P0 slices và required manual/device evidence đủ.

## Testing Requirements

Meaningful tests đi cùng từng implementation PR, không chờ final hardening. Unit/domain, disposable PostgreSQL atomicity/concurrency/blank+upgrade, runtime API projection/preconditions và owner UI; I02/I05/I06 regression. Fake adapters không chứng minh genuine preparation/recognition/provider privacy. No tests được chạy hoặc claim pass bởi planning text.

## Acceptance Criteria

- [ ] Own-only Project/Version/Grant lists/details có paging/empty/error/retry; Working/Archived continuity đúng.
- [ ] Chọn V1 hay V2 mở đúng captured content/source revision, owner access không cần share hay payment.
- [ ] Archive/restore/delete eligibility phản ánh retained versions; active/revoked grants có explicit rotate/revoke feedback và version identity.
- [ ] Logout/actor change/disable xóa private cache; Core suite chạy khi Commerce chưa configure.
- [ ] I14-P03/P04 giữ backlog P1; P0 acceptance không phụ thuộc chúng.

## Integration Risks

Latest draft hiển thị như historical version; private cache giữa actors; deletion eligibility chỉ xét Order; commerce status trở thành Core gate. Decision gates và mitigations: [integration register](REPLANNING_I08_I20.md#g-technical-integration-risks).

## Integration and Merge Order

Pxx prerequisites phía trên là partial order. Domain/ports/DTOs review trước adapter/UI integration; tests đi cùng task. Final acceptance chờ milestone hard gates. I15/I16 và documentation draft chuẩn bị liên tục, không serialize mọi frontend task theo graph.

## Definition of Done

Tất cả P0 task checks và milestone acceptance có observable evidence; affected static/typecheck/lint/build/contract/DB/E2E checks đúng lớp pass; no secret/private data leak; VI/EN/theme/a11y regression; LEAD final review và independent review cho LEAD-owned work. Actual provider/device/manual requirements chưa đủ thì không DONE. P1 portions chỉ accepted trong P1 branch, không chặn Core. Không commit/push/migration/provider operation trong planning task.

## Sources

[Current roadmap](../docs/ROADMAP.md), [latest academic source manifest and reconciliation](REPLANNING_I08_I20.md#a-current-planning-state), [requirements traceability](REQUIREMENTS_TRACEABILITY_R2.md), [historical CR crosswalk](../docs/proposals/CR-LUMICAL-01/ACADEMIC_CROSSWALK.md). CR scope-approval requests cũ đã được current user direction supersede; unresolved technical choices vẫn cần review.
