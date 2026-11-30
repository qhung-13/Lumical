# I19 — Final Integration, Security & E2E Hardening

Revision: **2026-11-23 — active planning baseline**. Status: **TODO**; planning updated, implementation chưa bắt đầu trong task này. Không suy DONE từ proposal, task description hoặc merged predecessor.

## Priority

P0. Scope direction và Commerce/I17 deferral đã được Project Lead xác nhận trong user request; không xin lại scope approval. Technical decisions còn mở nằm trong [decision gates](REPLANNING_I08_I20.md#h-decisions-remaining).

## Primary Owner

MEMBER_4

## Reviewer

LEAD final review mọi implementation PR. LEAD-owned work cần ít nhất một independent teammate; giữ [review rules](README.md#review-rules).

## Supporting Members

LEAD, MEMBER_2, MEMBER_3. Primary ownership mỗi old Pxx giữ nguyên.

## Objective and Scope

Nghiệm thu Create Calendar → Personalize → Preview → Finalize → Share → Recipient AR; toàn bộ applicable FR/NFR/UC và security/history/concurrency.

## Explicit Exclusions

Không bắt PayPal settlement, Commerce Fulfillment hay I17/P2 cho Core; không xóa Commerce DB regression đã có.

## Dependencies

- Hard dependencies / acceptance admission: [I12](I12-ar-signature-experience.md); [I14](I14-account-views.md); [I15](I15-vi-en-theme-hardening.md); [I16](I16-accessibility-responsive-hardening.md).
- Technical admission: reviewed relevant API/DB/lifecycle contracts; [baseline reconciliation](REPLANNING_I08_I20.md#g-technical-integration-risks). Đây không phải yêu cầu xác nhận lại product scope.
- Soft dependencies / parallel: preview/client fixtures, i18n/theme/a11y và integration test design theo approved DTOs. Final acceptance cần integrated artifacts thật; contracts trước dependent implementation.
- Blocks: xem complete [dependency graph](../docs/ROADMAP.md#4-dependency-overview), không có Commerce predecessor cho P0.

## Expected API and DB Impact

Core live E2E/register và reviewed contract/migration evidence; fixes giới hạn feature đã approved, không thêm scope.

## Task Disposition and Traceability

Original title/scope/owner/status/acceptance được giữ nguyên trong [R04 history](history/R04-before-I08-I20-replanning/I19-final-e2e-security-demo-hardening.md). History không có hiệu lực điều khiển current scope. Mỗi dòng dưới là current disposition, không thay task identity bằng nghiệp vụ khác.

| Task | Disposition | Priority | Original owner | Change |
| --- | --- | --- | --- | --- |
| I19-P01 | MODIFY | P0 | MEMBER_4 | Giữ outcome/ownership, cập nhật revised Core subject/acceptance. |
| I19-P02 | MODIFY | P0 | LEAD | Core/history/security giữ P0; Commerce-specific regression DEFER P1. |
| I19-P03 | MODIFY | P0 | MEMBER_2 | Core/history/security giữ P0; Commerce-specific regression DEFER P1. |
| I19-P04 | MODIFY | P0 | MEMBER_3 | Giữ outcome/ownership, cập nhật revised Core subject/acceptance. |
| I19-P05 | MODIFY | P0 | MEMBER_4 | Core/history/security giữ P0; Commerce-specific regression DEFER P1. |
| I19-P06 | MODIFY | P0 | MEMBER_4 | Giữ outcome/ownership, cập nhật revised Core subject/acceptance. |
| I19-P07 | MODIFY | P0 | MEMBER_4 | Giữ outcome/ownership, cập nhật revised Core subject/acceptance. |

## Work Breakdown

<a id="i19-p01"></a>

### I19-P01 — Final scenario and invariant evidence register

- Disposition: **MODIFY**. Priority: **P0**. Status: **TODO**.
- Owner: MEMBER_4. Reviewer: LEAD; LEAD-owned work cần independent teammate review.
- Supporting Members: inherited từ milestone, giới hạn theo module bị ảnh hưởng; không đổi primary owner.
- Hard prerequisites: Milestone hard gates; contract review trước dependent integration. Inherited milestone gates áp dụng cho integrated acceptance.
- Parallel / soft dependencies: contract fixtures, i18n/a11y và test design có thể chuẩn bị sớm; chỉ integrate sau prerequisites. Một owner không được tính đồng thời hai task.

**Objective, scope và implementation deliverables:** Map all FR/NFR/UC và retained INV/T IDs tới Core/P1 applicability, owner/layer/result; deterministic synthetic demo.

**Expected API/DB impact:** Theo milestone impact bên trên, chỉ phần task này. DTO/DDL/permission/retention changes phải được review trước consumer; không implementation trong planning revision.

**Testing requirements:** Traceability/static review; final feature tests mapped by exact ID.

**Acceptance criteria:**

- [ ] Core journey và all 53 academic identifiers have evidence targets.
- [ ] INV/T commerce rows preserved P1, adapted snapshot/privacy rows explicit.
- [ ] No empty/not-tested item được ghi PASS/DONE.

**Explicit exclusions:** Không bắt PayPal settlement, Commerce Fulfillment hay I17/P2 cho Core; không xóa Commerce DB regression đã có.

**Integration risks / review focus:** Mock E2E bị ghi thành provider/device acceptance; pending human evidence bị suy từ merge; unsupported schedule/freeze claim. Test evidence phải phân biệt mocked/DB/API/provider/device/manual layers.

**Definition of Done:** Deliverable và các checks trên được review, đúng API/DB contract, relevant static/contract/regression gates pass và evidence thật được ghi; task này chưa DONE. Parent gate chỉ accepted khi tất cả P0 slices và required manual/device evidence đủ.

---

<a id="i19-p02"></a>

### I19-P02 — Core Finalization and security regression fixes

- Disposition: **MODIFY**. Priority: **P0**. Status: **TODO**.
- Owner: LEAD. Reviewer: LEAD; LEAD-owned work cần independent teammate review.
- Supporting Members: inherited từ milestone, giới hạn theo module bị ảnh hưởng; không đổi primary owner.
- Hard prerequisites: I19-P01. Inherited milestone gates áp dụng cho integrated acceptance.
- Parallel / soft dependencies: contract fixtures, i18n/a11y và test design có thể chuẩn bị sớm; chỉ integrate sau prerequisites. Một owner không được tính đồng thời hai task.

**Objective, scope và implementation deliverables:** Giữ core/security/history/concurrency lineage của P02; Commerce payment/pricing/provider portion DEFER P1.

**Expected API/DB impact:** Theo milestone impact bên trên, chỉ phần task này. DTO/DDL/permission/retention changes phải được review trước consumer; không implementation trong planning revision.

**Testing requirements:** Real PostgreSQL barriers + API/security; Commerce existing persistence guards vẫn regression.

**Acceptance criteria:**

- [ ] Auth/CSRF/role boundaries và safe logs/projections pass.
- [ ] Atomic snapshot/replay/stale/capture-vs-edit/cleanup/delete races pass.
- [ ] Grant generation/disable/eligible restore và I02/I05/I06 regression pass.

**Explicit exclusions:** Không bắt PayPal settlement, Commerce Fulfillment hay I17/P2 cho Core; không xóa Commerce DB regression đã có.

**Integration risks / review focus:** Mock E2E bị ghi thành provider/device acceptance; pending human evidence bị suy từ merge; unsupported schedule/freeze claim. Test evidence phải phân biệt mocked/DB/API/provider/device/manual layers.

**Definition of Done:** Deliverable và các checks trên được review, đúng API/DB contract, relevant static/contract/regression gates pass và evidence thật được ghi; task này chưa DONE. Parent gate chỉ accepted khi tất cả P0 slices và required manual/device evidence đủ.

---

<a id="i19-p03"></a>

### I19-P03 — Creation, Finalization and account E2E regression fixes

- Disposition: **MODIFY**. Priority: **P0**. Status: **TODO**.
- Owner: MEMBER_2. Reviewer: LEAD; LEAD-owned work cần independent teammate review.
- Supporting Members: inherited từ milestone, giới hạn theo module bị ảnh hưởng; không đổi primary owner.
- Hard prerequisites: I19-P01. Inherited milestone gates áp dụng cho integrated acceptance.
- Parallel / soft dependencies: contract fixtures, i18n/a11y và test design có thể chuẩn bị sớm; chỉ integrate sau prerequisites. Một owner không được tính đồng thời hai task.

**Objective, scope và implementation deliverables:** Discover→create→12 Months→personalize→Preview→Finalize→Versions/Share; Checkout E2E retained P1.

**Expected API/DB impact:** Theo milestone impact bên trên, chỉ phần task này. DTO/DDL/permission/retention changes phải được review trước consumer; không implementation trong planning revision.

**Testing requirements:** Live Core browser→Next→Nest→PostgreSQL E2E; mocks labelled.

**Acceptance criteria:**

- [ ] Zero Special Dates valid; official demo includes one date.
- [ ] Incomplete draft and stale review handled honestly without lost drafts.
- [ ] Two versions/owner account/cache/locales/themes/accessibility regression pass.

**Explicit exclusions:** Không bắt PayPal settlement, Commerce Fulfillment hay I17/P2 cho Core; không xóa Commerce DB regression đã có.

**Integration risks / review focus:** Mock E2E bị ghi thành provider/device acceptance; pending human evidence bị suy từ merge; unsupported schedule/freeze claim. Test evidence phải phân biệt mocked/DB/API/provider/device/manual layers.

**Definition of Done:** Deliverable và các checks trên được review, đúng API/DB contract, relevant static/contract/regression gates pass và evidence thật được ghi; task này chưa DONE. Parent gate chỉ accepted khi tất cả P0 slices và required manual/device evidence đủ.

---

<a id="i19-p04"></a>

### I19-P04 — Media, Sharing and genuine AR regression fixes

- Disposition: **MODIFY**. Priority: **P0**. Status: **TODO**.
- Owner: MEMBER_3. Reviewer: LEAD; LEAD-owned work cần independent teammate review.
- Supporting Members: inherited từ milestone, giới hạn theo module bị ảnh hưởng; không đổi primary owner.
- Hard prerequisites: I19-P01. Inherited milestone gates áp dụng cho integrated acceptance.
- Parallel / soft dependencies: contract fixtures, i18n/a11y và test design có thể chuẩn bị sớm; chỉ integrate sau prerequisites. Một owner không được tính đồng thời hai task.

**Objective, scope và implementation deliverables:** Private originals/derivatives, version-bound streams/artifacts, genuine recognition/history/fallback/revoke.

**Expected API/DB impact:** Theo milestone impact bên trên, chỉ phần task này. DTO/DDL/permission/retention changes phải được review trước consumer; không implementation trong planning revision.

**Testing requirements:** Existing provider evidence applicability review + future actual device/API/DB tests, no new provider run in planning.

**Acceptance criteria:**

- [ ] Private media access denied anonymously and cross-version.
- [ ] Actual supported-device scan/fallback and wrong-target cases have evidence.
- [ ] Retained source/media/artifact stays stable after edits and V2; subsequent revoke deny.

**Explicit exclusions:** Không bắt PayPal settlement, Commerce Fulfillment hay I17/P2 cho Core; không xóa Commerce DB regression đã có.

**Integration risks / review focus:** Mock E2E bị ghi thành provider/device acceptance; pending human evidence bị suy từ merge; unsupported schedule/freeze claim. Test evidence phải phân biệt mocked/DB/API/provider/device/manual layers.

**Definition of Done:** Deliverable và các checks trên được review, đúng API/DB contract, relevant static/contract/regression gates pass và evidence thật được ghi; task này chưa DONE. Parent gate chỉ accepted khi tất cả P0 slices và required manual/device evidence đủ.

---

<a id="i19-p05"></a>

### I19-P05 — Admin, accessibility and responsive regression fixes

- Disposition: **MODIFY**. Priority: **P0**. Status: **TODO**.
- Owner: MEMBER_4. Reviewer: LEAD; LEAD-owned work cần independent teammate review.
- Supporting Members: inherited từ milestone, giới hạn theo module bị ảnh hưởng; không đổi primary owner.
- Hard prerequisites: I19-P01. Inherited milestone gates áp dụng cho integrated acceptance.
- Parallel / soft dependencies: contract fixtures, i18n/a11y và test design có thể chuẩn bị sớm; chỉ integrate sau prerequisites. Một owner không được tính đồng thời hai task.

**Objective, scope và implementation deliverables:** Retained Admin Template/Account Status, Core VI/EN/themes, 320px/200%, axe/manual focus; Fulfillment/inspection portion P1.

**Expected API/DB impact:** Theo milestone impact bên trên, chỉ phần task này. DTO/DDL/permission/retention changes phải được review trước consumer; không implementation trong planning revision.

**Testing requirements:** Core Admin/API/privacy plus automated/manual a11y/visual.

**Acceptance criteria:**

- [ ] Template publish/availability audit and account disable/restore stay P0.
- [ ] No Admin blanket draft/media access or manual paid override.
- [ ] Full Core common gate evidence complete, unresolved exceptions reviewed.

**Explicit exclusions:** Không bắt PayPal settlement, Commerce Fulfillment hay I17/P2 cho Core; không xóa Commerce DB regression đã có.

**Integration risks / review focus:** Mock E2E bị ghi thành provider/device acceptance; pending human evidence bị suy từ merge; unsupported schedule/freeze claim. Test evidence phải phân biệt mocked/DB/API/provider/device/manual layers.

**Definition of Done:** Deliverable và các checks trên được review, đúng API/DB contract, relevant static/contract/regression gates pass và evidence thật được ghi; task này chưa DONE. Parent gate chỉ accepted khi tất cả P0 slices và required manual/device evidence đủ.

---

<a id="i19-p06"></a>

### I19-P06 — Docker and clean-setup reproducibility proof

- Disposition: **MODIFY**. Priority: **P0**. Status: **TODO**.
- Owner: MEMBER_4. Reviewer: LEAD; LEAD-owned work cần independent teammate review.
- Supporting Members: inherited từ milestone, giới hạn theo module bị ảnh hưởng; không đổi primary owner.
- Hard prerequisites: I19-P01. Inherited milestone gates áp dụng cho integrated acceptance.
- Parallel / soft dependencies: contract fixtures, i18n/a11y và test design có thể chuẩn bị sớm; chỉ integrate sau prerequisites. Một owner không được tính đồng thời hai task.

**Objective, scope và implementation deliverables:** Pinned frozen install, empty/upgrade migrations with legacy fixtures, synthetic seed và clean Core startup.

**Expected API/DB impact:** Theo milestone impact bên trên, chỉ phần task này. DTO/DDL/permission/retention changes phải được review trước consumer; không implementation trong planning revision.

**Testing requirements:** Disposable PostgreSQL + clean install/build/Compose smoke in future implementation; chưa run ở planning.

**Acceptance criteria:**

- [ ] New additive migrations preserve applied history/Commerce constraints.
- [ ] Core smoke needs no PayPal credential/settlement.
- [ ] Another member reproduces exact commit/toolchain, records failures honestly.

**Explicit exclusions:** Không bắt PayPal settlement, Commerce Fulfillment hay I17/P2 cho Core; không xóa Commerce DB regression đã có.

**Integration risks / review focus:** Mock E2E bị ghi thành provider/device acceptance; pending human evidence bị suy từ merge; unsupported schedule/freeze claim. Test evidence phải phân biệt mocked/DB/API/provider/device/manual layers.

**Definition of Done:** Deliverable và các checks trên được review, đúng API/DB contract, relevant static/contract/regression gates pass và evidence thật được ghi; task này chưa DONE. Parent gate chỉ accepted khi tất cả P0 slices và required manual/device evidence đủ.

---

<a id="i19-p07"></a>

### I19-P07 — Final acceptance, demo rehearsal and regression closure

- Disposition: **MODIFY**. Priority: **P0**. Status: **TODO**.
- Owner: MEMBER_4. Reviewer: LEAD; LEAD-owned work cần independent teammate review.
- Supporting Members: inherited từ milestone, giới hạn theo module bị ảnh hưởng; không đổi primary owner.
- Hard prerequisites: I19-P02, I19-P03, I19-P04, I19-P05, I19-P06. Inherited milestone gates áp dụng cho integrated acceptance.
- Parallel / soft dependencies: contract fixtures, i18n/a11y và test design có thể chuẩn bị sớm; chỉ integrate sau prerequisites. Một owner không được tính đồng thời hai task.

**Objective, scope và implementation deliverables:** All-owner Core rehearsal, actual genuine AR/manual/privacy evidence and independent/final review.

**Expected API/DB impact:** Theo milestone impact bên trên, chỉ phần task này. DTO/DDL/permission/retention changes phải được review trước consumer; không implementation trong planning revision.

**Testing requirements:** Final required pnpm verify/contract/DB/E2E/device/manual checks per changed scope, actual results only.

**Acceptance criteria:**

- [ ] Required Core gates/evidence accepted, severe findings closed.
- [ ] No Payment/Fulfillment/I17/P2 prerequisite; P1 tests preserved.
- [ ] Recording labelled outage backup; cannot replace live acceptance or human reproduction.

**Explicit exclusions:** Không bắt PayPal settlement, Commerce Fulfillment hay I17/P2 cho Core; không xóa Commerce DB regression đã có.

**Integration risks / review focus:** Mock E2E bị ghi thành provider/device acceptance; pending human evidence bị suy từ merge; unsupported schedule/freeze claim. Test evidence phải phân biệt mocked/DB/API/provider/device/manual layers.

**Definition of Done:** Deliverable và các checks trên được review, đúng API/DB contract, relevant static/contract/regression gates pass và evidence thật được ghi; task này chưa DONE. Parent gate chỉ accepted khi tất cả P0 slices và required manual/device evidence đủ.

---


## Testing Requirements

Meaningful tests đi cùng từng implementation PR, không chờ final hardening. Relevant component/API/E2E/static/visual checks, manual keyboard/screen-reader/actual zoom và actual device evidence nơi applicable. Fake adapters không chứng minh genuine preparation/recognition/provider privacy. No tests được chạy hoặc claim pass bởi planning text.

## Acceptance Criteria

- [ ] Auth/owner isolation, đúng 12 Months, 0–4 images, zero dates Finalize hợp lệ và one-date official demo được test.
- [ ] V1/V2 stability, source/artifact/media retention, edit-vs-capture, cleanup/delete-vs-pin, idempotency/replay/stale conflict đều có DB/API evidence.
- [ ] Share create/revoke/rotate, generation/expiry, account suspend/eligible restore, privacy projection và GET/HEAD/Range được test.
- [ ] Genuine supported-device recognition, wrong/ambiguous target rejection, denied/unsupported fallback, camera/privacy/manual evidence có thật.
- [ ] VI/EN/theme/a11y/responsive, clean-setup và typed contract checks pass theo lớp; còn thiếu evidence thì chưa DONE.
- [ ] Core chạy với Payment/Order workflows chưa triển khai; Commerce E2E preserved P1 và existing persistence tests giữ nguyên.

## Integration Risks

Mock E2E bị ghi thành provider/device acceptance; pending human evidence bị suy từ merge; unsupported schedule/freeze claim. Decision gates và mitigations: [integration register](REPLANNING_I08_I20.md#g-technical-integration-risks).

## Integration and Merge Order

Pxx prerequisites phía trên là partial order. Domain/ports/DTOs review trước adapter/UI integration; tests đi cùng task. Final acceptance chờ milestone hard gates. I15/I16 và documentation draft chuẩn bị liên tục, không serialize mọi frontend task theo graph.

## Definition of Done

Tất cả P0 task checks và milestone acceptance có observable evidence; affected static/typecheck/lint/build/contract/DB/E2E checks đúng lớp pass; no secret/private data leak; VI/EN/theme/a11y regression; LEAD final review và independent review cho LEAD-owned work. Actual provider/device/manual requirements chưa đủ thì không DONE. P1 portions chỉ accepted trong P1 branch, không chặn Core. Không commit/push/migration/provider operation trong planning task.

## Sources

[Current roadmap](../docs/ROADMAP.md), [latest academic source manifest and reconciliation](REPLANNING_I08_I20.md#a-current-planning-state), [requirements traceability](REQUIREMENTS_TRACEABILITY_R2.md), [historical CR crosswalk](../docs/proposals/CR-LUMICAL-01/ACADEMIC_CROSSWALK.md). CR scope-approval requests cũ đã được current user direction supersede; unresolved technical choices vẫn cần review.
