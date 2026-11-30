# Technical Impact — CR-LUMICAL-01

**PROPOSED — DECISION REQUIRED. Revision 2 — Academic reconciliation.** Baseline `0f71de1079672bc621f30419a74629e8f3fb6189`; 2026-11-21, Asia/Saigon. Chỉ điều tra; tên model/endpoint mới bên dưới là thiết kế đề xuất, chưa tồn tại. [Academic crosswalk](ACADEMIC_CROSSWALK.md) giữ exact FR/NFR/UC/WBS source locators; không có scope approval nào được suy từ việc file đã được cung cấp.

## 1. Evidence labels và authority

- **VERIFIED:** đọc được trực tiếp ở source/docs/Git local tại HEAD; không đồng nghĩa runtime đã được test lại.
- **INFERRED:** kết luận từ các binding/code paths đã thấy; cần integration proof sau approval.
- **HYPOTHESIS:** tên/schema/API hoặc giải pháp tương lai cần review.
- **UNKNOWN:** không có bằng chứng truy cập được, không lấp bằng ước lượng.

| Nguồn đã inspect | Authority/version và kết luận |
| --- | --- |
| [docs README](../../README.md#2-source-of-truth-and-decision-ownership), [Product Scope](../../PRODUCT_SCOPE.md#1-product-definition), [Business Rules](../../BUSINESS_RULES.md#1-rule-language-and-authority) | R02 product/R03 business được R04 pack chấp thuận; hierarchy scope/business > derived technical docs > implementation. C12/C13, paid sharing vẫn mandatory. |
| [Architecture](../../ARCHITECTURE.md#7-module-boundaries), [Database](../../DATABASE.md#7-entity-catalog), [API Contract](../../API_CONTRACT.md#16-resourcerequest-shapes) | Approved R04; các technical sections có R1 AR addendum pending, không blanket supersession. Inspect module, ownership, transaction, snapshot, media/access, migration và API families. |
| [Design System](../../DESIGN_SYSTEM.md#5-responsive-behavior-contract), [Frontend](../../FRONTEND_STANDARDS.md#8-server-statecache), [Backend](../../BACKEND_STANDARDS.md#12-transactions), [Testing](../../TESTING_STRATEGY.md#15-critical-planned-scenario-register), [Workflow](../../DEV_WORKFLOW.md#8-authority-changes) | Giữ tokens/component contracts, WCAG baseline, VI/EN/themes, HTTP separation, server authority, test/review gates. Chỉ giảm các flow commerce khỏi applicability Core sau approval. |
| [ADR-001](../../adr/ADR-001-system-architecture.md#decision), [ADR-002](../../adr/ADR-002-postgresql-and-prisma.md#decision), [ADR-003](../../adr/ADR-003-authentication-session-model.md#decision) | Accepted; giữ separate apps/modular monolith, PostgreSQL/Prisma/migrations, opaque separate sessions. |
| [ADR-004](../../adr/ADR-004-paypal-sandbox.md#decision) | Accepted adapter decision; defer applicability đến P1, không đổi payment truth. |
| [ADR-005](../../adr/ADR-005-ar-provider-boundary.md#status) | Provider boundary Accepted; MindAR SELECT WITH CONDITIONS/timing R1 READY FOR REVIEW. Không tuyên bố final technology/device acceptance. |
| [planning README](../../../planning/README.md#full-ixx-ownership-matrix), toàn bộ I00–I20 task breakdowns và acceptance sections | Execution plan, không authority cao hơn docs; trạng thái chậm cập nhật so với merges. Chủ sở hữu đề xuất tiếp tục theo plan. |
| [I03 R1](../../../spikes/ar/I03-acceptance-boundary-revision.md), [P05](../../../spikes/ar/I03-P05-ar-technology-recommendation.md), [closeout](../../../spikes/ar/evidence/I03-closeout-2026-10-23.md) | Physical/device/manual/independent gaps còn mở; historical tests không phải acceptance hiện tại. |
| [I04 closure](../../../evidence/I04-acceptance-closure.md), [I05 final verification](../../../evidence/I05-Hardening-Final-Verification.md), [I06 evidence](../../../evidence/I06-P07-media-acceptance.md), [UI checkpoints](../../../evidence/I00-I06-High-Fidelity-Checkpoints.md) | Historical implementation evidence; D01/D02/visual proposals không trở thành APPROVED chỉ vì code đã merge. |
| [Prisma](../../../backend/prisma/schema.prisma), migrations, [AppModule](../../../backend/src/app.module.ts), [OpenAPI](../../../backend/openapi.json), [generated types](../../../frontend/src/api/generated.ts) | Có commerce schema; application wired modules chỉ Health/Identity/Templates/CalendarProjects/Media. OpenAPI hiện không có `/orders`, `/recipient`, preview/readiness. |

**R2 VERIFIED:** đọc toàn bộ `C:/Users/LENOVO/Downloads/LumiCal_SRS.docx` và `C:/Users/LENOVO/Downloads/LumiCal_WBS_Revised.xlsx`: 25 FR, 14 NFR, 12 UC; 35 WBS packages và Timeline 7-week proposed plan/end-week6 freeze. File SRS không mang hậu tố `_Revised`. Không có SAD, signed scope approval, calendar dates/hours/capacity hoặc archives mà Legend dẫn tới để review. Không xem `.env`, provider secrets, deployment DB hay remote CI; không claim chúng được review.

## 2. Verified coupling quan trọng

| Coupling | Bằng chứng cụ thể | Hệ quả |
| --- | --- | --- |
| Snapshot bắt buộc có Order | `OrderCalendarVersion.orderId String @unique`; composite relation order/owner/project tại [schema](../../../backend/prisma/schema.prisma) | Không thể chỉ insert version không Order theo schema hiện hành. |
| Grant/lease có Order | `RecipientShare.orderId` required/unique; `RecipientAccessSession.orderId/orderVersionId` required, composite FKs | “Skip paid check” không tháo coupling; cần model mới hoặc migration existing relations. |
| Exact snapshot tables đã immutable | [runtime protections](../../../backend/prisma/migrations/20261012000400_runtime_protections/migration.sql), [commerce migration](../../../backend/prisma/migrations/20261012000200_commerce_history/migration.sql) | Runtime UPDATE/DELETE grants có giới hạn. Reuse không đơn thuần rename TypeScript; phải kiểm tra SQL permissions/FKs/checks. |
| Media cleanup biết Order refs | [PrismaMediaCleanup.refs/scan/claim](../../../backend/src/modules/media/infrastructure/prisma-media-cleanup.ts) đếm `orderMediaReference`; raw SQL `NOT EXISTS order_media_references` | New snapshot refs không được bảo vệ nếu chỉ tạo FK/table mới; provider purge vẫn có thể xóa bytes. |
| Database cleanup race guards biết Order refs | [media cleanup migration](../../../backend/prisma/migrations/20261110000100_media_cleanup_guards/migration.sql) trigger `order_media_cleanup_guard`, `guard_media_cleanup_job` | Cần forward migration mở rộng guard, cùng media row lock/MVCC coordination. Không sửa applied migration. |
| I05 delete eligibility là Order history | [project repository](../../../backend/src/modules/calendar-projects/infrastructure/prisma-project.ts) `orderHistory()`; [domain](../../../backend/src/modules/calendar-projects/domain/project.ts) `requireDeletionEligible()` | Snapshot không Order hiện vẫn có thể được báo deletionEligible=true. FK Restrict có thể chặn cuối cùng nhưng không đủ hợp đồng UX/error; không báo sai HAS_ORDERS để né adaptation. |
| I05 deletion xóa artifacts | `remove()` gọi `aRTargetArtifact.deleteMany` sau xóa AR config | Snapshot phải giữ artifacts; chọn archive-only sau finalization tránh command delete này, đồng thời DB Restrict là lớp bảo vệ cuối. |
| I02 disable/restore biết paid Order shares | [identity repository](../../../backend/src/modules/identity/infrastructure/prisma-identity-repository.ts) `changeStatus()` update shares qua `order.ownerId`, restore yêu cầu settlement | Grant mới cần suspension/restoration boundary tương ứng; account active check chỉ giải quyết disable, không tự bảo đảm enable cần operator review. |
| I07 authoring đã ghi preparation job | [project repository](../../../backend/src/modules/calendar-projects/infrastructure/prisma-project.ts) `saveAR` ghi PREPARING/null artifact và `AR_PREPARE:project:revision` | I08 phải consume identity/job hiện có, không tạo duplicate authoring flow hay giả READY. AppModule hiện chỉ wire MediaCleanup handler. |
| Root revision và AR config source revision khác vai trò | `replaceMonth`/date edits advance Project version; chỉ `saveAR` trong repository đang set config `sourceRevision` và enqueue preparation | Không assume một lần save AR bảo đảm target cho mọi preview tương lai. I08 phải xác minh source/render hash và current reviewed revision, invalidate derived readiness/reprepare khi target source thay đổi. |
| AR config read tách khỏi preview | [project controller](../../../backend/src/modules/calendar-projects/interface/project.controller.ts) GET `:id/ar/config`; [AR authoring UI](../../../frontend/src/features/calendar-projects/ar-authoring.tsx) | Đọc saved config không chứng minh AR-ready. Giữ I07 contract; I08 thêm readiness/preview endpoint đúng nghĩa. |

## 3. Option A — Dedicated Shareable Calendar Snapshot (khuyến nghị)

**HYPOTHESIS:** thêm relational root tạm gọi `ShareableCalendarVersion`, children `ShareableMonthSnapshot`, `ShareableSpecialDateSnapshot`, `ShareableMediaReference`, `ShareableARSnapshot`; thêm `CalendarVersionShare`, `CalendarVersionRecipientSession`. Đây là tên đề xuất để review, không đòi tạo đúng tám tên này nếu thiết kế chi tiết chứng minh tổ chức khác tương đương.

Root có stable UUID, ownerId/projectId, sourceProjectRevision, captured year/title/dedication/template identity+names/layout/style và schema version của bounded metadata. Source revision phục vụ concurrency/provenance, khác snapshot UUID và không trở thành trạng thái Project. Đề xuất uniqueness `(projectId, sourceProjectRevision)` để finalization lặp cùng revision dùng một version; same-key retry luôn trả đúng original result, different payload/key semantics được chốt trong contract. Có thể review lại uniqueness nếu yêu cầu nhiều publication của cùng revision xuất hiện; P0 chưa cần.

Finalization kiểm tra active owner, Working, exactly 12 months, saved/reviewed current revision, một Ready calendar image, một AR-ready target/reveal và successful current preview review. Zero dates hợp lệ. Không quantity/contact/quote/settlement/Fulfillment. Snapshot chưa có grant cho đến owner explicit Share.

I08 phải phân biệt Project concurrency revision với AR configuration source revision. Nếu source target phụ thuộc rendered month/layout đã thay đổi sau `saveAR`, artifact cũ không được tự coi là Ready cho current preview. Có thể bổ sung explicit owner preparation command ở I08 để tạo intent cho saved preview hiện tại, không thay I07 write contract; GET readiness vẫn read-only. Reuse bytes khi hash giống nhau chỉ hợp lệ nếu provenance/version binding được chứng minh, không so sánh riêng một status flag.

Capture nguyên tử qua Project-root lock hiện có và cùng transaction context: root/12 children/optional dates/media/artifact pins/idempotency outcome. Kiểm tra target source revision/render provenance, Ready/media ownership/contentVersion, artifact hash/immutable identity. Không gọi compiler/provider trong transaction. Preparation cũ đến muộn không được đè current config; historical artifact được giữ riêng. Nếu chỉ có `.mind` của ảnh synthetic, chưa đủ chứng minh target là đúng trang lịch được finalized.

Snapshot tham chiếu immutable asset+contentVersion và immutable artifact bytes/metadata; no mutable Project join cho recipient display, no dynamic Cloudinary transformation đổi lịch sử. Thay layout/preset/media/message sau khi đã share tạo revision/version tương lai, không sửa version cũ. Identity strings/captions phải giữ đúng validation Unicode của I05/I07, không âm thầm truncate theo VarChar legacy commerce.

Mỗi snapshot có tối đa một current share/generation, nhiều anonymous recipient leases. Create/rotate secret chỉ trả trong mutation hoặc valid encrypted replay; digest-only persistence và 24-hour replay window như baseline. Rotate/revoke lock share root; recheck generation/status/current owner trên mỗi subsequent content/target/GET/HEAD/Range. Account disable và explicit restore phải hoạt động với cả legacy và new shares, không biến enable thành auto-resurrection. Cookie recipient không cấp owner rights.

**Lifecycle đề xuất:** snapshot immutable không xóa qua ordinary P0 API; sau finalization Project chỉ archive/restore, kể cả revoke hoặc chưa share. Existing grants sống qua archive; first-time grant cần Working. Revoke chặn truy cập ngay, không tháo historical media pins. Retain snapshot/media/target đến final assessment; documented cleanup trong 30 ngày sau assessment theo BR-PRV-004/005, trừ yêu cầu khác của trường. Không có assessment date cụ thể được suy diễn. End-of-demo purge dùng authority riêng; ordinary runtime không có DELETE history.

Future Checkout có thể capture chính xác snapshot này thành `OrderCalendarVersion` bằng copy relational immutable data và pins, cộng price/contact mới theo approved commerce rules. Không cần generalize tất cả bảng ngay. Việc Order có thể tham chiếu root chung là tùy chọn future ADR, chưa được chọn ở CR này. Share không tự biến thành purchase entitlement.

| Criterion | Assessment A |
| --- | --- |
| Correctness | Tách publication khỏi purchase, version identity rõ; không fake Order/paid status. |
| Existing code reuse | Reuse transaction/locking, idempotency pattern, MediaStorage, verified facts/private stream, immutable ARTargetArtifact, JobRecord, cookie/digest primitives; hiện **chưa có snapshot application service** để reuse nguyên khối. |
| Database impact | Add tables/indexes/FKs/composite owner/version constraints/runtime grants; forward migration cho cleanup guards. Legacy commerce tables/data giữ nguyên. |
| API compatibility | New owner resource family; existing I07 DTO unchanged; deletion eligibility/error và account restoration cần coordinated adaptation. Planned recipient DTO giữ safe shape; không claim runtime migration-free. |
| Security/privacy | Separate version-bound shares/sessions, no-store delivery và full reference pin checks; rủi ro new refs bị GC bỏ sót hoặc leases vượt scope. |
| Future Order/Payment integration | Commerce retained dormant; copy fixed version vào existing Order snapshot sau review. Duplicate structural concepts là tradeoff chấp nhận tạm thời. |
| Complexity | Vừa–cao cho snapshot/capture; cao cho full sharing/security; tránh broad rewrite. |
| Migration/regression risk | Vừa: additive schema nhưng cleanup, delete và status restoration là critical integration patches, cần real PostgreSQL race/upgrade tests. |

## 4. Option B — Generalize/reuse existing snapshot infrastructure

**HYPOTHESIS:** đổi root `OrderCalendarVersion` thành commerce-neutral immutable calendar version và cho Order link vào version. Đổi share/session từ Order binding sang version; capture vẫn relational, reuse children. Giữ separate commerce price/contact/settlement, không dùng unpaid Order làm completed purchase. Nếu retained `orderId` nullable, cần discriminator và CHECK/FK bảo đảm chính xác một subject, không để dual binding mơ hồ; optional FK đơn lẻ là chưa đủ.

| Criterion | Assessment B |
| --- | --- |
| Correctness | Có thể đúng nếu domain version trung lập và purchase obligations riêng; reuse tên Order nhưng âm thầm đổi nghĩa là không đúng. |
| Existing code reuse | Reuse relational child tables/constraints/test fixture patterns nhiều hơn A; reuse use-case ít vì chưa có commerce/sharing services. |
| Database impact | Thay required `orderId`, composite unique/FKs ở root, sessions, share uniqueness; SQL grants/immutability/migrations/test fixtures cần expand/backfill/validate. Không sửa old migration. |
| API compatibility | Giữ old commerce projection khi P1 quay lại; thêm version routes. Existing legacy resource IDs/lease relationships phải được bảo toàn bằng migration mapping. |
| Security/privacy | Same access-first/owner/generation checks; nguy cơ nullable subject, wrong join, new grants accidentally exposed qua Admin Order inspection. |
| Future Order/Payment integration | Root chung đẹp hơn về lâu dài; phải quyết định một version có bao nhiêu Orders/shares và giữ lịch sử paid semantics. |
| Complexity | Cao hơn A trong compatibility design, backfill và regression tại I01; không chỉ rename class. |
| Migration/regression risk | Cao; hiện không biết shared DB có bao nhiêu Order/share/lease rows. Phải inventory được phép trước rollout, không giả định empty DB. |

B đáng cân nhắc nếu roadmap dài hạn cần canonical version chung và team chấp nhận migration cost. Với yêu cầu bảo toàn foundations và cắt mandatory scope, chưa có bằng chứng lợi ích reuse bù rủi ro để chọn B.

**Shortcut bị loại:** tạo synthetic CheckoutIntent/Order không paid, zero-price order hoặc test settlement để satisfy existing FKs. Nó vẫn kéo price/contact/lifecycle/fulfillment semantics vào Core, vi phạm BR-RDY/SHR hiện hành và khiến unpaid purchase trông như entitlement. “Bỏ paid check” không phải minimum correct change.

## 5. Compatibility classification theo I00–I07

| Boundary | Phân loại | Nội dung tương lai cần approval |
| --- | --- | --- |
| I00 app topology/DS/i18n | No change required | Dùng lại foundations; I15/I16 chỉ hoàn thiện coverage, không redesign tokens. |
| I01 commerce tables/applied migrations | No change required đối với history hiện có; Additive change only cho schema A | New tables/relations/grants, regenerated Prisma client. Forward migration mở rộng cleanup functions có sẵn là adaptation SQL được review. Không drop/rename legacy tables. |
| I02 login/session/CSRF | No change required | Reuse principal security; recipient principal mới riêng. |
| I02 suspension/restoration | Contract adaptation required | Add new grant suspension + explicit audited restoration trong same transaction boundary; không bỏ legacy settlement gate. |
| I03 prototype/port/history | No change required cho spike | Handoff constraints được consume tại I08/I12. Acceptance timing/conditional approval chưa được coi là đóng. |
| I04 Template/pricing capture | No change required | Positive USD price vẫn giữ trong existing Template/Project contracts dù không checkout; không bắt migration bỏ price. |
| I05 create/month/root version/archive | No change required | Giữ current contracts và Project Working/Archived. |
| I05 deletion eligibility/error/retained artifact handling | Contract adaptation required | `deletionEligible` phản ánh cả finalized history; new error code phù hợp snapshot, không lạm dụng PROJECT_HAS_ORDERS; archive-only rule là behavior extension cần business approval. |
| I06 upload/finalize/private bytes | No change required cho owner flow | Reuse adapter và trusted readiness; new recipient delivery authorization bổ sung. |
| I06 retention/cleanup | Contract adaptation required | Every refs/scan/claim/job guard phải xét snapshot media pins; lock ordering nhất quán với capture, bao gồm status Ready/deletedAt/tombstone. |
| I07 Studio/AR authoring/API | No change required cho current work; Additive change only sau acceptance | I08 consume existing AR_PREPARE và current config, không đổi write semantics, conflict/replay rules hay rebase I07. |

Option A không cần breaking rewrite theo thiết kế đề xuất, nhưng DB migration vẫn bắt buộc. Nếu chi tiết cần thay non-null old FKs/rename semantics thì đã bước sang B và phải review lại. “No breaking rewrite” không có nghĩa “không tác động code đã hoàn tất”.

## 6. Files/modules/endpoints có thể thay đổi sau approval

| Existing location | Label | Future change |
| --- | --- | --- |
| `backend/prisma/schema.prisma`, new migration directory | VERIFIED binding; HYPOTHESIS addition | Tables/relations/grants/retention guard extensions theo A; không sửa migration đã applied. |
| `backend/src/modules/calendar-projects/infrastructure/prisma-project.ts` | VERIFIED | Consistent snapshot source read qua public port; delete eligibility/history và artifact-retention behavior cần adaptation nhỏ. |
| `backend/src/modules/calendar-projects/application/project-owner.ts`, `domain/project.ts`, `application/project-repository.ts`, `interface/dto.ts` | INFERRED affected callers | New deletion eligibility reason/policy thay vì giả Order; giữ existing creation result replay shape và I07 child contracts. |
| `backend/src/modules/identity/infrastructure/prisma-identity-repository.ts` | VERIFIED | Extend account disable/explicit restore orchestration cho new grants, cùng audit; legacy paid checks giữ nguyên. |
| `backend/src/modules/media/infrastructure/prisma-media-cleanup.ts`, associated specs/scripts | VERIFIED | Refs/SQL scan/claim bao gồm new snapshot pins; regression physical-purge race. |
| `backend/prisma/migrations/20261110000100_media_cleanup_guards/migration.sql` | VERIFIED source reference only | **Không sửa file này**; new migration replace/extend guards bảo vệ new refs. |
| `backend/src/platform/database/infrastructure/prisma-transactions.ts`, `platform/jobs/job-runner.ts` | VERIFIED reusable infrastructure | Dùng transaction/worker ports; chỉ bổ sung composition/job handler khi cần, không redesign. |
| `backend/src/app.module.ts`, `backend/src/worker.ts` | VERIFIED | Wire AR preparation, version finalization và sharing modules/handlers mới sau approval. |
| New `calendar-versions`, `sharing`, `ar` modules | HYPOTHESIS | Owner finalization/read, leases, scoped content/target/reveal, adapter. Directories chưa có tại baseline. |
| `backend/src/modules/calendar-projects/interface/project.controller.ts` | VERIFIED | I08 add preview/readiness/AR preview; giữ GET `/ar/config`, PUT/DELETE `/ar`. Không gán Ready cho authoring. |
| `backend/openapi.json`, `frontend/src/api/generated.ts`, future API wrappers | VERIFIED | Regenerate từ reviewed DTO; không hand-edit generated contract. |
| `frontend/src/app/account/page.tsx`, `features/calendar-projects/project-workspace.tsx`, `project-detail.tsx` | VERIFIED | My Projects/navigation to version/share, deletion message; giữ actor cache clearing/draft recovery. |
| New preview/version/recipient routes/features, `frontend/src/i18n/` | HYPOTHESIS | Saved preview, finalize/share controls, camera/fallback and VI/EN/theme/a11y. Không redesign current Studio. |
| `backend/scripts/test-database.mjs`, `test-project-rest.mjs`, `test-media-cleanup.mjs`, frontend e2e | VERIFIED tests exist; INFERRED new cases | Append new schema/race/authorization cases, giữ commerce foundation protections; stage old payment acceptance P1. |

**Proposed new routes**, đều dưới `/api/v1`, chưa phải approved API:

| Owner/recipient boundary | Đề xuất |
| --- | --- |
| Finalize | POST `/projects/{id}/calendar-versions`, body `reviewedProjectVersion`, If-Match + Idempotency-Key; new intent stale → 412; accepted replay sau auth trả original outcome trước stale validation. |
| History | GET `/projects/{id}/calendar-versions`; GET `/calendar-versions/{id}` và scoped owner media/target paths. Không serialize contact/price/Order fields. |
| Sharing | POST/GET/DELETE `/calendar-versions/{id}/share`; POST `/calendar-versions/{id}/share/rotate`; same owner/version predicates và preconditions. |
| Recipient | Giữ planned `/recipient/access`, `/experience`, `/targets`, target artifact/reveal và `/media/{referenceId}` semantics; internal binding sang approved snapshot. |
| Preview/readiness | Existing planned `/projects/{id}/preview`, `/readiness`, `/ar`, `/ar/preview`, scoped artifact; `finalizationReady` là additive field proposed, không silently rename `orderReady`. |
| Preparation refresh nếu cần | HYPOTHESIS: POST `/projects/{id}/ar/preparations` với reviewed revision và intent/preconditions cho I08; reuses existing job identity; không tạo side effect trong GET hoặc sửa I07 authoring contract. API owner chốt khi source/render strategy được xác định. |

API Contract hiện có sharingReady trong Order. New version response cần riêng share-readiness; không suy từ Project mutable hiện tại. Nếu schema/query DTO cũ có `orderReady`, chỉ giữ khi nó mang đúng business definition và hoãn consumer commerce; không trả giá trị giả. Tên error mới và canonical version resource phải được API owner approve trước generate.

## 7. Security/AR acceptance changes và rollback limits

T04 giữ atomic 12 months và thêm new snapshot path. T05/T16/T19/T24/T26 cần thêm Core variants; không silently reuse ID với nghĩa đã đổi. T14/T15/T17/T20/T21/T22/T23/T18 draft-denial giữ nguyên mục đích và mở rộng subject. T06/T07/T08–T13/T25 commercial paths chuyển P1 acceptance, còn persistence regression của I01 vẫn chạy. INV-04/05/12/14 cần wording mở rộng version/history; INV-06/07/09/10/13 giữ commerce truth và applicability P1, không viết lại thành no-payment sharing.

R1 V08/V10 ở I08, V09 snapshot/history ở I09-R2, V01–V07/V11 ở I12; V12 license/compatibility trước dependency use và final integration. Đây là remapping proposal, không claim đã executed. Target recognition trên mobile HTTPS, real camera lifecycle và full scan network privacy trace còn UNKNOWN theo historical evidence; no mocks/QR substitute.

Migration rollout tương lai: expand tables/guards trước enable writes, deploy new consumers cùng cleanup/status/delete adaptations, gate new entrypoints cuối cùng. Kiểm tra legacy rows trên môi trường được phép và blank+upgrade fixtures; không assume shared DB empty từ local source. Rollback disable/revoke new access nhưng tiếp tục hiểu new pins và retained history; không deploy cleanup binary cũ để purge. Không có data migration hoặc app changes nào được thực hiện trong CR này.

## 8. Snapshot Sharing lifecycle decisions R2

SRS hiện hành và approved BR đều Order-bound; bảng này là **HYPOTHESIS / DECISION REQUIRED**, không phải policy đã áp dụng. Option A vẫn phù hợp hơn B để bảo toàn foundations, nhưng cần các amendment dưới đây. Không có fake Order/payment; independent finalization dùng **proposed FR-26/UC-13**, giữ FR-15/16 original semantics trong P1.

| Lifecycle concern | VERIFIED current academic / technical baseline | Proposed minimum correct rule | Required decision / future acceptance |
| --- | --- | --- | --- |
| Finalization readiness | FR-11 tách Preview/AR/Order readiness; FR-15 đặt Working/current reviewed revision/12 months/Ready image/AR gate; BR-RDY-003 | Separate finalizationReady: saved Working + active owner + exact reviewed revision +12 months +one Ready image +genuine prepared target/reveal; zero dates valid; no commerce fields | Approve FR-11/26 + BR amendment. Preview incomplete vẫn được; new finalize stale →412; no fake readiness. |
| Snapshot identity/content | FR-16/INV-05 chỉ bảo vệ Order history; required orderId schema | Stable UUID, sourceProjectRevision, captured baseline/render/layout/text/dates/media contentVersion/AR target-source/artifact/reveal/fallback; relational immutable root/children | Approve new subject/schema; runtime insert/read-only history, no updates/deletes; không truncate existing Unicode text. |
| Project deletion | FR-06/BR-PRJ-006 cho delete nếu never-ordered; repo eligibility chỉ Order history | Archive-only sau bất kỳ finalized snapshot, kể cả chưa share/revoked; new snapshot FK Restrict + correct policy/error/eligibility | **DECISION REQUIRED:** behavior amendment FR-06/INV-14 và I05 patch. Không fake HAS_ORDERS; finalize-vs-delete atomic race proof. |
| Archive/restore | FR-06/20, BR-PRJ-005: Archived read-only, không first share; existing grants controlled separately | No new finalize/first grant khi Archived; existing versions/grants còn, owner được revoke/rotate. Restore cho phép future edit/finalize, không tự share/rotate/remap | Approve applicability independent version; permission tests cả archive/restore, retained artifacts không bị delete. |
| Multiple finalized versions | FR-16 cho multiple intentional Orders; SRS chưa có independent multi-version rule | Project r1→V1, r2→V2; cùng source revision reuse một snapshot theo proposed uniqueness. Mỗi version có own current grant; V2 không sửa/rotate/revoke V1 hoặc thành latest recipient view | **DECISION REQUIRED:** uniqueness `(projectId, sourceProjectRevision)` và per-version grants. Không áp “one share per Project” thay baseline one share per Order. Concurrency/replay proofs. |
| Share creation | FR-20/BR-RDY-004/SHR-001 yêu cầu paid immutable Order; first source Working | Explicit active owner grant cho finalized intact AR-ready snapshot, separate from finalization. Không payment prerequisite; no auto-publication | Approve FR-20/UC-09 and new version owner routes; one active grant/version; safe anonymous projection. |
| Rotation/revocation | FR-20/BR-SHR-004/CON-006, INV-12: next requests deny old credential | Atomic version-scoped generation; old credential/lease deny mọi subsequent reveal/artifact/media GET/HEAD/Range/fallback; Archived vẫn revoke/rotate được | Keep security obligations; concurrent rotate/revoke chỉ one current state; idempotent replay không resurrect. Bytes đã tải không thể thu hồi, không cho phép thêm delivery. |
| Share/lease expiry | SRS FR-20/NFR-02 separate recipient session; BR-SHR-005/Architecture §14 link không tự expiry, lease24h | Retain no auto expiry for live share; lease expiry không revoke share; exchange lại valid link; raw-secret replay encrypted24h, expired replay không regenerate | Approve carry-forward; invalid/expired credential/session safe404; no token logs/localStorage; restore không bỏ expiry/generation check. |
| Account disable/re-enable | FR-22/BR-ID-010/PRV-003 suspend/reviewed restore; repository restore dùng paid Order settlement | Extend same transaction boundary to new grants; deny owner/recipient immediately on disable; enable alone không auto restore suspended grants; explicit eligible restore audited, revoked stays revoked | Approve I02 bounded adaptation; disable/enable/rotate/exchange race tests, không bỏ legacy paid rules cho legacy shares. |
| Media/artifact retention | FR-10/NFR-07 và SRS data section giữ ordered pins through assessment; I06 cleanup/guards chỉ biết Order refs | New snapshot pins retain bytes/artifacts independent edits/library removal/archive/revoke đến assessment cleanup. Runtime không delete history; cleanup window30days sau assessment trừ institution policy | Approve BR-MED/PRV subject expansion; I06 SQL+application guards before writers; no physical purge while new pins active; no permanent-retention promise. |
| Stale revision/preparation | NFR-06/API If-Match; I07 root version advance và saveAR sourceRevision/job | New finalize source/review/version phải coherent under root lock; late preparation không update wrong revision; accepted authorized same-intent replay returns original snapshot | Current auth/grant state always checked before replay; new stale intent412; changed payload conflict; media jobs/consumer locks coordinated. |
| Historical target mapping | FR-12/13/20 + BR-AR-002/INV-08; current artifact rows immutable | Resolve `(authorizedVersion, targetId)` to pinned reveal only; source is actual frozen calendar image/region; no live Project/template/provider lookup supplies content | Approve new AR source provenance contract; §9 positive +negative real device proof; same target image across versions never grants access itself. |
| Future Checkout/Order | FR-15/16/17/18 và Order schema remain | Future reviewed checkout may copy fixed calendar data/pins into Order snapshot, add captured price/contact/quantity separately. Existing Order/payment/Fulfillment truth preserved | No implementation now; P1 capture from finalized version needs explicit eligibility and price rules review, not automatic conversion/share→purchase entitlement. |

Option A chỉ cần additive persistence và bounded existing-boundary patches theo proposal. Nếu cấm sửa I02/I05/I06 tuyệt đối, **UNKNOWN/không đủ quyết định để triển khai đúng**, không xử lý bằng Order giả hoặc bỏ retention/restoration/deletion checks. Việc snapshot có per-revision uniqueness, archive-only deletion và per-version share còn cần Lead chấp thuận, không được viết như accepted lifecycle.

## 9. AR acceptance actual finalized calendar image

**HYPOTHESIS — mandatory proposed evidence protocol**, derived từ SRS FR-12/13/14/20, NFR-04/06/07/09, WBS8.2/9.2/12.1/12.2 và BR-AR/RDY. Actual supported-device run remains UNKNOWN; source inspection không chứng minh recognition success.

| Gate | Evidence cần thu thập sau approval | Pass/fail boundary |
| --- | --- | --- |
| AR-R2-01 Frozen calendar source | Lưu immutable preview/render image của đúng sourceProjectRevision sẽ finalize; captured template/layout/preset/assets/text/fonts/render version/dimensions. Nếu chỉ target một designated region/image, ghi rõ month/region coordinates và transformation từ full frozen calendar image | Creator/recipient nhìn được vị trí target thực tế trên lịch. Không dùng arbitrary synthetic sample hoặc reveal image chưa được đặt vào trang lịch để thay source. Không hứa print-ready export. |
| AR-R2-02 Preparation provenance | Source image bytes/hash (hoặc canonical derived-region bytes và full-source hash + transform), compiler/adapter version/config, immutable artifact identity/hash, targetId. Source compiler input phải chứng minh derived từ frozen image | Raw bytes/hash chain chứng minh correspondence; artifact-ready flag hoặc hash riêng `.mind` không đủ. Derived target không khớp current rendered calendar phải Unready/reprepare. |
| AR-R2-03 Atomic snapshot binding | Capture snapshotUUID/sourceRevision/month/region/source hash/artifact ID/hash/targetId/reveal reference/contentVersion/readable fallback trong consistent finalized capture | Không trộn revision, no mutable latest-target lookup; source/template/media edit tạo future readiness/version, không đè artifact cũ. Metadata fields còn phải review, không claim schema đã chứa đủ. |
| AR-R2-04 Genuine device positive | Recipient với valid scope mở product HTTPS, actual camera scans on-screen hoặc paper reproduction của chính frozen calendar image/region; lưu device/OS/browser/build/version ID/target ID và conditions/attempts/found-lost-refound/correct personalized reveal | Actual recognizer event + intended content visible, camera permission/lifecycle đúng; independent executor khác implementer ký evidence. QR navigation, injected event, mock/fixture flag, generic spike target hoặc chỉ owner preview không pass. |
| AR-R2-05 Version/privacy negatives | Sau Project/template/media edits, scan original calendar image qua old authorized snapshot vẫn old reveal; new version không remap old. Wrong owner's/version target, unknown/ambiguous target và unrelated media references tested | Recognition event không authorize; backend scope denies unauthorized mapping. Với duplicate image across versions, current recipient session quyết định đúng version, không global target→media lookup. |
| AR-R2-06 Access/camera/fallback | Valid same-content fallback khi camera denied/unsupported/artifact unavailable; revoked/rotated/disabled/expired lease denies subsequent content/target/media; missing reveal media safe unavailable; Stop/leave tracks released, actual scan network/storage privacy trace | No private leakage or guessed content; transcript/alt/readable content meaningful; no recording presented as live run. Missing artifact có thể dùng authorized reveal fallback, không fabricate recognition success. |

AR-R2-xx là **CR acceptance labels**, không được coi là official academic FR/UC IDs. I08 owns source/render/preparation/integrity/owner preview (V08/V10), I09-R2 owns captured history V09, I12 owns real recipient/device/privacy/manual/independent recognition (V01–V07/V11/V12 as applicable). WBS9.1 original real-device requirement chưa tự được supersede bởi pending I03 R1 timing addendum; Lead cần approve timing hoặc cung cấp missing original proof.
