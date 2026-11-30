# I20 — Documentation, Demo & Presentation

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

Academic handoff giải thích bài toán/điểm khác biệt, cá nhân hóa 12 tháng, Preview/Finalized Version, controlled sharing và genuine AR cùng privacy/fallback.

## Explicit Exclusions

Không claim printing/logistics/shipping, provider/device/CI results chưa có; không sửa academic DOCX inputs.

## Dependencies

- Hard dependencies / acceptance admission: [I19](I19-final-e2e-security-demo-hardening.md).
- Technical admission: reviewed relevant API/DB/lifecycle contracts; [baseline reconciliation](REPLANNING_I08_I20.md#g-technical-integration-risks). Đây không phải yêu cầu xác nhận lại product scope.
- Soft dependencies / parallel: preview/client fixtures, i18n/theme/a11y và integration test design theo approved DTOs. Final acceptance cần integrated artifacts thật; contracts trước dependent implementation.
- Blocks: xem complete [dependency graph](../docs/ROADMAP.md#4-dependency-overview), không có Commerce predecessor cho P0.

## Expected API and DB Impact

Sau implementation mới đồng bộ accepted architecture/ERD/OpenAPI/setup và evidence; task này chỉ kế hoạch tài liệu/demo.

## Task Disposition and Traceability

Original title/scope/owner/status/acceptance được giữ nguyên trong [R04 history](history/R04-before-I08-I20-replanning/I20-final-documentation-presentation.md). History không có hiệu lực điều khiển current scope. Mỗi dòng dưới là current disposition, không thay task identity bằng nghiệp vụ khác.

| Task | Disposition | Priority | Original owner | Change |
| --- | --- | --- | --- | --- |
| I20-P01 | MODIFY | P0 | LEAD | Core handoff MODIFY; Commerce-specific walkthrough/evidence DEFER P1. |
| I20-P02 | MODIFY | P0 | MEMBER_2 | Core handoff MODIFY; Commerce-specific walkthrough/evidence DEFER P1. |
| I20-P03 | MODIFY | P0 | MEMBER_3 | Giữ outcome/ownership, cập nhật revised Core subject/acceptance. |
| I20-P04 | MODIFY | P0 | MEMBER_4 | Core handoff MODIFY; Commerce-specific walkthrough/evidence DEFER P1. |
| I20-P05 | MODIFY | P0 | MEMBER_4 | Giữ outcome/ownership, cập nhật revised Core subject/acceptance. |

## Work Breakdown

<a id="i20-p01"></a>

### I20-P01 — Technical architecture, database and API handoff

- Disposition: **MODIFY**. Priority: **P0**. Status: **TODO**.
- Owner: LEAD. Reviewer: LEAD; LEAD-owned work cần independent teammate review.
- Supporting Members: inherited từ milestone, giới hạn theo module bị ảnh hưởng; không đổi primary owner.
- Hard prerequisites: Milestone hard gates; contract review trước dependent integration. Inherited milestone gates áp dụng cho integrated acceptance.
- Parallel / soft dependencies: contract fixtures, i18n/a11y và test design có thể chuẩn bị sớm; chỉ integrate sau prerequisites. Một owner không được tính đồng thời hai task.

**Objective, scope và implementation deliverables:** Accepted boundaries/ERD/OpenAPI/migration/retention/security rationale; independent snapshot vs P1 Order documented.

**Expected API/DB impact:** Theo milestone impact bên trên, chỉ phần task này. DTO/DDL/permission/retention changes phải được review trước consumer; không implementation trong planning revision.

**Testing requirements:** Documentation/API/schema cross-check and link validation after implementation.

**Acceptance criteria:**

- [ ] Technical contracts match accepted implementation after coordinated review.
- [ ] Setup/operations/rollback preserve versions/pins and existing migration history.
- [ ] Source hashes/revisions and known limits traceable; academic inputs unchanged.

**Explicit exclusions:** Không claim printing/logistics/shipping, provider/device/CI results chưa có; không sửa academic DOCX inputs.

**Integration risks / review focus:** Academic design bị mô tả là schema migrated; recording thành live scan; current docs R04 chưa được reconcile; WBS chưa đủ capacity evidence. Test evidence phải phân biệt mocked/DB/API/provider/device/manual layers.

**Definition of Done:** Deliverable và các checks trên được review, đúng API/DB contract, relevant static/contract/regression gates pass và evidence thật được ghi; task này chưa DONE. Parent gate chỉ accepted khi tất cả P0 slices và required manual/device evidence đủ.

---

<a id="i20-p02"></a>

### I20-P02 — Product walkthrough and academic explanation support

- Disposition: **MODIFY**. Priority: **P0**. Status: **TODO**.
- Owner: MEMBER_2. Reviewer: LEAD; LEAD-owned work cần independent teammate review.
- Supporting Members: inherited từ milestone, giới hạn theo module bị ảnh hưởng; không đổi primary owner.
- Hard prerequisites: Milestone hard gates; contract review trước dependent integration. Inherited milestone gates áp dụng cho integrated acceptance.
- Parallel / soft dependencies: contract fixtures, i18n/a11y và test design có thể chuẩn bị sớm; chỉ integrate sau prerequisites. Một owner không được tính đồng thời hai task.

**Objective, scope và implementation deliverables:** Problem/differentiation, twelve-month creation/Studio/Preview/Finalize/Versions/sharing; Checkout presentation P1.

**Expected API/DB impact:** Theo milestone impact bên trên, chỉ phần task này. DTO/DDL/permission/retention changes phải được review trước consumer; không implementation trong planning revision.

**Testing requirements:** Walkthrough review against SRS tables 3–6 and WBS crosswalk.

**Acceptance criteria:**

- [ ] Explains memory-calendar/AR distinction with concrete demo.
- [ ] Shows draft vs immutable V1/V2 and explicit sharing.
- [ ] FR/UC/WBS traceability matches revised Core/P1 classifications.

**Explicit exclusions:** Không claim printing/logistics/shipping, provider/device/CI results chưa có; không sửa academic DOCX inputs.

**Integration risks / review focus:** Academic design bị mô tả là schema migrated; recording thành live scan; current docs R04 chưa được reconcile; WBS chưa đủ capacity evidence. Test evidence phải phân biệt mocked/DB/API/provider/device/manual layers.

**Definition of Done:** Deliverable và các checks trên được review, đúng API/DB contract, relevant static/contract/regression gates pass và evidence thật được ghi; task này chưa DONE. Parent gate chỉ accepted khi tất cả P0 slices và required manual/device evidence đủ.

---

<a id="i20-p03"></a>

### I20-P03 — Media, AR and Recipient evidence and limitations handoff

- Disposition: **MODIFY**. Priority: **P0**. Status: **TODO**.
- Owner: MEMBER_3. Reviewer: LEAD; LEAD-owned work cần independent teammate review.
- Supporting Members: inherited từ milestone, giới hạn theo module bị ảnh hưởng; không đổi primary owner.
- Hard prerequisites: Milestone hard gates; contract review trước dependent integration. Inherited milestone gates áp dụng cho integrated acceptance.
- Parallel / soft dependencies: contract fixtures, i18n/a11y và test design có thể chuẩn bị sớm; chỉ integrate sau prerequisites. Một owner không được tính đồng thời hai task.

**Objective, scope và implementation deliverables:** Actual source/artifact/version/recognition/device matrix, private media, fallback và redacted evidence.

**Expected API/DB impact:** Theo milestone impact bên trên, chỉ phần task này. DTO/DDL/permission/retention changes phải được review trước consumer; không implementation trong planning revision.

**Testing requirements:** Evidence audit + independent human reproduction records, không invented device/provider success.

**Acceptance criteria:**

- [ ] Actual calendar image/region scan resolves matching finalized version.
- [ ] Denied/unsupported/wrong target/privacy/revocation cases documented.
- [ ] PASS/FAIL/NOT TESTED and independent reproducer identity reflect actual evidence.

**Explicit exclusions:** Không claim printing/logistics/shipping, provider/device/CI results chưa có; không sửa academic DOCX inputs.

**Integration risks / review focus:** Academic design bị mô tả là schema migrated; recording thành live scan; current docs R04 chưa được reconcile; WBS chưa đủ capacity evidence. Test evidence phải phân biệt mocked/DB/API/provider/device/manual layers.

**Definition of Done:** Deliverable và các checks trên được review, đúng API/DB contract, relevant static/contract/regression gates pass và evidence thật được ghi; task này chưa DONE. Parent gate chỉ accepted khi tất cả P0 slices và required manual/device evidence đủ.

---

<a id="i20-p04"></a>

### I20-P04 — Safe demo instructions and presentation preparation

- Disposition: **MODIFY**. Priority: **P0**. Status: **TODO**.
- Owner: MEMBER_4. Reviewer: LEAD; LEAD-owned work cần independent teammate review.
- Supporting Members: inherited từ milestone, giới hạn theo module bị ảnh hưởng; không đổi primary owner.
- Hard prerequisites: I20-P01, I20-P02, I20-P03. Inherited milestone gates áp dụng cho integrated acceptance.
- Parallel / soft dependencies: contract fixtures, i18n/a11y và test design có thể chuẩn bị sớm; chỉ integrate sau prerequisites. Một owner không được tính đồng thời hai task.

**Objective, scope và implementation deliverables:** 7-part academic narrative; synthetic actors/target; one-date example/zero-date test; safe fallback và labelled outage backup.

**Expected API/DB impact:** Theo milestone impact bên trên, chỉ phần task này. DTO/DDL/permission/retention changes phải được review trước consumer; không implementation trong planning revision.

**Testing requirements:** Team rehearsal và privacy/source provenance review.

**Acceptance criteria:**

- [ ] Demo includes problem, difference, personalization, Preview/version, controlled sharing, genuine AR, security/fallback.
- [ ] No actual printing/workshop/logistics/shipment claim.
- [ ] No secret/participant data leak; recording never passed off as live scan.

**Explicit exclusions:** Không claim printing/logistics/shipping, provider/device/CI results chưa có; không sửa academic DOCX inputs.

**Integration risks / review focus:** Academic design bị mô tả là schema migrated; recording thành live scan; current docs R04 chưa được reconcile; WBS chưa đủ capacity evidence. Test evidence phải phân biệt mocked/DB/API/provider/device/manual layers.

**Definition of Done:** Deliverable và các checks trên được review, đúng API/DB contract, relevant static/contract/regression gates pass và evidence thật được ghi; task này chưa DONE. Parent gate chỉ accepted khi tất cả P0 slices và required manual/device evidence đủ.

---

<a id="i20-p05"></a>

### I20-P05 — Independent reproduction and final handoff review

- Disposition: **MODIFY**. Priority: **P0**. Status: **TODO**.
- Owner: MEMBER_4. Reviewer: LEAD; LEAD-owned work cần independent teammate review.
- Supporting Members: inherited từ milestone, giới hạn theo module bị ảnh hưởng; không đổi primary owner.
- Hard prerequisites: I20-P04. Inherited milestone gates áp dụng cho integrated acceptance.
- Parallel / soft dependencies: contract fixtures, i18n/a11y và test design có thể chuẩn bị sớm; chỉ integrate sau prerequisites. Một owner không được tính đồng thời hai task.

**Objective, scope và implementation deliverables:** Clean setup/Core journey, actual tool versions/links, reviewer checklist và knowledge transfer.

**Expected API/DB impact:** Theo milestone impact bên trên, chỉ phần task này. DTO/DDL/permission/retention changes phải được review trước consumer; không implementation trong planning revision.

**Testing requirements:** Clean reproduction + local references/checklist review; no commit/CI/deploy claim từ planning.

**Acceptance criteria:**

- [ ] Another member reproduces accepted Core from recorded commit.
- [ ] Final evidence/current docs/WBS applicability reviewed; unknown capacity not claimed feasible.
- [ ] Final handoff has actual reviewer/date and known limitations, no pending gate labelled DONE.

**Explicit exclusions:** Không claim printing/logistics/shipping, provider/device/CI results chưa có; không sửa academic DOCX inputs.

**Integration risks / review focus:** Academic design bị mô tả là schema migrated; recording thành live scan; current docs R04 chưa được reconcile; WBS chưa đủ capacity evidence. Test evidence phải phân biệt mocked/DB/API/provider/device/manual layers.

**Definition of Done:** Deliverable và các checks trên được review, đúng API/DB contract, relevant static/contract/regression gates pass và evidence thật được ghi; task này chưa DONE. Parent gate chỉ accepted khi tất cả P0 slices và required manual/device evidence đủ.

---


## Testing Requirements

Meaningful tests đi cùng từng implementation PR, không chờ final hardening. Relevant component/API/E2E/static/visual checks, manual keyboard/screen-reader/actual zoom và actual device evidence nơi applicable. Fake adapters không chứng minh genuine preparation/recognition/provider privacy. No tests được chạy hoặc claim pass bởi planning text.

## Acceptance Criteria

- [ ] Demo có đủ 7 nội dung trong objective: problem, differentiation, twelve-month personalization, Preview/version, sharing, genuine calendar-image recognition, privacy/fallback.
- [ ] Trace FR-01–26/NFR-01–14/UC-01–13 tới accepted implementation/evidence và WBS; P1/P2/limitations tách rõ.
- [ ] Người khác reproduce clean setup và Core journey theo recorded commit/toolchain; review checklist có người/ngày thật.
- [ ] Giữ original DOCX/WBS history; current technical contracts khớp implementation hoặc named unresolved blockers được ghi; không gọi thiếu acceptance là DONE.

## Integration Risks

Academic design bị mô tả là schema migrated; recording thành live scan; current docs R04 chưa được reconcile; WBS chưa đủ capacity evidence. Decision gates và mitigations: [integration register](REPLANNING_I08_I20.md#g-technical-integration-risks).

## Integration and Merge Order

Pxx prerequisites phía trên là partial order. Domain/ports/DTOs review trước adapter/UI integration; tests đi cùng task. Final acceptance chờ milestone hard gates. I15/I16 và documentation draft chuẩn bị liên tục, không serialize mọi frontend task theo graph.

## Definition of Done

Tất cả P0 task checks và milestone acceptance có observable evidence; affected static/typecheck/lint/build/contract/DB/E2E checks đúng lớp pass; no secret/private data leak; VI/EN/theme/a11y regression; LEAD final review và independent review cho LEAD-owned work. Actual provider/device/manual requirements chưa đủ thì không DONE. P1 portions chỉ accepted trong P1 branch, không chặn Core. Không commit/push/migration/provider operation trong planning task.

## Sources

[Current roadmap](../docs/ROADMAP.md), [latest academic source manifest and reconciliation](REPLANNING_I08_I20.md#a-current-planning-state), [requirements traceability](REQUIREMENTS_TRACEABILITY_R2.md), [historical CR crosswalk](../docs/proposals/CR-LUMICAL-01/ACADEMIC_CROSSWALK.md). CR scope-approval requests cũ đã được current user direction supersede; unresolved technical choices vẫn cần review.
