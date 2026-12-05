# I11 — Recipient Sharing & Fallback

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

Owner cấp một Share Grant cho đúng immutable Finalized Version; recipient read-only session, safe projection và version-bound private delivery/fallback.

## Explicit Exclusions

Payment prerequisite; paid/unpaid Order entitlement; mutable draft sharing; account/contact/Order/Payment projection; contribution/analytics.

## Dependencies

- Hard dependencies / acceptance admission: [I09-R2](I09-R2-independent-finalization.md); [I06](I06-private-media-pipeline.md); [I02](I02-identity-and-sessions.md); [I08](I08-preview-and-readiness-and-target-preparation.md).
- Technical admission: reviewed relevant API/DB/lifecycle contracts; [baseline reconciliation](REPLANNING_I08_I20.md#g-technical-integration-risks). Đây không phải yêu cầu xác nhận lại product scope.
- Soft dependencies / parallel: preview/client fixtures, i18n/theme/a11y và integration test design theo approved DTOs. Final acceptance cần integrated artifacts thật; contracts trước dependent implementation.
- Blocks: xem complete [dependency graph](../docs/ROADMAP.md#4-dependency-overview), không có Commerce predecessor cho P0.

## Expected API and DB Impact

Proposed CalendarVersionShare/CalendarVersionRecipientSession additive persistence; version-scoped owner share routes, recipient exchange/projection/artifact/media routes. Không dùng recipient_shares Order tables làm Core authority.

## Task Disposition and Traceability

Original title/scope/owner/status/acceptance được giữ nguyên trong [R04 history](history/R04-before-I08-I20-replanning/I11-recipient-sharing-and-fallback.md). History không có hiệu lực điều khiển current scope. Mỗi dòng dưới là current disposition, không thay task identity bằng nghiệp vụ khác.

| Task | Disposition | Priority | Original owner | Change |
| --- | --- | --- | --- | --- |
| I11-P01 | MODIFY | P0 | LEAD | Giữ outcome/ownership, cập nhật revised Core subject/acceptance. |
| I11-P02 | MODIFY | P0 | MEMBER_3 | Giữ outcome/ownership, cập nhật revised Core subject/acceptance. |
| I11-P03 | MODIFY | P0 | MEMBER_3 | Giữ outcome/ownership, cập nhật revised Core subject/acceptance. |
| I11-P04 | MODIFY | P0 | MEMBER_2 | Giữ outcome/ownership, cập nhật revised Core subject/acceptance. |
| I11-P05 | MODIFY | P0 | MEMBER_3 | Giữ outcome/ownership, cập nhật revised Core subject/acceptance. |
| I11-P06 | MODIFY | P0 | MEMBER_4 | Giữ outcome/ownership, cập nhật revised Core subject/acceptance. |

## Work Breakdown

<a id="i11-p01"></a>

### I11-P01 — Finalized-version grant and generation security

- Disposition: **MODIFY**. Priority: **P0**. Status: **TODO**.
- Owner: LEAD. Reviewer: LEAD; LEAD-owned work cần independent teammate review.
- Supporting Members: inherited từ milestone, giới hạn theo module bị ảnh hưởng; không đổi primary owner.
- Hard prerequisites: Milestone hard gates; contract review trước dependent integration. Inherited milestone gates áp dụng cho integrated acceptance.
- Parallel / soft dependencies: contract fixtures, i18n/a11y và test design có thể chuẩn bị sớm; chỉ integrate sau prerequisites. Một owner không được tính đồng thời hai task.

**Objective, scope và implementation deliverables:** Create/get/rotate/revoke trên version ID; credential digest/generation và idempotent secret replay; port với Identity suspension/restore.

**Expected API/DB impact:** Theo milestone impact bên trên, chỉ phần task này. DTO/DDL/permission/retention changes phải được review trước consumer; không implementation trong planning revision.

**Testing requirements:** PostgreSQL grant/rotate/revoke/disable races; secret replay TTL qua DG-04.

**Acceptance criteria:**

- [ ] Owner active + accepted immutable version mới cấp grant, không paid Order.
- [ ] At most one current grant/version; rotate/revoke atomic; V1/V2 độc lập.
- [ ] Archived first grant denied; eligible audited restore không phục hồi revoked credential.

**Explicit exclusions:** Payment prerequisite; paid/unpaid Order entitlement; mutable draft sharing; account/contact/Order/Payment projection; contribution/analytics.

**Integration risks / review focus:** Rotate/revoke/exchange races; restore resurrect revoked credential; session lẫn account authority; signed URL sống ngoài grant; V2 remap V1. Test evidence phải phân biệt mocked/DB/API/provider/device/manual layers.

**Definition of Done:** Deliverable và các checks trên được review, đúng API/DB contract, relevant static/contract/regression gates pass và evidence thật được ghi; task này chưa DONE. Parent gate chỉ accepted khi tất cả P0 slices và required manual/device evidence đủ.

---

<a id="i11-p02"></a>

### I11-P02 — Anonymous fragment exchange and recipient lease

- Disposition: **MODIFY**. Priority: **P0**. Status: **TODO**.
- Owner: MEMBER_3. Reviewer: LEAD; LEAD-owned work cần independent teammate review.
- Supporting Members: inherited từ milestone, giới hạn theo module bị ảnh hưởng; không đổi primary owner.
- Hard prerequisites: I11-P01. Inherited milestone gates áp dụng cho integrated acceptance.
- Parallel / soft dependencies: contract fixtures, i18n/a11y và test design có thể chuẩn bị sớm; chỉ integrate sau prerequisites. Một owner không được tính đồng thời hai task.

**Objective, scope và implementation deliverables:** Fragment exchange, rate limits/Origin, separate recipient HttpOnly cookie/CSRF và generation/version-bound expiring lease.

**Expected API/DB impact:** Theo milestone impact bên trên, chỉ phần task này. DTO/DDL/permission/retention changes phải được review trước consumer; không implementation trong planning revision.

**Testing requirements:** HTTP cookie/Origin/CSRF/rate-limit/redaction và exchange-vs-rotate race.

**Acceptance criteria:**

- [ ] Credential không log, SSR serialize hoặc localStorage; fragment xóa sau exchange.
- [ ] Invalid/expired/revoked/suspended exchange fail safe không tiết lộ object.
- [ ] Recipient lease không authorize account/Admin/write; expiry defaults reviewed DG-04.

**Explicit exclusions:** Payment prerequisite; paid/unpaid Order entitlement; mutable draft sharing; account/contact/Order/Payment projection; contribution/analytics.

**Integration risks / review focus:** Rotate/revoke/exchange races; restore resurrect revoked credential; session lẫn account authority; signed URL sống ngoài grant; V2 remap V1. Test evidence phải phân biệt mocked/DB/API/provider/device/manual layers.

**Definition of Done:** Deliverable và các checks trên được review, đúng API/DB contract, relevant static/contract/regression gates pass và evidence thật được ghi; task này chưa DONE. Parent gate chỉ accepted khi tất cả P0 slices và required manual/device evidence đủ.

---

<a id="i11-p03"></a>

### I11-P03 — Immutable recipient projection and scoped delivery

- Disposition: **MODIFY**. Priority: **P0**. Status: **TODO**.
- Owner: MEMBER_3. Reviewer: LEAD; LEAD-owned work cần independent teammate review.
- Supporting Members: inherited từ milestone, giới hạn theo module bị ảnh hưởng; không đổi primary owner.
- Hard prerequisites: I11-P01, I11-P02. Inherited milestone gates áp dụng cho integrated acceptance.
- Parallel / soft dependencies: contract fixtures, i18n/a11y và test design có thể chuẩn bị sớm; chỉ integrate sau prerequisites. Một owner không được tính đồng thời hai task.

**Objective, scope và implementation deliverables:** Read-only twelve-month DTO, pinned dates/images/messages/target/reveal qua authorized GET/HEAD/Range.

**Expected API/DB impact:** Theo milestone impact bên trên, chỉ phần task này. DTO/DDL/permission/retention changes phải được review trước consumer; không implementation trong planning revision.

**Testing requirements:** Runtime forbidden-field serialization; two-owner/two-version/range/cache tests.

**Acceptance criteria:**

- [ ] Projection chỉ đúng granted version, không owner account/contact/Order/Payment/unrelated media.
- [ ] Mọi subsequent byte/artifact request recheck owner/generation/expiry/version trước stream.
- [ ] No-store/no-referrer/no public CDN URL; unavailable media không dùng current Project substitute.

**Explicit exclusions:** Payment prerequisite; paid/unpaid Order entitlement; mutable draft sharing; account/contact/Order/Payment projection; contribution/analytics.

**Integration risks / review focus:** Rotate/revoke/exchange races; restore resurrect revoked credential; session lẫn account authority; signed URL sống ngoài grant; V2 remap V1. Test evidence phải phân biệt mocked/DB/API/provider/device/manual layers.

**Definition of Done:** Deliverable và các checks trên được review, đúng API/DB contract, relevant static/contract/regression gates pass và evidence thật được ghi; task này chưa DONE. Parent gate chỉ accepted khi tất cả P0 slices và required manual/device evidence đủ.

---

<a id="i11-p04"></a>

### I11-P04 — Owner share controls and forwarding explanation

- Disposition: **MODIFY**. Priority: **P0**. Status: **TODO**.
- Owner: MEMBER_2. Reviewer: LEAD; LEAD-owned work cần independent teammate review.
- Supporting Members: inherited từ milestone, giới hạn theo module bị ảnh hưởng; không đổi primary owner.
- Hard prerequisites: I11-P01. Inherited milestone gates áp dụng cho integrated acceptance.
- Parallel / soft dependencies: contract fixtures, i18n/a11y và test design có thể chuẩn bị sớm; chỉ integrate sau prerequisites. Một owner không được tính đồng thời hai task.

**Objective, scope và implementation deliverables:** Chọn Finalized Version; create/copy/revoke/rotate, metadata active/revoked và forwarding warning.

**Expected API/DB impact:** Theo milestone impact bên trên, chỉ phần task này. DTO/DDL/permission/retention changes phải được review trước consumer; không implementation trong planning revision.

**Testing requirements:** Component contract/state tests, two-version owner journey và keyboard/localization.

**Acceptance criteria:**

- [ ] UI hiển thị version identity/source revision, không paid Order readiness.
- [ ] V2 không thay V1 grant hoặc silently select latest version.
- [ ] Pending/error/replay/expired secret states recover mà không expose secret ở read DTO.

**Explicit exclusions:** Payment prerequisite; paid/unpaid Order entitlement; mutable draft sharing; account/contact/Order/Payment projection; contribution/analytics.

**Integration risks / review focus:** Rotate/revoke/exchange races; restore resurrect revoked credential; session lẫn account authority; signed URL sống ngoài grant; V2 remap V1. Test evidence phải phân biệt mocked/DB/API/provider/device/manual layers.

**Definition of Done:** Deliverable và các checks trên được review, đúng API/DB contract, relevant static/contract/regression gates pass và evidence thật được ghi; task này chưa DONE. Parent gate chỉ accepted khi tất cả P0 slices và required manual/device evidence đủ.

---

<a id="i11-p05"></a>

### I11-P05 — Recipient exchange and camera-free experience

- Disposition: **MODIFY**. Priority: **P0**. Status: **TODO**.
- Owner: MEMBER_3. Reviewer: LEAD; LEAD-owned work cần independent teammate review.
- Supporting Members: inherited từ milestone, giới hạn theo module bị ảnh hưởng; không đổi primary owner.
- Hard prerequisites: I11-P02, I11-P03. Inherited milestone gates áp dụng cho integrated acceptance.
- Parallel / soft dependencies: contract fixtures, i18n/a11y và test design có thể chuẩn bị sớm; chỉ integrate sau prerequisites. Một owner không được tính đồng thời hai task.

**Objective, scope và implementation deliverables:** Safe exchange shell, fragment removal, twelve-month readable view và accessible pinned reveal/fallback.

**Expected API/DB impact:** Theo milestone impact bên trên, chỉ phần task này. DTO/DDL/permission/retention changes phải được review trước consumer; không implementation trong planning revision.

**Testing requirements:** Recipient E2E/fallback negatives, accessible media controls và cache/redaction assertions.

**Acceptance criteria:**

- [ ] Không cần recipient account; chỉ quyền read-only từ valid grant.
- [ ] Same authorized image/message hoặc video/caption hoặc audio/transcript có khi camera denied/unsupported.
- [ ] Revoked/rotated/disabled/unavailable có safe feedback, không stale private cache.

**Explicit exclusions:** Payment prerequisite; paid/unpaid Order entitlement; mutable draft sharing; account/contact/Order/Payment projection; contribution/analytics.

**Integration risks / review focus:** Rotate/revoke/exchange races; restore resurrect revoked credential; session lẫn account authority; signed URL sống ngoài grant; V2 remap V1. Test evidence phải phân biệt mocked/DB/API/provider/device/manual layers.

**Definition of Done:** Deliverable và các checks trên được review, đúng API/DB contract, relevant static/contract/regression gates pass và evidence thật được ghi; task này chưa DONE. Parent gate chỉ accepted khi tất cả P0 slices và required manual/device evidence đủ.

---

<a id="i11-p06"></a>

### I11-P06 — Sharing concurrency and privacy acceptance

- Disposition: **MODIFY**. Priority: **P0**. Status: **TODO**.
- Owner: MEMBER_4. Reviewer: LEAD; LEAD-owned work cần independent teammate review.
- Supporting Members: inherited từ milestone, giới hạn theo module bị ảnh hưởng; không đổi primary owner.
- Hard prerequisites: I11-P01, I11-P02, I11-P03, I11-P04, I11-P05. Inherited milestone gates áp dụng cho integrated acceptance.
- Parallel / soft dependencies: contract fixtures, i18n/a11y và test design có thể chuẩn bị sớm; chỉ integrate sau prerequisites. Một owner không được tính đồng thời hai task.

**Objective, scope và implementation deliverables:** Cross-version grants, concurrent changes, disabled owner/eligible restore, archived continuity và privacy.

**Expected API/DB impact:** Theo milestone impact bên trên, chỉ phần task này. DTO/DDL/permission/retention changes phải được review trước consumer; không implementation trong planning revision.

**Testing requirements:** Real PostgreSQL barriers + API serialization + browser session isolation, không Payment fixtures làm prerequisite.

**Acceptance criteria:**

- [ ] Rotate/revoke/exchange race cho một current generation và request kế tiếp bị deny.
- [ ] V1/G1 stable sau V2/G2 và Project edits; G2 revoke không đổi G1.
- [ ] GET/HEAD/Range + no unrelated fields + expired lease và revoked restore cases pass.

**Explicit exclusions:** Payment prerequisite; paid/unpaid Order entitlement; mutable draft sharing; account/contact/Order/Payment projection; contribution/analytics.

**Integration risks / review focus:** Rotate/revoke/exchange races; restore resurrect revoked credential; session lẫn account authority; signed URL sống ngoài grant; V2 remap V1. Test evidence phải phân biệt mocked/DB/API/provider/device/manual layers.

**Definition of Done:** Deliverable và các checks trên được review, đúng API/DB contract, relevant static/contract/regression gates pass và evidence thật được ghi; task này chưa DONE. Parent gate chỉ accepted khi tất cả P0 slices và required manual/device evidence đủ.

---


## Testing Requirements

Meaningful tests đi cùng từng implementation PR, không chờ final hardening. Unit/domain, disposable PostgreSQL atomicity/concurrency/blank+upgrade, runtime API projection/preconditions và owner UI; I02/I05/I06 regression. Fake adapters không chứng minh genuine preparation/recognition/provider privacy. No tests được chạy hoặc claim pass bởi planning text.

## Acceptance Criteria

- [ ] Owner active tạo grant cho đúng Finalized Version, không Order/Payment; mỗi version tối đa một current grant.
- [ ] Fragment credential exchange tạo separate HttpOnly recipient lease; safe invalid/expired access, Origin/CSRF/rate limit và redaction được kiểm tra.
- [ ] Mỗi GET/HEAD/Range của projection/target/media/fallback recheck owner active, generation, lease expiry và version scope; revoke/rotate/disable chặn request tiếp theo.
- [ ] V1/G1 giữ nguyên sau V2/G2; revoke/rotate G2 không đổi G1; Recipient không có write/account/Admin authority hoặc unrelated private fields.
- [ ] Archived chặn first grant, cho manage existing grants; account enable chỉ restore eligible grants qua reviewed audited policy, không resurrect revoked code.
- [ ] Camera-free fallback cùng pinned content; unavailable media trả lỗi trung thực. Tests không cần PayPal configuration.

## Integration Risks

Rotate/revoke/exchange races; restore resurrect revoked credential; session lẫn account authority; signed URL sống ngoài grant; V2 remap V1. Decision gates và mitigations: [integration register](REPLANNING_I08_I20.md#g-technical-integration-risks).

## Integration and Merge Order

Pxx prerequisites phía trên là partial order. Domain/ports/DTOs review trước adapter/UI integration; tests đi cùng task. Final acceptance chờ milestone hard gates. I15/I16 và documentation draft chuẩn bị liên tục, không serialize mọi frontend task theo graph.

## Definition of Done

Tất cả P0 task checks và milestone acceptance có observable evidence; affected static/typecheck/lint/build/contract/DB/E2E checks đúng lớp pass; no secret/private data leak; VI/EN/theme/a11y regression; LEAD final review và independent review cho LEAD-owned work. Actual provider/device/manual requirements chưa đủ thì không DONE. P1 portions chỉ accepted trong P1 branch, không chặn Core. Không commit/push/migration/provider operation trong planning task.

## Sources

[Current roadmap](../docs/ROADMAP.md), [latest academic source manifest and reconciliation](REPLANNING_I08_I20.md#a-current-planning-state), [requirements traceability](REQUIREMENTS_TRACEABILITY_R2.md), [historical CR crosswalk](../docs/proposals/CR-LUMICAL-01/ACADEMIC_CROSSWALK.md). CR scope-approval requests cũ đã được current user direction supersede; unresolved technical choices vẫn cần review.
