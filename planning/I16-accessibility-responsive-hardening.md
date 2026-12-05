# I16 — Accessibility & Responsive Hardening

Revision: **2026-11-23 — active planning baseline**. Status: **TODO**; planning updated, implementation chưa bắt đầu trong task này. Không suy DONE từ proposal, task description hoặc merged predecessor.

## Priority

P0. Scope direction và Commerce/I17 deferral đã được Project Lead xác nhận trong user request; không xin lại scope approval. Technical decisions còn mở nằm trong [decision gates](REPLANNING_I08_I20.md#h-decisions-remaining).

## Primary Owner

MEMBER_4

## Reviewer

LEAD final review mọi implementation PR. LEAD-owned work cần ít nhất một independent teammate; giữ [review rules](README.md#review-rules).

## Supporting Members

MEMBER_2, MEMBER_3, LEAD. Primary ownership mỗi old Pxx giữ nguyên.

## Objective and Scope

Consolidate keyboard, semantics/focus, forms/feedback, 320px, 200% zoom, contrast, reduced motion và camera alternatives trên integrated Core.

## Explicit Exclusions

Không claim certification từ axe; Commerce remediation thuộc P1; không bỏ manual screen-reader/actual zoom evidence.

## Dependencies

- Hard dependencies / acceptance admission: [I15](I15-vi-en-theme-hardening.md); [I12](I12-ar-signature-experience.md); [I14](I14-account-views.md).
- Technical admission: reviewed relevant API/DB/lifecycle contracts; [baseline reconciliation](REPLANNING_I08_I20.md#g-technical-integration-risks). Đây không phải yêu cầu xác nhận lại product scope.
- Soft dependencies / parallel: preview/client fixtures, i18n/theme/a11y và integration test design theo approved DTOs. Final acceptance cần integrated artifacts thật; contracts trước dependent implementation.
- Blocks: xem complete [dependency graph](../docs/ROADMAP.md#4-dependency-overview), không có Commerce predecessor cho P0.

## Expected API and DB Impact

UI/semantic/interaction changes dự kiến; không schema/business rule. Error/focus contracts phải nhất quán với API.

## Task Disposition and Traceability

Original title/scope/owner/status/acceptance được giữ nguyên trong [R04 history](history/R04-before-I08-I20-replanning/I16-accessibility-responsive-hardening.md). History không có hiệu lực điều khiển current scope. Mỗi dòng dưới là current disposition, không thay task identity bằng nghiệp vụ khác.

| Task | Disposition | Priority | Original owner | Change |
| --- | --- | --- | --- | --- |
| I16-P01 | MODIFY | P0 | MEMBER_4 | Core accessibility giữ P0; Commerce portion DEFER P1. |
| I16-P02 | MODIFY | P0 | MEMBER_2 | Core accessibility giữ P0; Commerce portion DEFER P1. |
| I16-P03 | MODIFY | P0 | MEMBER_3 | Giữ outcome/ownership, cập nhật revised Core subject/acceptance. |
| I16-P04 | MODIFY | P0 | MEMBER_4 | Core accessibility giữ P0; Commerce portion DEFER P1. |
| I16-P05 | MODIFY | P0 | MEMBER_4 | Giữ outcome/ownership, cập nhật revised Core subject/acceptance. |

## Work Breakdown

<a id="i16-p01"></a>

### I16-P01 — Common-gate audit on integrated Core screens

- Disposition: **MODIFY**. Priority: **P0**. Status: **TODO**.
- Owner: MEMBER_4. Reviewer: LEAD; LEAD-owned work cần independent teammate review.
- Supporting Members: inherited từ milestone, giới hạn theo module bị ảnh hưởng; không đổi primary owner.
- Hard prerequisites: Milestone hard gates; contract review trước dependent integration. Inherited milestone gates áp dụng cho integrated acceptance.
- Parallel / soft dependencies: contract fixtures, i18n/a11y và test design có thể chuẩn bị sớm; chỉ integrate sau prerequisites. Một owner không được tính đồng thời hai task.

**Objective, scope và implementation deliverables:** Public/Studio/Preview/Finalize/Versions/Recipient/Admin P0 axe/visual + manual reading/focus/zoom/reflow/motion.

**Expected API/DB impact:** Theo milestone impact bên trên, chỉ phần task này. DTO/DDL/permission/retention changes phải được review trước consumer; không implementation trong planning revision.

**Testing requirements:** axe/Playwright + manual common-gate audit.

**Acceptance criteria:**

- [ ] Audit bao gồm Sharing và actual AR/fallback.
- [ ] Actual toolbar 200% và 320 CSS px recorded riêng text-resize automation.
- [ ] Keyboard/screen-reader findings có owner và evidence, không dùng axe thay manual.

**Explicit exclusions:** Không claim certification từ axe; Commerce remediation thuộc P1; không bỏ manual screen-reader/actual zoom evidence.

**Integration risks / review focus:** Axe pass che lỗi screen-reader/toolbar zoom; canvas không có readable alternative; camera overlay che exit; theme contrast regression. Test evidence phải phân biệt mocked/DB/API/provider/device/manual layers.

**Definition of Done:** Deliverable và các checks trên được review, đúng API/DB contract, relevant static/contract/regression gates pass và evidence thật được ghi; task này chưa DONE. Parent gate chỉ accepted khi tất cả P0 slices và required manual/device evidence đủ.

---

<a id="i16-p02"></a>

### I16-P02 — Product, Preview and Finalization accessibility fixes

- Disposition: **MODIFY**. Priority: **P0**. Status: **TODO**.
- Owner: MEMBER_2. Reviewer: LEAD; LEAD-owned work cần independent teammate review.
- Supporting Members: inherited từ milestone, giới hạn theo module bị ảnh hưởng; không đổi primary owner.
- Hard prerequisites: I16-P01. Inherited milestone gates áp dụng cho integrated acceptance.
- Parallel / soft dependencies: contract fixtures, i18n/a11y và test design có thể chuẩn bị sớm; chỉ integrate sau prerequisites. Một owner không được tính đồng thời hai task.

**Objective, scope và implementation deliverables:** Giữ product/preview/form focus lineage; checkout portion P1; Core Finalize uses shared error/feedback patterns.

**Expected API/DB impact:** Theo milestone impact bên trên, chỉ phần task này. DTO/DDL/permission/retention changes phải được review trước consumer; không implementation trong planning revision.

**Testing requirements:** Component keyboard/dialog tests + manual zoom/assistive review.

**Acceptance criteria:**

- [ ] Labels/error summary/month navigation/readable preview usable by keyboard.
- [ ] Finalize/revoke confirmations focus safe, status announcements persistent.
- [ ] Compact/zoom layout giữ save/confirm/exit actions.

**Explicit exclusions:** Không claim certification từ axe; Commerce remediation thuộc P1; không bỏ manual screen-reader/actual zoom evidence.

**Integration risks / review focus:** Axe pass che lỗi screen-reader/toolbar zoom; canvas không có readable alternative; camera overlay che exit; theme contrast regression. Test evidence phải phân biệt mocked/DB/API/provider/device/manual layers.

**Definition of Done:** Deliverable và các checks trên được review, đúng API/DB contract, relevant static/contract/regression gates pass và evidence thật được ghi; task này chưa DONE. Parent gate chỉ accepted khi tất cả P0 slices và required manual/device evidence đủ.

---

<a id="i16-p03"></a>

### I16-P03 — Media, camera and recipient accessibility fixes

- Disposition: **MODIFY**. Priority: **P0**. Status: **TODO**.
- Owner: MEMBER_3. Reviewer: LEAD; LEAD-owned work cần independent teammate review.
- Supporting Members: inherited từ milestone, giới hạn theo module bị ảnh hưởng; không đổi primary owner.
- Hard prerequisites: I16-P01. Inherited milestone gates áp dụng cho integrated acceptance.
- Parallel / soft dependencies: contract fixtures, i18n/a11y và test design có thể chuẩn bị sớm; chỉ integrate sau prerequisites. Một owner không được tính đồng thời hai task.

**Objective, scope và implementation deliverables:** Progress/file chooser/camera states, captions/transcripts, fallback, controls và reduced motion.

**Expected API/DB impact:** Theo milestone impact bên trên, chỉ phần task này. DTO/DDL/permission/retention changes phải được review trước consumer; không implementation trong planning revision.

**Testing requirements:** Manual camera/fallback keyboard/screen-reader + component state tests.

**Acceptance criteria:**

- [ ] Explicit accessible Start/Stop/help, no camera-only dead end.
- [ ] Same meaningful content readable without recognition/audio autoplay.
- [ ] Focus/status/reduced motion/overlay targets usable on actual device.

**Explicit exclusions:** Không claim certification từ axe; Commerce remediation thuộc P1; không bỏ manual screen-reader/actual zoom evidence.

**Integration risks / review focus:** Axe pass che lỗi screen-reader/toolbar zoom; canvas không có readable alternative; camera overlay che exit; theme contrast regression. Test evidence phải phân biệt mocked/DB/API/provider/device/manual layers.

**Definition of Done:** Deliverable và các checks trên được review, đúng API/DB contract, relevant static/contract/regression gates pass và evidence thật được ghi; task này chưa DONE. Parent gate chỉ accepted khi tất cả P0 slices và required manual/device evidence đủ.

---

<a id="i16-p04"></a>

### I16-P04 — Admin and account responsive operational fixes

- Disposition: **MODIFY**. Priority: **P0**. Status: **TODO**.
- Owner: MEMBER_4. Reviewer: LEAD; LEAD-owned work cần independent teammate review.
- Supporting Members: inherited từ milestone, giới hạn theo module bị ảnh hưởng; không đổi primary owner.
- Hard prerequisites: I16-P01. Inherited milestone gates áp dụng cho integrated acceptance.
- Parallel / soft dependencies: contract fixtures, i18n/a11y và test design có thể chuẩn bị sớm; chỉ integrate sau prerequisites. Một owner không được tính đồng thời hai task.

**Objective, scope và implementation deliverables:** Core Templates/Account Status, Project/version/grant list/table and action feedback; Commerce operational portion P1.

**Expected API/DB impact:** Theo milestone impact bên trên, chỉ phần task này. DTO/DDL/permission/retention changes phải được review trước consumer; không implementation trong planning revision.

**Testing requirements:** Core Admin/account visual + keyboard/manual reflow.

**Acceptance criteria:**

- [ ] Semantic responsive data list preserves labels/reading order.
- [ ] Reason/status/filter/actions have predictable focus.
- [ ] 320px/200% không che action hoặc cắt content; both themes contrast.

**Explicit exclusions:** Không claim certification từ axe; Commerce remediation thuộc P1; không bỏ manual screen-reader/actual zoom evidence.

**Integration risks / review focus:** Axe pass che lỗi screen-reader/toolbar zoom; canvas không có readable alternative; camera overlay che exit; theme contrast regression. Test evidence phải phân biệt mocked/DB/API/provider/device/manual layers.

**Definition of Done:** Deliverable và các checks trên được review, đúng API/DB contract, relevant static/contract/regression gates pass và evidence thật được ghi; task này chưa DONE. Parent gate chỉ accepted khi tất cả P0 slices và required manual/device evidence đủ.

---

<a id="i16-p05"></a>

### I16-P05 — Consolidated visual and accessibility acceptance

- Disposition: **MODIFY**. Priority: **P0**. Status: **TODO**.
- Owner: MEMBER_4. Reviewer: LEAD; LEAD-owned work cần independent teammate review.
- Supporting Members: inherited từ milestone, giới hạn theo module bị ảnh hưởng; không đổi primary owner.
- Hard prerequisites: I16-P02, I16-P03, I16-P04. Inherited milestone gates áp dụng cho integrated acceptance.
- Parallel / soft dependencies: contract fixtures, i18n/a11y và test design có thể chuẩn bị sớm; chỉ integrate sau prerequisites. Một owner không được tính đồng thời hai task.

**Objective, scope và implementation deliverables:** Both locale/theme complete Core, real recipient and genuine AR/fallback; reviewer exceptions.

**Expected API/DB impact:** Theo milestone impact bên trên, chỉ phần task này. DTO/DDL/permission/retention changes phải được review trước consumer; không implementation trong planning revision.

**Testing requirements:** Consolidated automated + manual evidence, final after I12/I15, không wait Commerce.

**Acceptance criteria:**

- [ ] Keyboard/forms/dialog focus và screen-reader evidence complete.
- [ ] 320px/200%/reduced motion/contrast meet documented baseline.
- [ ] Named review of any exception; no automatic certification claim.

**Explicit exclusions:** Không claim certification từ axe; Commerce remediation thuộc P1; không bỏ manual screen-reader/actual zoom evidence.

**Integration risks / review focus:** Axe pass che lỗi screen-reader/toolbar zoom; canvas không có readable alternative; camera overlay che exit; theme contrast regression. Test evidence phải phân biệt mocked/DB/API/provider/device/manual layers.

**Definition of Done:** Deliverable và các checks trên được review, đúng API/DB contract, relevant static/contract/regression gates pass và evidence thật được ghi; task này chưa DONE. Parent gate chỉ accepted khi tất cả P0 slices và required manual/device evidence đủ.

---


## Testing Requirements

Meaningful tests đi cùng từng implementation PR, không chờ final hardening. Relevant component/API/E2E/static/visual checks, manual keyboard/screen-reader/actual zoom và actual device evidence nơi applicable. Fake adapters không chứng minh genuine preparation/recognition/provider privacy. No tests được chạy hoặc claim pass bởi planning text.

## Acceptance Criteria

- [ ] Core forms/navigation/dialogs dùng được keyboard, focus entry/trap/return, semantic labels và error/status announcements.
- [ ] 320 CSS px và actual 200% browser zoom giữ actions/content; canvas contained-scroll exception có accessible readable alternative.
- [ ] Recipient Sharing và genuine AR/fallback được review manual; captions/transcripts và reduced motion hoạt động.
- [ ] Cả VI/EN và Light/Dark đạt contrast thresholds của I15; automated + manual evidence và exceptions có reviewer.

## Integration Risks

Axe pass che lỗi screen-reader/toolbar zoom; canvas không có readable alternative; camera overlay che exit; theme contrast regression. Decision gates và mitigations: [integration register](REPLANNING_I08_I20.md#g-technical-integration-risks).

## Integration and Merge Order

Pxx prerequisites phía trên là partial order. Domain/ports/DTOs review trước adapter/UI integration; tests đi cùng task. Final acceptance chờ milestone hard gates. I15/I16 và documentation draft chuẩn bị liên tục, không serialize mọi frontend task theo graph.

## Definition of Done

Tất cả P0 task checks và milestone acceptance có observable evidence; affected static/typecheck/lint/build/contract/DB/E2E checks đúng lớp pass; no secret/private data leak; VI/EN/theme/a11y regression; LEAD final review và independent review cho LEAD-owned work. Actual provider/device/manual requirements chưa đủ thì không DONE. P1 portions chỉ accepted trong P1 branch, không chặn Core. Không commit/push/migration/provider operation trong planning task.

## Sources

[Current roadmap](../docs/ROADMAP.md), [latest academic source manifest and reconciliation](REPLANNING_I08_I20.md#a-current-planning-state), [requirements traceability](REQUIREMENTS_TRACEABILITY_R2.md), [historical CR crosswalk](../docs/proposals/CR-LUMICAL-01/ACADEMIC_CROSSWALK.md). CR scope-approval requests cũ đã được current user direction supersede; unresolved technical choices vẫn cần review.
