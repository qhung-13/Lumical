# I12 — AR Signature Experience

Revision: **2026-11-23 — active planning baseline**. Status: **TODO**; planning updated, implementation chưa bắt đầu trong task này. Không suy DONE từ proposal, task description hoặc merged predecessor.

## Priority

P0. Scope direction và Commerce/I17 deferral đã được Project Lead xác nhận trong user request; không xin lại scope approval. Technical decisions còn mở nằm trong [decision gates](REPLANNING_I08_I20.md#h-decisions-remaining).

## Primary Owner

MEMBER_3

## Reviewer

LEAD final review mọi implementation PR. LEAD-owned work cần ít nhất một independent teammate; giữ [review rules](README.md#review-rules).

## Supporting Members

LEAD, MEMBER_4, MEMBER_2. Primary ownership mỗi old Pxx giữ nguyên.

## Objective and Scope

Genuine recognition của hình/region lịch đã chốt, authorized target-to-version-to-reveal mapping và camera lifecycle trên thiết bị được hỗ trợ.

## Explicit Exclusions

QR/link navigation hoặc mocked scan để thay recognition; global target lookup; multi-target/effects; bắt buộc mọi reveal media type.

## Dependencies

- Hard dependencies / acceptance admission: [I03](I03-early-ar-technology-spike.md); [I08](I08-preview-and-readiness-and-target-preparation.md); [I11](I11-recipient-sharing-and-fallback.md).
- Technical admission: reviewed relevant API/DB/lifecycle contracts; [baseline reconciliation](REPLANNING_I08_I20.md#g-technical-integration-risks). Đây không phải yêu cầu xác nhận lại product scope.
- Soft dependencies / parallel: preview/client fixtures, i18n/theme/a11y và integration test design theo approved DTOs. Final acceptance cần integrated artifacts thật; contracts trước dependent implementation.
- Blocks: xem complete [dependency graph](../docs/ROADMAP.md#4-dependency-overview), không có Commerce predecessor cho P0.

## Expected API and DB Impact

Consume reviewed version-bound recipient artifact/reveal/media APIs và AR ports; chỉ adapter metadata bounded, không tạo entitlement từ recognizer event.

## Task Disposition and Traceability

Original title/scope/owner/status/acceptance được giữ nguyên trong [R04 history](history/R04-before-I08-I20-replanning/I12-ar-signature-experience.md). History không có hiệu lực điều khiển current scope. Mỗi dòng dưới là current disposition, không thay task identity bằng nghiệp vụ khác.

| Task | Disposition | Priority | Original owner | Change |
| --- | --- | --- | --- | --- |
| I12-P01 | MODIFY | P0 | LEAD | Giữ outcome/ownership, cập nhật revised Core subject/acceptance. |
| I12-P02 | MODIFY | P0 | MEMBER_3 | Giữ outcome/ownership, cập nhật revised Core subject/acceptance. |
| I12-P03 | MODIFY | P0 | MEMBER_3 | Giữ outcome/ownership, cập nhật revised Core subject/acceptance. |
| I12-P04 | MODIFY | P0 | MEMBER_2 | Giữ outcome/ownership, cập nhật revised Core subject/acceptance. |
| I12-P05 | MODIFY | P0 | MEMBER_4 | Giữ outcome/ownership, cập nhật revised Core subject/acceptance. |
| I12-P06 | MODIFY | P0 | LEAD | Giữ outcome/ownership, cập nhật revised Core subject/acceptance. |

## Work Breakdown

<a id="i12-p01"></a>

### I12-P01 — Final AR integration and security review gate

- Disposition: **MODIFY**. Priority: **P0**. Status: **TODO**.
- Owner: LEAD. Reviewer: LEAD; LEAD-owned work cần independent teammate review.
- Supporting Members: inherited từ milestone, giới hạn theo module bị ảnh hưởng; không đổi primary owner.
- Hard prerequisites: Milestone hard gates; contract review trước dependent integration. Inherited milestone gates áp dụng cho integrated acceptance.
- Parallel / soft dependencies: contract fixtures, i18n/a11y và test design có thể chuẩn bị sớm; chỉ integrate sau prerequisites. Một owner không được tính đồng thời hai task.

**Objective, scope và implementation deliverables:** Review conditional I03 handoff/ports/license, selected runtime/CSP/network/camera/privacy và version-scoped access-first resolution.

**Expected API/DB impact:** Theo milestone impact bên trên, chỉ phần task này. DTO/DDL/permission/retention changes phải được review trước consumer; không implementation trong planning revision.

**Testing requirements:** Security/contract review + actual scanning network inspection; không web/provider operation trong planning.

**Acceptance criteria:**

- [ ] I03 decision/conditions reviewed, không suy device support từ prototype.
- [ ] V05/V12 kiểm tra actual scan origins/payload/storage và licenses trước acceptance.
- [ ] Recognition không tạo authority; private artifact/reveal chỉ sau valid recipient lease.

**Explicit exclusions:** QR/link navigation hoặc mocked scan để thay recognition; global target lookup; multi-target/effects; bắt buộc mọi reveal media type.

**Integration risks / review focus:** MindAR conditional direction chưa là device certification; wrong/ambiguous match; frame/network leakage; artifact nguồn lệch layout; camera tracks không dừng. Test evidence phải phân biệt mocked/DB/API/provider/device/manual layers.

**Definition of Done:** Deliverable và các checks trên được review, đúng API/DB contract, relevant static/contract/regression gates pass và evidence thật được ghi; task này chưa DONE. Parent gate chỉ accepted khi tất cả P0 slices và required manual/device evidence đủ.

---

<a id="i12-p02"></a>

### I12-P02 — Selected recognizer and finalized-version artifact integration

- Disposition: **MODIFY**. Priority: **P0**. Status: **TODO**.
- Owner: MEMBER_3. Reviewer: LEAD; LEAD-owned work cần independent teammate review.
- Supporting Members: inherited từ milestone, giới hạn theo module bị ảnh hưởng; không đổi primary owner.
- Hard prerequisites: I12-P01. Inherited milestone gates áp dụng cho integrated acceptance.
- Parallel / soft dependencies: contract fixtures, i18n/a11y và test design có thể chuẩn bị sớm; chỉ integrate sau prerequisites. Một owner không được tính đồng thời hai task.

**Objective, scope và implementation deliverables:** Lazy runtime nhận đúng pinned artifact, resolve found candidate trong granted version và cancel stale requests.

**Expected API/DB impact:** Theo milestone impact bên trên, chỉ phần task này. DTO/DDL/permission/retention changes phải được review trước consumer; không implementation trong planning revision.

**Testing requirements:** V02/V03 genuine scans và API version negatives; fake recognizer chỉ unit layer.

**Acceptance criteria:**

- [ ] Quét actual calendar image/region đúng V1 target/reveal.
- [ ] Wrong/unknown/ambiguous/cross-version candidates fail closed; không global lookup.
- [ ] Project edits/V2 không đổi V1 artifact/source mapping.

**Explicit exclusions:** QR/link navigation hoặc mocked scan để thay recognition; global target lookup; multi-target/effects; bắt buộc mọi reveal media type.

**Integration risks / review focus:** MindAR conditional direction chưa là device certification; wrong/ambiguous match; frame/network leakage; artifact nguồn lệch layout; camera tracks không dừng. Test evidence phải phân biệt mocked/DB/API/provider/device/manual layers.

**Definition of Done:** Deliverable và các checks trên được review, đúng API/DB contract, relevant static/contract/regression gates pass và evidence thật được ghi; task này chưa DONE. Parent gate chỉ accepted khi tất cả P0 slices và required manual/device evidence đủ.

---

<a id="i12-p03"></a>

### I12-P03 — Accessible scanner state and camera lifecycle

- Disposition: **MODIFY**. Priority: **P0**. Status: **TODO**.
- Owner: MEMBER_3. Reviewer: LEAD; LEAD-owned work cần independent teammate review.
- Supporting Members: inherited từ milestone, giới hạn theo module bị ảnh hưởng; không đổi primary owner.
- Hard prerequisites: I12-P01. Inherited milestone gates áp dụng cho integrated acceptance.
- Parallel / soft dependencies: contract fixtures, i18n/a11y và test design có thể chuẩn bị sớm; chỉ integrate sau prerequisites. Một owner không được tính đồng thời hai task.

**Objective, scope và implementation deliverables:** Explicit Start/help/permission/init/scanning/found/lost/not-found/retry/exit và cleanup tracks.

**Expected API/DB impact:** Theo milestone impact bên trên, chỉ phần task này. DTO/DDL/permission/retention changes phải được review trước consumer; không implementation trong planning revision.

**Testing requirements:** V01/V04 mobile HTTPS permission/lifecycle và keyboard/state component tests.

**Acceptance criteria:**

- [ ] Không xin camera trước user action; states có readable feedback.
- [ ] Stop/navigation/unmount/retry release tracks và OS indicator theo device evidence.
- [ ] Denied/unsupported/runtime failure dẫn fallback đúng quyền.

**Explicit exclusions:** QR/link navigation hoặc mocked scan để thay recognition; global target lookup; multi-target/effects; bắt buộc mọi reveal media type.

**Integration risks / review focus:** MindAR conditional direction chưa là device certification; wrong/ambiguous match; frame/network leakage; artifact nguồn lệch layout; camera tracks không dừng. Test evidence phải phân biệt mocked/DB/API/provider/device/manual layers.

**Definition of Done:** Deliverable và các checks trên được review, đúng API/DB contract, relevant static/contract/regression gates pass và evidence thật được ghi; task này chưa DONE. Parent gate chỉ accepted khi tất cả P0 slices và required manual/device evidence đủ.

---

<a id="i12-p04"></a>

### I12-P04 — Authorized reveal and equivalent fallback integration

- Disposition: **MODIFY**. Priority: **P0**. Status: **TODO**.
- Owner: MEMBER_2. Reviewer: LEAD; LEAD-owned work cần independent teammate review.
- Supporting Members: inherited từ milestone, giới hạn theo module bị ảnh hưởng; không đổi primary owner.
- Hard prerequisites: I12-P02, I12-P03. Inherited milestone gates áp dụng cho integrated acceptance.
- Parallel / soft dependencies: contract fixtures, i18n/a11y và test design có thể chuẩn bị sớm; chỉ integrate sau prerequisites. Một owner không được tính đồng thời hai task.

**Objective, scope và implementation deliverables:** Giữ image+message, video+caption/transcript hoặc audio+transcript, controls/no autoplay và missing-media states.

**Expected API/DB impact:** Theo milestone impact bên trên, chỉ phần task này. DTO/DDL/permission/retention changes phải được review trước consumer; không implementation trong planning revision.

**Testing requirements:** Component/media API + manual accessibility và same-content comparison.

**Acceptance criteria:**

- [ ] AR và fallback render cùng pinned version/reference/text.
- [ ] Corrupt/missing artifact vẫn fallback; missing media báo unavailable, không guessed substitute.
- [ ] Manual focus/keyboard/screen-reader/small screen và revoke paths đạt V06/V07.

**Explicit exclusions:** QR/link navigation hoặc mocked scan để thay recognition; global target lookup; multi-target/effects; bắt buộc mọi reveal media type.

**Integration risks / review focus:** MindAR conditional direction chưa là device certification; wrong/ambiguous match; frame/network leakage; artifact nguồn lệch layout; camera tracks không dừng. Test evidence phải phân biệt mocked/DB/API/provider/device/manual layers.

**Definition of Done:** Deliverable và các checks trên được review, đúng API/DB contract, relevant static/contract/regression gates pass và evidence thật được ghi; task này chưa DONE. Parent gate chỉ accepted khi tất cả P0 slices và required manual/device evidence đủ.

---

<a id="i12-p05"></a>

### I12-P05 — Supported-device genuine AR acceptance

- Disposition: **MODIFY**. Priority: **P0**. Status: **TODO**.
- Owner: MEMBER_4. Reviewer: LEAD; LEAD-owned work cần independent teammate review.
- Supporting Members: inherited từ milestone, giới hạn theo module bị ảnh hưởng; không đổi primary owner.
- Hard prerequisites: I12-P02, I12-P03, I12-P04. Inherited milestone gates áp dụng cho integrated acceptance.
- Parallel / soft dependencies: contract fixtures, i18n/a11y và test design có thể chuẩn bị sớm; chỉ integrate sau prerequisites. Một owner không được tính đồng thời hai task.

**Objective, scope và implementation deliverables:** Independent human actual supported mobile/device/OS/browser matrix; light/distance/orientation/repeat/loss/re-found và honest failure rows.

**Expected API/DB impact:** Theo milestone impact bên trên, chỉ phần task này. DTO/DDL/permission/retention changes phải được review trước consumer; không implementation trong planning revision.

**Testing requirements:** Actual device HTTPS scan và independent reproduction; thresholds/matrix reviewed DG-06, không tự invent.

**Acceptance criteria:**

- [ ] V01/V02/V04/V11 recorded actual attempts/results, exact build/source/artifact hashes.
- [ ] Reproducer khác runtime implementer, actual person/date/reviewer; no recording/mock substitution.
- [ ] Denied/unsupported/no-target/exit/fallback/privacy manual results ghi PASS/FAIL/NOT TESTED đúng evidence.

**Explicit exclusions:** QR/link navigation hoặc mocked scan để thay recognition; global target lookup; multi-target/effects; bắt buộc mọi reveal media type.

**Integration risks / review focus:** MindAR conditional direction chưa là device certification; wrong/ambiguous match; frame/network leakage; artifact nguồn lệch layout; camera tracks không dừng. Test evidence phải phân biệt mocked/DB/API/provider/device/manual layers.

**Definition of Done:** Deliverable và các checks trên được review, đúng API/DB contract, relevant static/contract/regression gates pass và evidence thật được ghi; task này chưa DONE. Parent gate chỉ accepted khi tất cả P0 slices và required manual/device evidence đủ.

---

<a id="i12-p06"></a>

### I12-P06 — AR privacy, revocation and historical regression sign-off

- Disposition: **MODIFY**. Priority: **P0**. Status: **TODO**.
- Owner: LEAD. Reviewer: LEAD; LEAD-owned work cần independent teammate review.
- Supporting Members: inherited từ milestone, giới hạn theo module bị ảnh hưởng; không đổi primary owner.
- Hard prerequisites: I12-P05. Inherited milestone gates áp dụng cho integrated acceptance.
- Parallel / soft dependencies: contract fixtures, i18n/a11y và test design có thể chuẩn bị sớm; chỉ integrate sau prerequisites. Một owner không được tính đồng thời hai task.

**Objective, scope và implementation deliverables:** Integrated V09 history, wrong owner/version, revocation/rotation/disable và private media retention after edits.

**Expected API/DB impact:** Theo milestone impact bên trên, chỉ phần task này. DTO/DDL/permission/retention changes phải được review trước consumer; không implementation trong planning revision.

**Testing requirements:** Actual device + PostgreSQL/API security/retention race regression; retain R1–R7 reopen triggers.

**Acceptance criteria:**

- [ ] V1 scan/fallback không remap sau edit→V2 hoặc library media removal.
- [ ] Wrong/ambiguous target và invalid lease không lộ data; subsequent revoked/disabled reads deny.
- [ ] LEAD review genuine device/privacy/history evidence, chưa đủ thì gate chưa DONE.

**Explicit exclusions:** QR/link navigation hoặc mocked scan để thay recognition; global target lookup; multi-target/effects; bắt buộc mọi reveal media type.

**Integration risks / review focus:** MindAR conditional direction chưa là device certification; wrong/ambiguous match; frame/network leakage; artifact nguồn lệch layout; camera tracks không dừng. Test evidence phải phân biệt mocked/DB/API/provider/device/manual layers.

**Definition of Done:** Deliverable và các checks trên được review, đúng API/DB contract, relevant static/contract/regression gates pass và evidence thật được ghi; task này chưa DONE. Parent gate chỉ accepted khi tất cả P0 slices và required manual/device evidence đủ.

---


## Testing Requirements

Meaningful tests đi cùng từng implementation PR, không chờ final hardening. Unit/domain, disposable PostgreSQL atomicity/concurrency/blank+upgrade, runtime API projection/preconditions và owner UI; I02/I05/I06 regression. Fake adapters không chứng minh genuine preparation/recognition/provider privacy. No tests được chạy hoặc claim pass bởi planning text.

## Acceptance Criteria

- [ ] Real mobile HTTPS recognition của actual finalized calendar image/region reveal đúng V1 và source/artifact binding; ghi device/OS/browser/conditions/attempts/results.
- [ ] Wrong-owner/wrong-version/unknown/ambiguous target không lộ private media; recognition chỉ là candidate sau authorization.
- [ ] Start/permission/scan/lost/retry/exit/unmount dừng camera đúng; denied/unsupported/unavailable có same-content authorized fallback.
- [ ] Edit Project/finalize V2 không đổi target/reveal của V1; revoke/rotate/disable chặn cả AR lẫn fallback trên subsequent requests.
- [ ] V01–V07/V11 và integrated V09/V12 có genuine device, privacy, manual accessibility và independent human evidence; missing/corrupt artifact không block fallback.

## Integration Risks

MindAR conditional direction chưa là device certification; wrong/ambiguous match; frame/network leakage; artifact nguồn lệch layout; camera tracks không dừng. Decision gates và mitigations: [integration register](REPLANNING_I08_I20.md#g-technical-integration-risks).

## Integration and Merge Order

Pxx prerequisites phía trên là partial order. Domain/ports/DTOs review trước adapter/UI integration; tests đi cùng task. Final acceptance chờ milestone hard gates. I15/I16 và documentation draft chuẩn bị liên tục, không serialize mọi frontend task theo graph.

## Definition of Done

Tất cả P0 task checks và milestone acceptance có observable evidence; affected static/typecheck/lint/build/contract/DB/E2E checks đúng lớp pass; no secret/private data leak; VI/EN/theme/a11y regression; LEAD final review và independent review cho LEAD-owned work. Actual provider/device/manual requirements chưa đủ thì không DONE. P1 portions chỉ accepted trong P1 branch, không chặn Core. Không commit/push/migration/provider operation trong planning task.

## Sources

[Current roadmap](../docs/ROADMAP.md), [latest academic source manifest and reconciliation](REPLANNING_I08_I20.md#a-current-planning-state), [requirements traceability](REQUIREMENTS_TRACEABILITY_R2.md), [historical CR crosswalk](../docs/proposals/CR-LUMICAL-01/ACADEMIC_CROSSWALK.md). CR scope-approval requests cũ đã được current user direction supersede; unresolved technical choices vẫn cần review.
