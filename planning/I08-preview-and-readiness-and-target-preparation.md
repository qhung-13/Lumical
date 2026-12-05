# I08 — Calendar Preview, Readiness & AR Preparation

Revision: **2026-11-23 — active planning baseline**. Status: **TODO**; planning updated, implementation chưa bắt đầu trong task này. Không suy DONE từ proposal, task description hoặc merged predecessor.

## Priority

P0. Scope direction và Commerce/I17 deferral đã được Project Lead xác nhận trong user request; không xin lại scope approval. Technical decisions còn mở nằm trong [decision gates](REPLANNING_I08_I20.md#h-decisions-remaining).

## Primary Owner

MEMBER_3

## Reviewer

LEAD final review mọi implementation PR. LEAD-owned work cần ít nhất một independent teammate; giữ [review rules](README.md#review-rules).

## Supporting Members

LEAD, MEMBER_2, MEMBER_4. Primary ownership mỗi old Pxx giữ nguyên.

## Objective and Scope

Year/Month Preview trung thực cho incomplete draft, readiness riêng và genuine AR preparation từ hình/region thực sự sẽ được chốt.

## Explicit Exclusions

Recipient publication; Checkout; print-fidelity/physical printing; fake Ready flag.

## Dependencies

- Hard dependencies / acceptance admission: [I07](I07-studio-personalization.md); [I03](I03-early-ar-technology-spike.md).
- Technical admission: reviewed relevant API/DB/lifecycle contracts; [baseline reconciliation](REPLANNING_I08_I20.md#g-technical-integration-risks). Đây không phải yêu cầu xác nhận lại product scope.
- Soft dependencies / parallel: preview/client fixtures, i18n/theme/a11y và integration test design theo approved DTOs. Final acceptance cần integrated artifacts thật; contracts trước dependent implementation.
- Blocks: xem complete [dependency graph](../docs/ROADMAP.md#4-dependency-overview), không có Commerce predecessor cho P0.

## Expected API and DB Impact

Preview/readiness DTO theo saved Project revision; source/render provenance và immutable artifact/job metadata. Routes còn là proposed contracts, phải review trước code.

## Task Disposition and Traceability

Original title/scope/owner/status/acceptance được giữ nguyên trong [R04 history](history/R04-before-I08-I20-replanning/I08-preview-and-readiness-and-target-preparation.md). History không có hiệu lực điều khiển current scope. Mỗi dòng dưới là current disposition, không thay task identity bằng nghiệp vụ khác.

| Task | Disposition | Priority | Original owner | Change |
| --- | --- | --- | --- | --- |
| I08-P01 | MODIFY | P0 | LEAD | Giữ outcome/ownership, cập nhật revised Core subject/acceptance. |
| I08-P02 | MODIFY | P0 | MEMBER_3 | Giữ outcome/ownership, cập nhật revised Core subject/acceptance. |
| I08-P03 | MODIFY | P0 | MEMBER_2 | Giữ outcome/ownership, cập nhật revised Core subject/acceptance. |
| I08-P04 | MODIFY | P0 | MEMBER_3 | Giữ outcome/ownership, cập nhật revised Core subject/acceptance. |
| I08-P05 | MODIFY | P0 | MEMBER_2 | Giữ outcome/ownership, cập nhật revised Core subject/acceptance. |
| I08-P06 | MODIFY | P0 | MEMBER_4 | Giữ outcome/ownership, cập nhật revised Core subject/acceptance. |

## Work Breakdown

<a id="i08-p01"></a>

### I08-P01 — Derived readiness policies and query contract

- Disposition: **MODIFY**. Priority: **P0**. Status: **TODO**.
- Owner: LEAD. Reviewer: LEAD; LEAD-owned work cần independent teammate review.
- Supporting Members: inherited từ milestone, giới hạn theo module bị ảnh hưởng; không đổi primary owner.
- Hard prerequisites: Milestone hard gates; contract review trước dependent integration. Inherited milestone gates áp dụng cho integrated acceptance.
- Parallel / soft dependencies: contract fixtures, i18n/a11y và test design có thể chuẩn bị sớm; chỉ integrate sau prerequisites. Một owner không được tính đồng thời hai task.

**Objective, scope và implementation deliverables:** Preview/AR/Finalization readiness và issue vocabulary theo saved revision; Sharing readiness chỉ ở immutable version. Contract review với I07 consumers.

**Expected API/DB impact:** Theo milestone impact bên trên, chỉ phần task này. DTO/DDL/permission/retention changes phải được review trước consumer; không implementation trong planning revision.

**Testing requirements:** Domain rule matrix và API DTO/precondition fixtures.

**Acceptance criteria:**

- [ ] Incomplete draft vẫn Preview được; month 0–4 và zero dates hợp lệ.
- [ ] Finalization enforce current reviewed Working revision, ≥1 Ready personal image và 1 genuine AR config/target.
- [ ] Readiness response có revision/issues riêng, không phụ thuộc Order/Payment.

**Explicit exclusions:** Recipient publication; Checkout; print-fidelity/physical printing; fake Ready flag.

**Integration risks / review focus:** Stale preparation sau Month/layout/crop edit; source bytes khác preview; preview ghép unsaved draft với saved state. Test evidence phải phân biệt mocked/DB/API/provider/device/manual layers.

**Definition of Done:** Deliverable và các checks trên được review, đúng API/DB contract, relevant static/contract/regression gates pass và evidence thật được ghi; task này chưa DONE. Parent gate chỉ accepted khi tất cả P0 slices và required manual/device evidence đủ.

---

<a id="i08-p02"></a>

### I08-P02 — Version-bound immutable target preparation

- Disposition: **MODIFY**. Priority: **P0**. Status: **TODO**.
- Owner: MEMBER_3. Reviewer: LEAD; LEAD-owned work cần independent teammate review.
- Supporting Members: inherited từ milestone, giới hạn theo module bị ảnh hưởng; không đổi primary owner.
- Hard prerequisites: I08-P01. Inherited milestone gates áp dụng cho integrated acceptance.
- Parallel / soft dependencies: contract fixtures, i18n/a11y và test design có thể chuẩn bị sớm; chỉ integrate sau prerequisites. Một owner không được tính đồng thời hai task.

**Objective, scope và implementation deliverables:** After-commit AR_PREPARE job; snapshot actual rendered calendar image/region, source hash/revision/transform; bounded retry và immutable artifact/hash.

**Expected API/DB impact:** Theo milestone impact bên trên, chỉ phần task này. DTO/DDL/permission/retention changes phải được review trước consumer; không implementation trong planning revision.

**Testing requirements:** Real preparation và disposable PostgreSQL stale-job/barrier tests; fake failures chỉ deterministic layer.

**Acceptance criteria:**

- [ ] Actual designated region khớp trang lịch sẽ Finalize, không dùng generic spike image thay thế.
- [ ] Stale/late compiler result không thay current/pinned artifact; failure không gán Ready.
- [ ] V08/V12 provenance/integrity và compatibility/license/zero mandatory AR runtime cost được review trước dùng dependency.

**Explicit exclusions:** Recipient publication; Checkout; print-fidelity/physical printing; fake Ready flag.

**Integration risks / review focus:** Stale preparation sau Month/layout/crop edit; source bytes khác preview; preview ghép unsaved draft với saved state. Test evidence phải phân biệt mocked/DB/API/provider/device/manual layers.

**Definition of Done:** Deliverable và các checks trên được review, đúng API/DB contract, relevant static/contract/regression gates pass và evidence thật được ghi; task này chưa DONE. Parent gate chỉ accepted khi tất cả P0 slices và required manual/device evidence đủ.

---

<a id="i08-p03"></a>

### I08-P03 — Whole-year and Month preview with readable alternative

- Disposition: **MODIFY**. Priority: **P0**. Status: **TODO**.
- Owner: MEMBER_2. Reviewer: LEAD; LEAD-owned work cần independent teammate review.
- Supporting Members: inherited từ milestone, giới hạn theo module bị ảnh hưởng; không đổi primary owner.
- Hard prerequisites: I08-P01. Inherited milestone gates áp dụng cho integrated acceptance.
- Parallel / soft dependencies: contract fixtures, i18n/a11y và test design có thể chuẩn bị sớm; chỉ integrate sau prerequisites. Một owner không được tính đồng thời hai task.

**Objective, scope và implementation deliverables:** Saved year/month view, curated style/images/messages/dates/issues và nonvisual ordered list.

**Expected API/DB impact:** Theo milestone impact bên trên, chỉ phần task này. DTO/DDL/permission/retention changes phải được review trước consumer; không implementation trong planning revision.

**Testing requirements:** Component/date/render assertions và visual/manual zoom/keyboard evidence.

**Acceptance criteria:**

- [ ] Đủ 12 tháng; 0–4 displayed images; thiếu nội dung có placeholder trung thực.
- [ ] Preview phản ánh cùng saved revision, không trộn unsaved draft.
- [ ] Readable list dùng keyboard/assistive flow; VI/EN/themes/compact layout rõ.

**Explicit exclusions:** Recipient publication; Checkout; print-fidelity/physical printing; fake Ready flag.

**Integration risks / review focus:** Stale preparation sau Month/layout/crop edit; source bytes khác preview; preview ghép unsaved draft với saved state. Test evidence phải phân biệt mocked/DB/API/provider/device/manual layers.

**Definition of Done:** Deliverable và các checks trên được review, đúng API/DB contract, relevant static/contract/regression gates pass và evidence thật được ghi; task này chưa DONE. Parent gate chỉ accepted khi tất cả P0 slices và required manual/device evidence đủ.

---

<a id="i08-p04"></a>

### I08-P04 — Authorized owner target and reveal preview

- Disposition: **MODIFY**. Priority: **P0**. Status: **TODO**.
- Owner: MEMBER_3. Reviewer: LEAD; LEAD-owned work cần independent teammate review.
- Supporting Members: inherited từ milestone, giới hạn theo module bị ảnh hưởng; không đổi primary owner.
- Hard prerequisites: I08-P02. Inherited milestone gates áp dụng cho integrated acceptance.
- Parallel / soft dependencies: contract fixtures, i18n/a11y và test design có thể chuẩn bị sớm; chỉ integrate sau prerequisites. Một owner không được tính đồng thời hai task.

**Objective, scope và implementation deliverables:** Owner-scoped artifact/reveal/fallback và genuine recognizer preview; tạo zero grant.

**Expected API/DB impact:** Theo milestone impact bên trên, chỉ phần task này. DTO/DDL/permission/retention changes phải được review trước consumer; không implementation trong planning revision.

**Testing requirements:** Owner API negatives và genuine owner-device recognition; V07 preparation portion.

**Acceptance criteria:**

- [ ] Đúng prepared calendar target reveal đúng owned content.
- [ ] Wrong-owner/stale/unknown target không lộ nội dung.
- [ ] Denied/unsupported camera dùng cùng authorized content, không coi fallback là scan.

**Explicit exclusions:** Recipient publication; Checkout; print-fidelity/physical printing; fake Ready flag.

**Integration risks / review focus:** Stale preparation sau Month/layout/crop edit; source bytes khác preview; preview ghép unsaved draft với saved state. Test evidence phải phân biệt mocked/DB/API/provider/device/manual layers.

**Definition of Done:** Deliverable và các checks trên được review, đúng API/DB contract, relevant static/contract/regression gates pass và evidence thật được ghi; task này chưa DONE. Parent gate chỉ accepted khi tất cả P0 slices và required manual/device evidence đủ.

---

<a id="i08-p05"></a>


### I08-P05 — Current-preview review and Finalization handoff

- Disposition: **MODIFY**. Priority: **P0**. Status: **TODO**.
- Owner: MEMBER_2. Reviewer: LEAD.
- Supporting Members: inherited from milestone; primary owner unchanged.
- Hard prerequisites: I08-P03, I08-P04. Inherited milestone gates apply.
- Parallel / soft dependencies: approved contract fixtures, i18n/a11y and test design.

**Objective, scope và implementation deliverables:** Owner xác nhận đã xem đúng saved Project revision đang hiển thị. Giữ review/handoff identity của P05, thay Checkout destination bằng I09-R2 Independent Finalization.

**Expected API/DB impact:** Sử dụng saved Preview API và backend-derived `finalizationContentReady`. Review acknowledgment là UI state, không tạo persisted Preview-review record hoặc Finalization mutation trong P05. I09-R2 backend chịu trách nhiệm kiểm tra Owner, reviewed revision và authoritative readiness khi thực hiện Finalization.

**Implementation notes:**

- Bind acknowledgment với `actorId`, `projectId` và displayed `projectVersion`.
- Actor, Project hoặc saved revision thay đổi phải invalidate acknowledgment cũ; không tự động nâng acknowledgment sang revision mới.
- Proposed frontend handoff route: `/projects/{projectId}/finalize?reviewedProjectVersion={version}`.
- Handoff chỉ khả dụng khi Project `WORKING`, `finalizationContentReady === true` và Owner đã xác nhận đúng revision.
- `orderReady` là compatibility field, không phải quyền Finalization hoặc Checkout.
- `412 VERSION_CONFLICT` yêu cầu refresh Preview và explicit review lại; không blind retry.
- Không thực hiện Finalization mutation hoặc tạo Order, Payment, recipient Grant trong P05.

**Testing requirements:** Component và contract integration tests cho actor/Project/revision binding, stale review, `412` refresh, readiness CTA và exact handoff route. Kiểm tra cached Preview sau failed refetch để tránh sử dụng stale eligibility.

**Acceptance criteria:**

- [ ] Review xác nhận đúng displayed saved Project revision.
- [ ] Month/layout/media/AR edit hoặc Project revision mới làm acknowledgment cũ mất hiệu lực.
- [ ] Actor hoặc Project thay đổi không kế thừa acknowledgment cũ.
- [ ] CTA Finalization dựa trên authoritative content readiness, Project `WORKING` và acknowledgment đúng revision.
- [ ] Handoff URL mang chính xác `reviewedProjectVersion`.
- [ ] `412` yêu cầu refresh và review lại, không blind retry.
- [ ] P05 không tạo Finalization, Order, Payment hoặc Grant.

**Explicit exclusions:** Finalization mutation, immutable-version creation, Checkout, Payment, Sharing, recipient Grant, print-fidelity/physical printing, fake Ready flag và CR-S05 confirmation/retry/durable-result UI.

**Integration risks / review focus:** Stale preparation sau Month/layout/crop edit; source bytes khác Preview; Preview ghép unsaved draft với saved state; cached readiness không còn đáng tin sau API errors. Phân biệt mocked/DB/API/provider/device/manual evidence.

**Definition of Done:** Deliverables và relevant static/contract/regression checks được review, evidence đầy đủ. P05 implementation merge không đồng nghĩa milestone I08 accepted.

---

<a id="i08-p06"></a>

### I08-P06 — Preparation and readiness acceptance proof

- Disposition: **MODIFY**. Priority: **P0**. Status: **TODO**.
- Owner: MEMBER_4. Reviewer: LEAD; LEAD-owned work cần independent teammate review.
- Supporting Members: inherited từ milestone, giới hạn theo module bị ảnh hưởng; không đổi primary owner.
- Hard prerequisites: I08-P01, I08-P02, I08-P03, I08-P04, I08-P05. Inherited milestone gates áp dụng cho integrated acceptance.
- Parallel / soft dependencies: contract fixtures, i18n/a11y và test design có thể chuẩn bị sớm; chỉ integrate sau prerequisites. Một owner không được tính đồng thời hai task.

**Objective, scope và implementation deliverables:** Independent preparation/source-binding reproduction, incomplete/zero-date readiness và source/artifact stale negatives.

**Expected API/DB impact:** Theo milestone impact bên trên, chỉ phần task này. DTO/DDL/permission/retention changes phải được review trước consumer; không implementation trong planning revision.

**Testing requirements:** Real adapter + PostgreSQL + actual device/manual proofs, static checks theo affected scope.

**Acceptance criteria:**

- [ ] V10 do named human khác implementer thực hiện fresh setup, recorded commit/toolchain/MATCH-DIFFER.
- [ ] Genuine target/owner reveal/fallback, zero-date eligible và stale/unready failures có evidence.
- [ ] LEAD review V08/V10/V12 trước Snapshot Ready; procedure/Codex rerun không thay human execution.

**Explicit exclusions:** Recipient publication; Checkout; print-fidelity/physical printing; fake Ready flag.

**Integration risks / review focus:** Stale preparation sau Month/layout/crop edit; source bytes khác preview; preview ghép unsaved draft với saved state. Test evidence phải phân biệt mocked/DB/API/provider/device/manual layers.

**Definition of Done:** Deliverable và các checks trên được review, đúng API/DB contract, relevant static/contract/regression gates pass và evidence thật được ghi; task này chưa DONE. Parent gate chỉ accepted khi tất cả P0 slices và required manual/device evidence đủ.

---


## Testing Requirements

Meaningful tests đi cùng từng implementation PR, không chờ final hardening. Unit/domain, disposable PostgreSQL atomicity/concurrency/blank+upgrade, runtime API projection/preconditions và owner UI; I02/I05/I06 regression. Fake adapters không chứng minh genuine preparation/recognition/provider privacy. No tests được chạy hoặc claim pass bởi planning text.

## Acceptance Criteria

- [ ] Đúng Month 1–12, mỗi tháng 0–4 displayed images; tháng rỗng và zero Special Dates vẫn Preview được.
- [ ] Finalization readiness cần Working/current reviewed revision, ít nhất một Ready personal image toàn lịch và đúng một valid AR config với genuine prepared target/reveal.
- [ ] Source revision + render/hash + designated region/transform + artifact hash/target ID khớp nội dung sẽ Finalize; late job không promote stale target.
- [ ] Owner nhận diện đúng target, wrong/stale target fail closed; camera denied/unsupported có cùng authorized fallback.
- [ ] V08/V10/V12 có evidence đúng lớp, bao gồm independent preparation reproduction bởi người khác implementer; không suy từ spike Ready.

## Integration Risks

Stale preparation sau Month/layout/crop edit; source bytes khác preview; preview ghép unsaved draft với saved state. Decision gates và mitigations: [integration register](REPLANNING_I08_I20.md#g-technical-integration-risks).

## Integration and Merge Order

Pxx prerequisites phía trên là partial order. Domain/ports/DTOs review trước adapter/UI integration; tests đi cùng task. Final acceptance chờ milestone hard gates. I15/I16 và documentation draft chuẩn bị liên tục, không serialize mọi frontend task theo graph.

## Definition of Done

Tất cả P0 task checks và milestone acceptance có observable evidence; affected static/typecheck/lint/build/contract/DB/E2E checks đúng lớp pass; no secret/private data leak; VI/EN/theme/a11y regression; LEAD final review và independent review cho LEAD-owned work. Actual provider/device/manual requirements chưa đủ thì không DONE. P1 portions chỉ accepted trong P1 branch, không chặn Core. Không commit/push/migration/provider operation trong planning task.

## Sources

[Current roadmap](../docs/ROADMAP.md), [latest academic source manifest and reconciliation](REPLANNING_I08_I20.md#a-current-planning-state), [requirements traceability](REQUIREMENTS_TRACEABILITY_R2.md), [historical CR crosswalk](../docs/proposals/CR-LUMICAL-01/ACADEMIC_CROSSWALK.md). CR scope-approval requests cũ đã được current user direction supersede; unresolved technical choices vẫn cần review.
