# I09-R2 — Independent Calendar Version Finalization

Revision 2026-11-23. Priority: **P0**. Status: **TODO**. New workstream, không implementation started.

## Objective and Scope

Capture immutable ShareableCalendarVersion độc lập, bảo vệ historical media/AR và expose owner read/list trước Sharing. Original [I09 Commerce](I09-order-snapshot-and-checkout.md) và I09-P01–P07 giữ P1, không đổi ý nghĩa. Không tạo I21. CR-S01–CR-S06 là short IDs của historical `CR-LUMICAL-01-S01…S06`; không phải I09-Pxx aliases.

## Primary Owner

LEAD

## Reviewer

LEAD final boundary review; ít nhất một independent teammate review mọi LEAD-owned task. New assignments theo original I09 task lineage: LEAD S01–S03, MEMBER_4 S04, MEMBER_2 S05, MEMBER_3 S06; MEMBER_4 hỗ trợ independent evidence, người thực hiện acceptance phải khác implementer. Prior CR cung cấp scope crosswalk, không phải signed assignment của mọi new child.

## Supporting Members

MEMBER_2, MEMBER_3, MEMBER_4; I02 status/lifecycle do LEAD review, I06 cleanup/media do MEMBER_3 support. Không đổi old Ixx/Pxx ownership.

## Explicit Exclusions

Order/Payment/checkout slot/quantity/contact; tự tạo Grant; Project FINALIZED status; redesign hoặc redo I00–I07.

## Dependencies

- Hard: [I08](I08-preview-and-readiness-and-target-preparation.md); [I01](I01-database-foundation.md); [I02](I02-identity-and-sessions.md); [I05](I05-calendar-project-twelve-months.md); [I06](I06-private-media-pipeline.md); I07 accepted theo I08; relevant technical decisions/contract review trước implementation.
- Soft/parallel: CR-S01 schema/API design có thể review song song I08 preparation; approved DTO client fixtures, test-case design và I14/i18n/a11y chuẩn bị trước acceptance.
- Blocks: I11 và version slice của I14 sau **Snapshot Ready for Sharing**. Không phụ thuộc I11/I12; **Final Integrated Acceptance** ở I19.

## Expected API and DB Impact

Proposed additive PostgreSQL/Prisma models và owner Finalization APIs; xem schema/contract sketch bên dưới. Chỉ planning, chưa có migration/schema edit.

### Proposed additive model sketch

| Proposed model | Capture/binding và safeguards cần implement/review |
| --- | --- |
| ShareableCalendarVersion | UUID, owner/project scoped FK, sourceProjectRevision/reviewedRevision, captured title/year/recipient context/Template baseline/design, createdAt/creator, schema version; immutable normal app insert/read. Same-revision uniqueness DG-01 chưa chốt. |
| ShareableMonthSnapshot | FK version + owner/project scope, unique(version, monthNumber), range 1–12, captured caption/layout/style; exactly 12 trong atomic transaction, CHECK range không tự chứng minh count. |
| ShareableSpecialDateSnapshot | Optional zero-or-more; captured valid Gregorian Project-year date/title/note, không live FK để render từ mutable event. |
| ShareableMediaReference | Scoped version/asset/owner + contentVersion/hash/storage binding; purpose MONTH_IMAGE hoặc AR_REVEAL, month/position/crop/altText; 0–4 MONTH_IMAGE per month, AR reveal không tính vào limit. |
| ShareableARSnapshot | One/version; provider-neutral target identity, designated month/region/layout transform, captured source bytes/render ref/hash/revision, artifact ref/hash/compiler metadata, pinned Ready reveal/text/fallback. |
| Finalization intent record | Có thể reuse reviewed IdempotencyRecord operation mới; actor+operation+key/digest/outcome, expected source revision; durable authorized replay. Không reuse CheckoutIntent open-unpaid slot. |
| CalendarVersionShare / CalendarVersionRecipientSession | Được design cùng schema, implementation thuộc I11: unique version grant, generation/digest/state và expiring scoped lease/CSRF; no Order/Payment FK. |

Tên physical tables/indexes/constraints/DDL/permission mechanism là proposed cho CR-S01/S02 review, không SQL hoặc Prisma schema đã applied. Keep all old migrations; additive forward adaptation cả runtime protection/cleanup guards trước any new writer. Network/compiler/provider calls nằm ngoài DB locks, capture pin verified artifact trong short coordinated transaction.

### Proposed API contract sketch

| Method / route | Contract và review gate |
| --- | --- |
| POST `/api/v1/projects/{id}/finalizations` | Active Owner + Origin/CSRF + Idempotency-Key + If-Match; reviewedProjectVersion bind expected revision; 201 durable version identity, authorized replay theo approved contract; no automatic Grant. |
| GET `/api/v1/projects/{id}/versions` | Owner-scoped paging trước filter; version/source revision summaries, no-store. |
| GET `/api/v1/projects/{id}/versions/{versionId}` | Owner-only captured projection, source revision + 12 months; mismatch safe 404. |
| Proposed version-scoped media/artifact streams | GET/HEAD/Range authorize current owner và pinned reference, no public URL; exact path/envelope reviewed CR-S04, không đoán endpoint đã tồn tại. |

Keep existing I07 Month/Date/AR config contracts, especially `/ar/config` reopening authoring; không require new fields ngược vào old clients nếu chưa review. Missing precondition 428, stale 412, changed intent/state 409, invalid input 422, rate limit 429 và transient provider 503 giữ vocabulary; exact status/replay DTO vào contract review.

## Work Breakdown

<a id="cr-s01"></a>

### CR-S01 — Finalization contract, readiness and lifecycle design

- Disposition: **NEW**. Priority: **P0**. Status: **TODO**.
- Owner: LEAD. Reviewer: LEAD; LEAD-owned work cần independent teammate review.
- Supporting Members: inherited từ milestone, giới hạn theo module bị ảnh hưởng; không đổi primary owner.
- Hard prerequisites: Milestone hard gates; contract review trước dependent integration. Inherited milestone gates áp dụng cho integrated acceptance.
- Parallel / soft dependencies: contract fixtures, i18n/a11y và test design có thể chuẩn bị sớm; chỉ integrate sau prerequisites. Một owner không được tính đồng thời hai task.

**Objective, scope và implementation deliverables:** Review FR-26/UC-13, snapshot identity/provenance, owner authorization, proposed API/DB DTOs và DG-01–DG-05. Không đổi original I09-P01 pricing identity.

**Expected API/DB impact:** Theo milestone impact bên trên, chỉ phần task này. DTO/DDL/permission/retention changes phải được review trước consumer; không implementation trong planning revision.

**Testing requirements:** Contract/domain review và explicit decision matrix; source SRS FR-26/SAD §§4–6/Database §§3.5,5.

**Acceptance criteria:**

- [ ] 12 months/0–4 images/zero dates/≥1 Ready image/1 valid genuine target được formalize.
- [ ] Owner active/Working/current reviewed source revision và no Order/no Grant semantics rõ.
- [ ] Identity/delete/archive/retention/status/replay/resource policies có decision record trước implementation tương ứng.

**Explicit exclusions:** Order/Payment/checkout slot/quantity/contact; tự tạo Grant; Project FINALIZED status; redesign hoặc redo I00–I07.

**Integration risks / review focus:** Child-write/capture race; purge-vs-pin; Project delete cascade; mixed owner/version reference; replay sau suspend; rollback binary dùng old cleanup. Test evidence phải phân biệt mocked/DB/API/provider/device/manual layers.

**Definition of Done:** Deliverable và các checks trên được review, đúng API/DB contract, relevant static/contract/regression gates pass và evidence thật được ghi; task này chưa DONE. Parent gate chỉ accepted khi tất cả P0 slices và required manual/device evidence đủ.

---

<a id="cr-s02"></a>

### CR-S02 — Additive persistence, immutable capture and retention adapters

- Disposition: **NEW**. Priority: **P0**. Status: **TODO**.
- Owner: LEAD. Reviewer: LEAD; LEAD-owned work cần independent teammate review.
- Supporting Members: inherited từ milestone, giới hạn theo module bị ảnh hưởng; không đổi primary owner.
- Hard prerequisites: CR-S01. Inherited milestone gates áp dụng cho integrated acceptance.
- Parallel / soft dependencies: contract fixtures, i18n/a11y và test design có thể chuẩn bị sớm; chỉ integrate sau prerequisites. Một owner không được tính đồng thời hai task.

**Objective, scope và implementation deliverables:** Proposed new version/Month/Date/media/AR tables, consistent atomic capture, restricted history writes/pins; new bounded I05 deletion + I06 cleanup adapters, preserve old migrations/Commerce tables.

**Expected API/DB impact:** Theo milestone impact bên trên, chỉ phần task này. DTO/DDL/permission/retention changes phải được review trước consumer; không implementation trong planning revision.

**Testing requirements:** Future empty+upgrade PostgreSQL with old commerce fixtures; child-edit/capture/purge/delete barriers, runtime mutation denial và I05/I06 regression.

**Acceptance criteria:**

- [ ] Root+12 children+dates+media+AR+provenance commit all-or-nothing từ một root revision.
- [ ] Owner/project/version/media composite scope, positions/purpose constraints và immutable runtime protection được review.
- [ ] New pins được xét tại cleanup request/scan/claim/final purge và Project deletion trước snapshot writer enable.

**Explicit exclusions:** Order/Payment/checkout slot/quantity/contact; tự tạo Grant; Project FINALIZED status; redesign hoặc redo I00–I07.

**Integration risks / review focus:** Child-write/capture race; purge-vs-pin; Project delete cascade; mixed owner/version reference; replay sau suspend; rollback binary dùng old cleanup. Test evidence phải phân biệt mocked/DB/API/provider/device/manual layers.

**Definition of Done:** Deliverable và các checks trên được review, đúng API/DB contract, relevant static/contract/regression gates pass và evidence thật được ghi; task này chưa DONE. Parent gate chỉ accepted khi tất cả P0 slices và required manual/device evidence đủ.

---

<a id="cr-s03"></a>

### CR-S03 — Finalization intent, concurrency and replay

- Disposition: **NEW**. Priority: **P0**. Status: **TODO**.
- Owner: LEAD. Reviewer: LEAD; LEAD-owned work cần independent teammate review.
- Supporting Members: inherited từ milestone, giới hạn theo module bị ảnh hưởng; không đổi primary owner.
- Hard prerequisites: CR-S01, CR-S02. Inherited milestone gates áp dụng cho integrated acceptance.
- Parallel / soft dependencies: contract fixtures, i18n/a11y và test design có thể chuẩn bị sớm; chỉ integrate sau prerequisites. Một owner không được tính đồng thời hai task.

**Objective, scope và implementation deliverables:** Actor+operation+key/request digest/outcome, If-Match/current review, lock ordering và bounded retry. Không checkout open slot/unpaid cancellation semantics.

**Expected API/DB impact:** Theo milestone impact bên trên, chỉ phần task này. DTO/DDL/permission/retention changes phải được review trước consumer; không implementation trong planning revision.

**Testing requirements:** Real PostgreSQL parallel requests/barriers, failure injection/rollback/replay-after-edit/disable và old I02/I05 idempotency regression.

**Acceptance criteria:**

- [ ] Same authorized intent concurrent retry trả đúng một version identity/outcome.
- [ ] Changed request với cùng key conflict; new stale intent rejected; replay authorization rechecked trước stale handling.
- [ ] No duplicate/partial capture khi lost response/transaction retry; different-intent same-revision policy DG-01 được kiểm chứng.

**Explicit exclusions:** Order/Payment/checkout slot/quantity/contact; tự tạo Grant; Project FINALIZED status; redesign hoặc redo I00–I07.

**Integration risks / review focus:** Child-write/capture race; purge-vs-pin; Project delete cascade; mixed owner/version reference; replay sau suspend; rollback binary dùng old cleanup. Test evidence phải phân biệt mocked/DB/API/provider/device/manual layers.

**Definition of Done:** Deliverable và các checks trên được review, đúng API/DB contract, relevant static/contract/regression gates pass và evidence thật được ghi; task này chưa DONE. Parent gate chỉ accepted khi tất cả P0 slices và required manual/device evidence đủ.

---

<a id="cr-s04"></a>

### CR-S04 — Owner version read, list and retained-content APIs

- Disposition: **NEW**. Priority: **P0**. Status: **TODO**.
- Owner: MEMBER_4. Reviewer: LEAD; LEAD-owned work cần independent teammate review.
- Supporting Members: inherited từ milestone, giới hạn theo module bị ảnh hưởng; không đổi primary owner.
- Hard prerequisites: CR-S01, CR-S02, CR-S03. Inherited milestone gates áp dụng cho integrated acceptance.
- Parallel / soft dependencies: contract fixtures, i18n/a11y và test design có thể chuẩn bị sớm; chỉ integrate sau prerequisites. Một owner không được tính đồng thời hai task.

**Objective, scope và implementation deliverables:** Typed no-store owner create/read/list cùng scoped historical media/artifact paths; runtime serialization/OpenAPI/client. Coordinate I02 suspension/eligible share restoration ports với LEAD trước I11.

**Expected API/DB impact:** Theo milestone impact bên trên, chỉ phần task này. DTO/DDL/permission/retention changes phải được review trước consumer; không implementation trong planning revision.

**Testing requirements:** API contract/Origin/CSRF/safe 404/GET-HEAD-Range; I02 regression và new grant integration test design.

**Acceptance criteria:**

- [ ] POST finalizations K+V; list/detail trả durable version/source revision, owner-only và không secrets/provider URL.
- [ ] Owner đọc captured version không cần grant/payment, unauthorized historical-media/target denied.
- [ ] I02 adaptation interface giữ session revoke/audit; new grant restoration checks không resurrect revoked tokens, ready trước I11 grant delivery.

**Explicit exclusions:** Order/Payment/checkout slot/quantity/contact; tự tạo Grant; Project FINALIZED status; redesign hoặc redo I00–I07.

**Integration risks / review focus:** Child-write/capture race; purge-vs-pin; Project delete cascade; mixed owner/version reference; replay sau suspend; rollback binary dùng old cleanup. Test evidence phải phân biệt mocked/DB/API/provider/device/manual layers.

**Definition of Done:** Deliverable và các checks trên được review, đúng API/DB contract, relevant static/contract/regression gates pass và evidence thật được ghi; task này chưa DONE. Parent gate chỉ accepted khi tất cả P0 slices và required manual/device evidence đủ.

---

<a id="cr-s05"></a>

### CR-S05 — Finalization review and durable result UI

- Disposition: **NEW**. Priority: **P0**. Status: **TODO**.
- Owner: MEMBER_2. Reviewer: LEAD; LEAD-owned work cần independent teammate review.
- Supporting Members: inherited từ milestone, giới hạn theo module bị ảnh hưởng; không đổi primary owner.
- Hard prerequisites: CR-S03, CR-S04, I08-P05. Inherited milestone gates áp dụng cho integrated acceptance.
- Parallel / soft dependencies: contract fixtures, i18n/a11y và test design có thể chuẩn bị sớm; chỉ integrate sau prerequisites. Một owner không được tính đồng thời hai task.

**Objective, scope và implementation deliverables:** Preview reviewed-revision→Finalize confirmation, pending/error/conflict/same-intent retry và persistent version result; version list/detail navigation.

**Expected API/DB impact:** Theo milestone impact bên trên, chỉ phần task này. DTO/DDL/permission/retention changes phải được review trước consumer; không implementation trong planning revision.

**Testing requirements:** Component contract/state + owner API integration, 2 locales/themes/keyboard và zero-date flow.

**Acceptance criteria:**

- [ ] Displayed reviewed revision/current saved source bind đúng POST; edit invalidates review.
- [ ] Lost response retry same intent, stale response giữ input cho review; no duplicate creation claim.
- [ ] Success hiện durable V1/source revision, continue editing draft hoặc explicit share; không tự create grant/order.

**Explicit exclusions:** Order/Payment/checkout slot/quantity/contact; tự tạo Grant; Project FINALIZED status; redesign hoặc redo I00–I07.

**Integration risks / review focus:** Child-write/capture race; purge-vs-pin; Project delete cascade; mixed owner/version reference; replay sau suspend; rollback binary dùng old cleanup. Test evidence phải phân biệt mocked/DB/API/provider/device/manual layers.

**Definition of Done:** Deliverable và các checks trên được review, đúng API/DB contract, relevant static/contract/regression gates pass và evidence thật được ghi; task này chưa DONE. Parent gate chỉ accepted khi tất cả P0 slices và required manual/device evidence đủ.

---

<a id="cr-s06"></a>

### CR-S06 — Snapshot Ready for Sharing acceptance and compatibility proof

- Disposition: **NEW**. Priority: **P0**. Status: **TODO**.
- Owner: MEMBER_3. Reviewer: LEAD; LEAD-owned work cần independent teammate review.
- Supporting Members: inherited từ milestone, giới hạn theo module bị ảnh hưởng; không đổi primary owner.
- Hard prerequisites: CR-S02, CR-S03, CR-S04, CR-S05. Inherited milestone gates áp dụng cho integrated acceptance.
- Parallel / soft dependencies: contract fixtures, i18n/a11y và test design có thể chuẩn bị sớm; chỉ integrate sau prerequisites. Một owner không được tính đồng thời hai task.

**Objective, scope và implementation deliverables:** Standalone capture/pins/history/concurrency/security acceptance, I02/I05/I06 regressions và V09 persistence evidence. Không yêu cầu Recipient Sharing hoặc integrated AR hoàn thành.

**Expected API/DB impact:** Theo milestone impact bên trên, chỉ phần task này. DTO/DDL/permission/retention changes phải được review trước consumer; không implementation trong planning revision.

**Testing requirements:** Disposable PostgreSQL+API+owner UI, retained synthetic media hash checks, future I02/I05/I06 regression. Status adaptation có thể test bằng new persisted grant fixtures trước I11 APIs; không yêu cầu I11/Recipient UI hoặc I12 live recognition để đóng snapshot gate.

**Acceptance criteria:**

- [ ] V1 immutable sau all Project/Template/Media/layout/target edits; revision mới V2 độc lập; source hashes/artifact/reveal bằng pinned capture.
- [ ] Blank+upgrade/runtime permissions, replay/stale/rollback và cleanup/delete/finalize races đủ evidence, no Order/Payment/Grant rows.
- [ ] LEAD + independent review chấp nhận Snapshot Ready; I11 mới consume; integrated recipient V09 chuyển I12-P06/I19.

**Explicit exclusions:** Order/Payment/checkout slot/quantity/contact; tự tạo Grant; Project FINALIZED status; redesign hoặc redo I00–I07.

**Integration risks / review focus:** Child-write/capture race; purge-vs-pin; Project delete cascade; mixed owner/version reference; replay sau suspend; rollback binary dùng old cleanup. Test evidence phải phân biệt mocked/DB/API/provider/device/manual layers.

**Definition of Done:** Deliverable và các checks trên được review, đúng API/DB contract, relevant static/contract/regression gates pass và evidence thật được ghi; task này chưa DONE. Parent gate chỉ accepted khi tất cả P0 slices và required manual/device evidence đủ.

---

## Testing Requirements

Unit readiness/authorization; real PostgreSQL atomicity/barriers/rollback/blank+upgrade/runtime roles; API contract/projection/replay/CSRF; owner result UI. Regression I02 session/status/audit, I05 creation/archive/restore/delete/idempotency và I06 upload/finalize/private stream/cleanup guards. Tests travel with each PR; no mocked Prisma/sequential duplicate substitutes for races.

## Acceptance Criteria

- [ ] Snapshot Ready for Sharing: atomic root + đúng 12 Month children, 0–4 displayed images/tháng, optional Dates và ít nhất một Ready personal image.
- [ ] Current reviewed saved revision, một valid prepared AR source/artifact/reveal được pin; captured Template/layout/crop/message/fallback không đọc từ mutable Project.
- [ ] Same authorized intent trả cùng version; changed request/key conflict, new stale intent bị từ chối; rollback không để partial snapshot/pins.
- [ ] V1 ổn định sau Project/Template/Media/target edits; revision mới tạo V2 độc lập. Same-revision different-intent policy phải qua DG-01 trước code.
- [ ] I02/I05/I06 adaptations và regression có evidence; migration blank/upgrade, runtime history protection và retention-vs-delete races được kiểm chứng trên PostgreSQL.
- [ ] Không tạo Order, Payment hoặc Grant; gate này không phụ thuộc I11/I12. Final Integrated Acceptance ở I19.

## Integration Risks

Child-write/capture race; purge-vs-pin; Project delete cascade; mixed owner/version reference; replay sau suspend; rollback binary dùng old cleanup. I02 new version grants phải được active-account check và eligible restoration cover trước delivery; I05 delete checks cả historical versions; I06 mọi purge phase xét new pins/source/artifact. Rollback phải giữ compatible cleanup/pins, không revert old GC hoặc drop history. Xem DG-01–DG-06 trong [decision register](REPLANNING_I08_I20.md#h-decisions-remaining).

## Definition of Done

CR-S01–S06 và standalone Snapshot Ready for Sharing accepted với actual evidence; immutable history/retention guards + owner API/UI đủ; relevant static/contract/DB/regression pass; LEAD và independent teammate review. Không yêu cầu I11/I12 completion để accept snapshot. I19 mới chứng minh integrated Recipient AR; không claim implementation/migration success từ planning.

## Sources and Original I09 Lineage

Latest SRS FR-26/UC-13, SAD §§4–6, Database §§3.5/5; [source manifest](REPLANNING_I08_I20.md#a-current-planning-state), [historical CR plan](../docs/proposals/CR-LUMICAL-01/ROADMAP_PROPOSAL.md), [complete Pxx disposition](TASK_CROSSWALK_R2.md). Original I09-P01→S01 policy lineage; P02→S02 capture; P03→S03 replay; P04→S04 API; P05/P06→S05 UI; P07→S06 proof. Đây là design lineage, không equivalence/completion transfer.
