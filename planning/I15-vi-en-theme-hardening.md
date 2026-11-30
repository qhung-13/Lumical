# I15 — VI/EN and Theme Hardening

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

Hoàn thiện VI/EN, Light/Dark cho toàn bộ revised Core, bao gồm Finalize, Sharing, Recipient AR và Admin Templates/Account Status.

## Explicit Exclusions

Commerce copy/pages không mandatory Core; UGC auto-translation; redesign tokens.

## Dependencies

- Hard dependencies / acceptance admission: [I12](I12-ar-signature-experience.md); [I14](I14-account-views.md); [I02](I02-identity-and-sessions.md); [I04](I04-template-catalog-and-admin-templates.md).
- Technical admission: reviewed relevant API/DB/lifecycle contracts; [baseline reconciliation](REPLANNING_I08_I20.md#g-technical-integration-risks). Đây không phải yêu cầu xác nhận lại product scope.
- Soft dependencies / parallel: preview/client fixtures, i18n/theme/a11y và integration test design theo approved DTOs. Final acceptance cần integrated artifacts thật; contracts trước dependent implementation.
- Blocks: xem complete [dependency graph](../docs/ROADMAP.md#4-dependency-overview), không có Commerce predecessor cho P0.

## Expected API and DB Impact

Dictionary/messageKey và semantic theme coverage; không đổi DB/business/authorization; Commerce dictionaries đi cùng P1.

## Task Disposition and Traceability

Original title/scope/owner/status/acceptance được giữ nguyên trong [R04 history](history/R04-before-I08-I20-replanning/I15-vi-en-theme-hardening.md). History không có hiệu lực điều khiển current scope. Mỗi dòng dưới là current disposition, không thay task identity bằng nghiệp vụ khác.

| Task | Disposition | Priority | Original owner | Change |
| --- | --- | --- | --- | --- |
| I15-P01 | MODIFY | P0 | MEMBER_4 | Giữ outcome/ownership, cập nhật revised Core subject/acceptance. |
| I15-P02 | MODIFY | P0 | MEMBER_2 | Giữ outcome/ownership, cập nhật revised Core subject/acceptance. |
| I15-P03 | MODIFY | P0 | MEMBER_3 | Giữ outcome/ownership, cập nhật revised Core subject/acceptance. |
| I15-P04 | MODIFY | P0 | MEMBER_4 | MODIFY P0 Admin Templates/Account Status; DEFER Commerce portion P1. |
| I15-P05 | MODIFY | P0 | MEMBER_4 | Giữ outcome/ownership, cập nhật revised Core subject/acceptance. |

## Work Breakdown

<a id="i15-p01"></a>

### I15-P01 — Vocabulary and semantic theme coverage audit

- Disposition: **MODIFY**. Priority: **P0**. Status: **TODO**.
- Owner: MEMBER_4. Reviewer: LEAD; LEAD-owned work cần independent teammate review.
- Supporting Members: inherited từ milestone, giới hạn theo module bị ảnh hưởng; không đổi primary owner.
- Hard prerequisites: Milestone hard gates; contract review trước dependent integration. Inherited milestone gates áp dụng cho integrated acceptance.
- Parallel / soft dependencies: contract fixtures, i18n/a11y và test design có thể chuẩn bị sớm; chỉ integrate sau prerequisites. Một owner không được tính đồng thời hai task.

**Objective, scope và implementation deliverables:** Inventory revised Core states/errors, dictionaries, semantic tokens và preferences; Commerce inventory tách P1.

**Expected API/DB impact:** Theo milestone impact bên trên, chỉ phần task này. DTO/DDL/permission/retention changes phải được review trước consumer; không implementation trong planning revision.

**Testing requirements:** Dictionary inventory + rendered UI state audit.

**Acceptance criteria:**

- [ ] Đủ Guest/Owner/Recipient/Admin P0 coverage matrix.
- [ ] Finalization/share vocabulary không còn paid entitlement requirement.
- [ ] Fonts/glyphs/long labels và theme semantic roles có recorded findings.

**Explicit exclusions:** Commerce copy/pages không mandatory Core; UGC auto-translation; redesign tokens.

**Integration risks / review focus:** Long Vietnamese label clipping; copied payment wording ở Finalize; language/theme làm mất selected version hoặc draft. Test evidence phải phân biệt mocked/DB/API/provider/device/manual layers.

**Definition of Done:** Deliverable và các checks trên được review, đúng API/DB contract, relevant static/contract/regression gates pass và evidence thật được ghi; task này chưa DONE. Parent gate chỉ accepted khi tất cả P0 slices và required manual/device evidence đủ.

---

<a id="i15-p02"></a>

### I15-P02 — Public, Studio and account language/theme completion

- Disposition: **MODIFY**. Priority: **P0**. Status: **TODO**.
- Owner: MEMBER_2. Reviewer: LEAD; LEAD-owned work cần independent teammate review.
- Supporting Members: inherited từ milestone, giới hạn theo module bị ảnh hưởng; không đổi primary owner.
- Hard prerequisites: I15-P01. Inherited milestone gates áp dụng cho integrated acceptance.
- Parallel / soft dependencies: contract fixtures, i18n/a11y và test design có thể chuẩn bị sớm; chỉ integrate sau prerequisites. Một owner không được tính đồng thời hai task.

**Objective, scope và implementation deliverables:** Catalog/create/Studio/Preview/Finalize/Versions/grants/account states hai locale/theme.

**Expected API/DB impact:** Theo milestone impact bên trên, chỉ phần task này. DTO/DDL/permission/retention changes phải được review trước consumer; không implementation trong planning revision.

**Testing requirements:** Component preference/state tests và rendered locale/theme review.

**Acceptance criteria:**

- [ ] All Core labels/errors/loading/retry/empty states localized.
- [ ] Selected version/draft/civil date/UGC không đổi khi switch.
- [ ] 320px text expansion không cắt controls.

**Explicit exclusions:** Commerce copy/pages không mandatory Core; UGC auto-translation; redesign tokens.

**Integration risks / review focus:** Long Vietnamese label clipping; copied payment wording ở Finalize; language/theme làm mất selected version hoặc draft. Test evidence phải phân biệt mocked/DB/API/provider/device/manual layers.

**Definition of Done:** Deliverable và các checks trên được review, đúng API/DB contract, relevant static/contract/regression gates pass và evidence thật được ghi; task này chưa DONE. Parent gate chỉ accepted khi tất cả P0 slices và required manual/device evidence đủ.

---

<a id="i15-p03"></a>

### I15-P03 — AR, media and recipient copy/theme completion

- Disposition: **MODIFY**. Priority: **P0**. Status: **TODO**.
- Owner: MEMBER_3. Reviewer: LEAD; LEAD-owned work cần independent teammate review.
- Supporting Members: inherited từ milestone, giới hạn theo module bị ảnh hưởng; không đổi primary owner.
- Hard prerequisites: I15-P01. Inherited milestone gates áp dụng cho integrated acceptance.
- Parallel / soft dependencies: contract fixtures, i18n/a11y và test design có thể chuẩn bị sớm; chỉ integrate sau prerequisites. Một owner không được tính đồng thời hai task.

**Objective, scope và implementation deliverables:** Media upload, share/invalid/revoked states, camera instructions/denial/retry/reveal/fallback.

**Expected API/DB impact:** Theo milestone impact bên trên, chỉ phần task này. DTO/DDL/permission/retention changes phải được review trước consumer; không implementation trong planning revision.

**Testing requirements:** Device UI/state review và component translated error cases.

**Acceptance criteria:**

- [ ] All Recipient AR/fallback states có VI/EN rõ.
- [ ] Overlay/focus/controls đọc được ở cả theme.
- [ ] No misleading recognized/ready claim khi camera/runtime fail.

**Explicit exclusions:** Commerce copy/pages không mandatory Core; UGC auto-translation; redesign tokens.

**Integration risks / review focus:** Long Vietnamese label clipping; copied payment wording ở Finalize; language/theme làm mất selected version hoặc draft. Test evidence phải phân biệt mocked/DB/API/provider/device/manual layers.

**Definition of Done:** Deliverable và các checks trên được review, đúng API/DB contract, relevant static/contract/regression gates pass và evidence thật được ghi; task này chưa DONE. Parent gate chỉ accepted khi tất cả P0 slices và required manual/device evidence đủ.

---

<a id="i15-p04"></a>

### I15-P04 — Admin and Commerce presentation coverage

- Disposition: **MODIFY**. Priority: **P0**. Status: **TODO**.
- Owner: MEMBER_4. Reviewer: LEAD; LEAD-owned work cần independent teammate review.
- Supporting Members: inherited từ milestone, giới hạn theo module bị ảnh hưởng; không đổi primary owner.
- Hard prerequisites: I15-P01. Inherited milestone gates áp dụng cho integrated acceptance.
- Parallel / soft dependencies: contract fixtures, i18n/a11y và test design có thể chuẩn bị sớm; chỉ integrate sau prerequisites. Một owner không được tính đồng thời hai task.

**Objective, scope và implementation deliverables:** P0 Admin Templates và Account Status copy/theme; original Checkout/Payment/Fulfillment portion DEFER P1 trong cùng task lineage.

**Expected API/DB impact:** Theo milestone impact bên trên, chỉ phần task này. DTO/DDL/permission/retention changes phải được review trước consumer; không implementation trong planning revision.

**Testing requirements:** Retained Admin UI regression; Commerce tests chỉ khi P1 mở lại.

**Acceptance criteria:**

- [ ] P0 Admin reason/audit/status/forms/table states localized.
- [ ] Account disable/restore labels không hứa resurrect revoked grants.
- [ ] Commerce dictionaries/acceptance được ghi deferred, không block P0 portion.

**Explicit exclusions:** Commerce copy/pages không mandatory Core; UGC auto-translation; redesign tokens.

**Integration risks / review focus:** Long Vietnamese label clipping; copied payment wording ở Finalize; language/theme làm mất selected version hoặc draft. Test evidence phải phân biệt mocked/DB/API/provider/device/manual layers.

**Definition of Done:** Deliverable và các checks trên được review, đúng API/DB contract, relevant static/contract/regression gates pass và evidence thật được ghi; task này chưa DONE. Parent gate chỉ accepted khi tất cả P0 slices và required manual/device evidence đủ.

---

<a id="i15-p05"></a>

### I15-P05 — Integrated preference and semantic regression acceptance

- Disposition: **MODIFY**. Priority: **P0**. Status: **TODO**.
- Owner: MEMBER_4. Reviewer: LEAD; LEAD-owned work cần independent teammate review.
- Supporting Members: inherited từ milestone, giới hạn theo module bị ảnh hưởng; không đổi primary owner.
- Hard prerequisites: I15-P02, I15-P03, I15-P04. Inherited milestone gates áp dụng cho integrated acceptance.
- Parallel / soft dependencies: contract fixtures, i18n/a11y và test design có thể chuẩn bị sớm; chỉ integrate sau prerequisites. Một owner không được tính đồng thời hai task.

**Objective, scope và implementation deliverables:** Complete Core cross-route locale/theme, OS first default và explicit preference consistency.

**Expected API/DB impact:** Theo milestone impact bên trên, chỉ phần task này. DTO/DDL/permission/retention changes phải được review trước consumer; không implementation trong planning revision.

**Testing requirements:** Integrated UI/visual/contrast + manual review; không mandatory Commerce pages.

**Acceptance criteria:**

- [ ] 2 locales × 2 themes trên Create→Finalize→Share→AR và retained Admin.
- [ ] Không thay state/permissions/date/UGC do preference switch.
- [ ] Contrast normal ≥4.5:1, large/non-text ≥3:1 và focus checked.

**Explicit exclusions:** Commerce copy/pages không mandatory Core; UGC auto-translation; redesign tokens.

**Integration risks / review focus:** Long Vietnamese label clipping; copied payment wording ở Finalize; language/theme làm mất selected version hoặc draft. Test evidence phải phân biệt mocked/DB/API/provider/device/manual layers.

**Definition of Done:** Deliverable và các checks trên được review, đúng API/DB contract, relevant static/contract/regression gates pass và evidence thật được ghi; task này chưa DONE. Parent gate chỉ accepted khi tất cả P0 slices và required manual/device evidence đủ.

---


## Testing Requirements

Meaningful tests đi cùng từng implementation PR, không chờ final hardening. Relevant component/API/E2E/static/visual checks, manual keyboard/screen-reader/actual zoom và actual device evidence nơi applicable. Fake adapters không chứng minh genuine preparation/recognition/provider privacy. No tests được chạy hoặc claim pass bởi planning text.

## Acceptance Criteria

- [ ] Hai locale × hai theme qua Guest/Owner/Recipient và retained Admin P0 flows, đủ loading/error/empty/retry/revoked/camera states.
- [ ] Preferences nhất quán; đổi locale/theme không đổi civil dates, permissions, captured version hoặc UGC.
- [ ] Rendered contrast normal text ≥4.5:1, qualifying large text ≥3:1 và meaningful non-text/focus ≥3:1; paper preview exception rõ.
- [ ] Commerce portions ghi P1; không chặn Core acceptance.

## Integration Risks

Long Vietnamese label clipping; copied payment wording ở Finalize; language/theme làm mất selected version hoặc draft. Decision gates và mitigations: [integration register](REPLANNING_I08_I20.md#g-technical-integration-risks).

## Integration and Merge Order

Pxx prerequisites phía trên là partial order. Domain/ports/DTOs review trước adapter/UI integration; tests đi cùng task. Final acceptance chờ milestone hard gates. I15/I16 và documentation draft chuẩn bị liên tục, không serialize mọi frontend task theo graph.

## Definition of Done

Tất cả P0 task checks và milestone acceptance có observable evidence; affected static/typecheck/lint/build/contract/DB/E2E checks đúng lớp pass; no secret/private data leak; VI/EN/theme/a11y regression; LEAD final review và independent review cho LEAD-owned work. Actual provider/device/manual requirements chưa đủ thì không DONE. P1 portions chỉ accepted trong P1 branch, không chặn Core. Không commit/push/migration/provider operation trong planning task.

## Sources

[Current roadmap](../docs/ROADMAP.md), [latest academic source manifest and reconciliation](REPLANNING_I08_I20.md#a-current-planning-state), [requirements traceability](REQUIREMENTS_TRACEABILITY_R2.md), [historical CR crosswalk](../docs/proposals/CR-LUMICAL-01/ACADEMIC_CROSSWALK.md). CR scope-approval requests cũ đã được current user direction supersede; unresolved technical choices vẫn cần review.
