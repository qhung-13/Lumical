# CR-LUMICAL-01 — Core MVP Scope Refinement

**Status: PROPOSED — DECISION REQUIRED**  
**Revision 2 — Academic SRS/WBS Reconciliation.** Ngày điều tra: 2026-11-21 (Asia/Saigon). Baseline: `dev`, HEAD `0f71de1079672bc621f30419a74629e8f3fb6189`. Revision 2 supersede các kết luận thiếu academic sources của Revision 1; không đổi APPROVED baseline.

Đây là proposal để Project Lead và authority owners review; không thay thế baseline APPROVED, không cho phép triển khai và không đổi trạng thái task.

## A. Executive Summary

Nên tập trung LumiCal vào thiết kế lịch kỷ niệm cá nhân hóa 12 tháng và chia sẻ một phiên bản cố định có genuine AR reveal. Hành trình đề xuất: **Calendar Studio → Calendar Preview → Version Finalization → Recipient Sharing → AR Experience**. Template là curated layout; target recognition phục vụ nội dung được chủ động liên kết, không phải bài toán generic image classification.

Đề xuất giảm việc có ý nghĩa: bỏ khỏi mandatory acceptance Checkout, PaymentGateway/PayPal, verified webhook/recovery, simulated Fulfillment và commercial history. Tuy nhiên, không thể chỉ bỏ paid check: persistence, retention, deletion eligibility và account/share restoration đang ràng buộc Order. Khuyến nghị **Option A: snapshot độc lập, additive schema**, giữ nguyên commerce schema và applied migrations; cho phép các adaptation nhỏ được review ở boundary I02/I05/I06 sau approval. Không refactor hay làm lại I00–I07.

**Kết luận khả thi có điều kiện. VERIFIED:** SRS đã cung cấp có 25 FR/14 NFR/12 UC; WBS có 35 packages và proposed 7-week plan/end-week6 freeze. **UNKNOWN:** available hours, lịch theo ngày, velocity và khả năng giữ freeze sau các gate snapshot/AR/UX. AR trên thiết bị thật và independent acceptance vẫn chưa được chứng minh đầy đủ. Nếu “bảo toàn I00–I07” có nghĩa tuyệt đối không được sửa một dòng nào trong tương lai, phương án snapshot này chưa đáp ứng; cần approval cho ngoại lệ boundary. Lượt điều tra này giữ nguyên toàn bộ các file đó.

## B. Current State Verification

### Git và giới hạn kiểm chứng

- Ban đầu R1: `dev...origin/dev`, HEAD như trên; tracked working tree sạch; duy nhất untracked `lumical.dbml`. R2 bắt đầu với năm proposal files đã có và vẫn untracked, cùng `lumical.dbml`; không switch/fetch/reset/stage/commit/push, không kết nối hay sửa database.
- `origin` trong local config: `https://github.com/qhung-13/Lumical.git`. Merge references bên dưới là bằng chứng từ local Git, không phải kiểm tra trực tiếp GitHub review/CI hay xác nhận remote còn mới nhất.
- Không tìm thấy AGENTS.md áp dụng ở repo/ancestor đã kiểm tra. **R2 đã đọc đầy đủ** `C:/Users/LENOVO/Downloads/LumiCal_SRS.docx` và `C:/Users/LENOVO/Downloads/LumiCal_WBS_Revised.xlsx`; không có `docs/references/academic/` hoặc separate `_Revised` SRS đã tìm thấy. Exact IDs, source table/cell locators, hashes và authority reconciliation ở [Academic Crosswalk](ACADEMIC_CROSSWALK.md#1-sources-và-authority-reconciliation). SAD/source archives mà Legend nhắc tới chưa được cung cấp/inspect.
- `Lumical_Old/` bị ignore, có `database/` và `source/`; không phải authority V2 và không được dùng để chứng minh nghiệm thu V2. `lumical.dbml` untracked không phải Prisma source of truth.

### Implementation, merge và acceptance là các loại bằng chứng khác nhau

| Item | Bằng chứng local đã kiểm tra | Kết luận có thể xác minh |
| --- | --- | --- |
| I00 | Foundation `0f29fe0`; merge [PR #13](https://github.com/qhung-13/Lumical/pull/13) `63822c7`; DS/i18n shells, CI/build/test scaffolding | Implementation đã merge. [Planning](../../../planning/I00-repository-project-foundation.md#ixx-acceptance-criteria) còn manual/reviewer gate; không tự đổi DONE. |
| I01 | Prisma schema và migration history từ 20261012; [execution evidence](../../../planning/I01-database-foundation.md#execution-evidence--2026-10-12) | Persistence commerce/history/access đã có. Không đồng nghĩa Checkout/Sharing API đã chạy. |
| I02 | Merge [PR #7](https://github.com/qhung-13/Lumical/pull/7) `95ebc97`; identity module, status APIs, tests | Có implementation và historical security evidence; planning vẫn có IN_REVIEW/manual gate. |
| I03 | Merge [PR #23](https://github.com/qhung-13/Lumical/pull/23) `1159c13`; prototype và [P05](../../../spikes/ar/I03-P05-ar-technology-recommendation.md#1-decision-status) | MindAR SELECT WITH CONDITIONS; review-pending addendum, không phải final mobile/device acceptance. |
| I04 | P01–P05 merge #26–30; closure [PR #31](https://github.com/qhung-13/Lumical/pull/31) `281597e`; [closure report](../../../evidence/I04-acceptance-closure.md#trạng-thái-bàn-giao) | Catalog/Admin revisions có thực; closure ghi READY FOR LEAD REVIEW và manual zoom còn thiếu. |
| I05 | P01–P06 merge #33–40; hardening [PR #41](https://github.com/qhung-13/Lumical/pull/41) `073a98b`; [final verification](../../../evidence/I05-Hardening-Final-Verification.md) | Ownership/lifecycle/twelve months/version đã có; D01/D02 proposal và deployment inventory không được coi là approved. |
| I06 | Merge #39, #43–45, #47–50; [P07 evidence](../../../evidence/I06-P07-media-acceptance.md) | Private upload/stream/cleanup đã có; historical 23 PASS/2 NOTE/0 SKIP ngày 2026-11-13, không phải rerun tại HEAD này. |
| I07 | Merge #52 P01, #53 P02, #54 P03, #55 P04, #57 P05; HEAD merge #57 | Có contracts, Studio shell, months, dates, AR config. P06/P07 còn trong [task breakdown](../../../planning/I07-studio-personalization.md#task-breakdown); không thấy local merge tương ứng. Tiếp tục I07, không tuyên bố DONE. |
| I08–I20 | [Roadmap](../../ROADMAP.md#3-milestones), task documents, AppModule, generated OpenAPI | Planned; chưa thấy application modules/endpoints preview, finalization, sharing, recipient scanner, commerce tại HEAD. Không đánh dấu hoàn thành dựa vào schema. |

[Planning README](../../../planning/README.md#full-ixx-ownership-matrix) còn I00–I03 IN_REVIEW, I04–I07 TODO, lệch reported status và merge history. Cần Lead reconcile bằng approval records; báo cáo này không thay các trạng thái. UI migration merge #56 cũng không tự phê duyệt [visual CR còn pending](../../../evidence/PROPOSED-Legacy-Visual-Change-Request.md).

**Academic status reconciliation:** WBS!I9/I11/I12 ghi I00/I01/I02 Hoàn thành theo xác nhận nhóm; Legend!A15:C16 cảnh báo planning cũ và “Chưa xác nhận” không đồng nghĩa chưa bắt đầu. Đây là reported completion provenance bổ sung, không thay independent acceptance proof, không đánh dấu lại task. Academic SRS còn yêu cầu Order/Sandbox/paid sharing như approved R04; việc bỏ commerce vẫn cần scope approval mới.

## C. Lecturer Feedback Assessment

1. **Problem statement:** phản hồi có cơ sở nếu đề tài được mô tả bằng template/recognition mà thiếu mục đích. Product Scope hiện đã định nghĩa memory product, nhưng purchase journey làm thông điệp dài. Định nghĩa mới rõ hơn và phù hợp C03–C10; chưa phản ánh toàn bộ approved scope vì đã bỏ sandbox commerce bắt buộc.
2. **Feasibility:** SRS Bảng 3 xác nhận đúng **FR-01–FR-25 đều P0**, Bảng 4 có 14 NFR và Bảng 6 có 12 UC; 30 capabilities/126 Pxx tasks là các grain khác, không thay academic IDs. Giảm số câu FR không giảm effort. Cần bỏ cả endpoint families, provider acceptance, retry/race cases và admin workflows khỏi mandatory gate; WBS crosswalk kiểm tra actual package reduction.
3. **Khác smartphone calendar:** trọng tâm là một vật phẩm kỷ niệm được cá nhân hóa và trao cho recipient, cùng liên kết phiên bản/target/reveal ổn định. Không tối ưu scheduling, reminders, sync công việc hoặc quản lý lịch họp. Đây là khác biệt use case và integrated journey, không khẳng định độc quyền toàn cầu hay kết luận khảo sát thị trường.

## D. Recommended Problem Statement

**Problem Statement:** Người tạo quà kỷ niệm cần kết hợp ảnh, lời nhắn và ngày có ý nghĩa thành một lịch 12 tháng dễ thiết kế, đồng thời trao cho người nhận quyền xem một nội dung số tương tác ổn định. Việc chỉnh sửa bản nháp sau đó không được đổi kỷ niệm đã chia sẻ hoặc làm lộ tài liệu cá nhân khác. Đây là giả thuyết nhu cầu sản phẩm theo Product Scope §2, chưa phải kết quả user research.

**Định nghĩa đề xuất:** “LumiCal is a web-based system for designing personalized twelve-month memory calendars and sharing interactive memories through augmented reality.”

“Xây dựng hệ thống web hỗ trợ thiết kế lịch kỷ niệm cá nhân hóa 12 tháng và chia sẻ nội dung kỷ niệm thông qua công nghệ thực tế tăng cường (AR).”

| Thành phần | Đề xuất |
| --- | --- |
| Target Users | Creator/Calendar owner không cần chuyên môn thiết kế; recipient có thể không có account; Guest khám phá; Admin quản lý catalog và security support. |
| User Needs | Lưu và tiếp tục lịch riêng tư; chỉnh 12 tháng; chọn media/ngày/lời nhắn; xem đúng bản đã lưu; chủ động phát hành và thu hồi quyền xem. |
| Proposed Solution | Guided Studio dùng curated Template, preview/readiness, immutable snapshot, owner grant, scoped AR recognition và authorized same-content fallback. |
| Input | Curated template/preset; năm/tiêu đề/ngữ cảnh người nhận; owner media, thông điệp, optional personal dates; designated calendar target/reveal configuration. Không input classification labels hoặc meeting/reminder schedule. |
| Output | Saved editable 12-month Project; reviewable preview; independent immutable version và owner-controlled recipient access; genuine AR reveal hoặc same authorized camera-free content. Không hứa print-ready PDF, workshop job hay shipment. |
| Core Value Proposition | Một hành trình từ kỷ niệm cá nhân đến lịch cả năm và trải nghiệm recipient, có kiểm soát quyền riêng tư và historical stability. |
| Differentiation | Memory/gifting workflow và target-linked reveal theo phiên bản; smartphone calendar chủ yếu phục vụ quản lý thời gian. Không tuyên bố mọi smartphone app đều thiếu media/AR. |
| Không giải quyết | Generic image classification, free-form graphic editing, scheduling/reminder platform, AI design generation, real-time collaboration, logistics, real-money processing. |
| Academic boundary | Demo web đủ 12 tháng, ít nhất một genuine prepared target/reveal, safe fallback, sharing/revocation, usability/security. Không hứa print-ready PDF, in ấn hay giao hàng. |
| Future commercial vision | Order/PayPal Sandbox/simulated Fulfillment có thể quay lại P1 theo approval; actual manufacturing/delivery/real payments cần scope mới, không mặc nhiên là P1 đã cam kết. |

Template category GENERAL/BIRTHDAY/ANNIVERSARY/HOLIDAY là taxonomy do Admin quản lý, không phải nhãn dự đoán của classifier. QR/link có thể mở trang recipient hoặc hướng dẫn, nhưng không được thay cho camera target recognition. Có thể dùng mẫu target giấy để kiểm thử, không biến printing thành chức năng phần mềm.

Tầm nhìn sản phẩm dài hạn có thể gồm đặt lịch vật lý, xưởng sản xuất và giao đến người nhận. Trong academic proposal chỉ defer Order/PayPal Sandbox/simulated Fulfillment, không triển khai workshop integration, manufacturing, logistics hay real commerce. Định nghĩa mới mô tả Core use case rõ hơn; chưa được dùng để thay scope đã nộp khi chưa có lecturer/authority approval.

## E. Proposed Core MVP and Deferred Scope

P0 Core: C03–C05/C07–C10, thêm finalization như acceptance mới có traceability; C07 vẫn hỗ trợ nhưng zero events hợp lệ cho từng lịch. Authentication C01, Templates C02, Media C06, phần My Projects của C14, phần Template/security Admin của C15, C23–C26 là P0 supporting. Reclassification supporting không có nghĩa bỏ implementation đã làm.

Đề xuất MOVE_TO_P1: C12/C13; commercial portions C14/C15; I09 Checkout portions, I10, I13; commercial views/retry/reorder I14. I17 giữ P1 nhưng xin **explicit deferral khỏi semester Core gate**, không nói recovery/notifications đã làm. C11/C16/C20/C27–C30 vẫn KEEP_P2 và chưa được admission. C18/C19/C21 và các non-goals vẫn OUT_OF_SCOPE.

[Requirements matrix](REQUIREMENTS_IMPACT.md) giữ nguyên IDs, current behavior và amendment intent. Không xóa commerce BR/INV hoặc tests foundation; tách applicability Core/P1. Không dựng unpaid Order, dummy settlement hoặc giá 0 để làm shortcut Sharing.

**Formal academic reconciliation:** FR-15–FR-18 và FR-23 MOVE_TO_P1; FR-19 tách My Projects/version/share P0 khỏi commercial views P1. FR-06/09/10/11/12/13/20/22/24 cần explicit amendment; những FR khác giữ Core/supporting nghĩa hiện hành. NFR-01–NFR-14 giữ applicable obligations, đặc biệt extend NFR-06/07 sang independent snapshots. UC-06/07/12 P1, UC-05/08/09/10 revised. **Proposed FR-26/UC-13** dành cho independent finalization, không silently đổi FR-16/UC-06. [Exact 51-row crosswalk](ACADEMIC_CROSSWALK.md#2-formal-functional-requirements) có C/BR/INV/API, amendment, acceptance và Ixx/WBS từng dòng.

## F. Architecture/API/DB Impact and Alternatives

[Technical report](TECHNICAL_IMPACT.md) so sánh A/B. **A được ưu tiên**: independent immutable snapshot và share/session tables mới, sử dụng lại transaction, media, jobs, artifacts, security primitives; giữ commerce tables/FKs/migrations. B tái cấu trúc root snapshot/share/session hiện có có thể reuse table nhiều hơn nhưng phải nới non-null Order FKs, migrate historical binding và permission guards của I01.

Tác động A gồm additive DB migration và **contract adaptation required** cho retention/deletion/status restoration. New APIs tách khỏi `/orders`; recipient wire projection có thể giữ shape theo contract dự kiến nhưng chưa có runtime implementation để hứa backward compatibility. Existing I07 write/read DTO và Project lifecycle Working/Archived được giữ. Không thêm trạng thái Project FINALIZED.

## G. Regression Risk và Acceptance Criteria

Điều kiện bắt buộc trước acceptance:

1. Exactly 12 months, atomic snapshot từ saved reviewed revision; 412 khi stale; idempotency replay trả đúng original outcome, không snapshot trộn revision.
2. Một Ready image trong calendar và một genuine prepared target/reveal; image+meaningful message hoặc video/audio+caption/transcript hợp lệ. Zero Special Dates vẫn finalize được; demo cho thấy một date có ý nghĩa.
3. Snapshot pin layout/baseline/months/events/immutable media và artifact; Project/Template/media/AR edits không remap bản đã phát hành. Chuỗi proof phải là **actual finalized calendar image/defined region → prepared source/hash → artifact → version/target/reveal**, rồi real supported-device recognition. Generic spike image hoặc artifact-ready flag không đủ; [AR protocol R2](TECHNICAL_IMPACT.md#9-ar-acceptance-actual-finalized-calendar-image) quy định evidence và fail boundary.
4. Owner grant rõ ràng; recipient anonymous/read-only; đúng version/target/reference; unknown/ambiguous/wrong-owner targets fail closed; không lộ account/contact/order/private unrelated media.
5. Revoke/rotate có hiệu lực trên mọi subsequent GET/HEAD/Range/reveal/fallback; concurrent rotate chỉ còn một generation. Disable chặn ngay; enable không tự hồi sinh revoked grant.
6. Link không tự hết hạn theo baseline, technical lease 24 giờ vẫn expiry; invalid/expired lease không lộ thông tin và link hợp lệ có thể exchange lại. Credential không vào logs/localStorage; no-store/no-referrer; cookie/Origin/CSRF server-authoritative.
7. Media/artifact retention bảo vệ mọi active/historical snapshot qua project edits/archive; thiếu media báo unavailable; artifact unavailable vẫn có authorized fallback nếu reveal còn khả dụng. Không đoán substitute.
8. Camera denied/unsupported/start/stop/leave/retry và actual mobile HTTPS recognition có evidence; independent preparation/device execution theo V01–V12 còn nguyên, đổi Order mapping sang approved snapshot.
9. VI/EN, Light/Dark, keyboard/focus/screen-reader, 320px/200% và reduced motion được kiểm tra trên full Core journey; foundation evidence không thay final hardening.
10. Regression I00–I07 và commerce DB protections tiếp tục pass; bảng legacy không bị ghi giả/đổi semantics. Approval + teammate review + evidence mới cho phép Done.

Rủi ro chính: cleanup bỏ sót new pins, delete draft kéo theo retained artifact, disable→enable khôi phục sai quyền, mixed saved versions, missing physical AR evidence. Các gate này không được hạ để đạt deadline.

## H. Feasibility and Rollback

**Baseline A** phải hoàn thành Order intent/quote/cancel/snapshot, gateway và provider evidence, operational Admin, sharing, AR, commercial account views. **Proposal B** giữ snapshot/sharing/AR nhưng loại bỏ provider/payment/Fulfillment path khỏi mandatory integration chain. [Roadmap proposal](ROADMAP_PROPOSAL.md) chỉ rõ task-level reduction; [implementation plan](IMPLEMENTATION_PLAN.md) ghi phần adaptation phát sinh.

I10 có 7 task và I13 có 6 task được hoãn trọn khỏi Core; I09-P05/P06 và I14-P03/P04 là 4 task commerce rõ ràng nữa. Đây là **17 task khỏi mandatory implementation**, không phải 17 task effort đã tiết kiệm ròng: snapshot/capture/concurrency vẫn còn, task mới về persistence/security cần làm, admin negative acceptance vẫn giữ. Không xóa existing foundation tests hay giảm security coverage để có con số đẹp.

Relative effort: I08 cao; snapshot + boundary adaptations cao; I11 cao; I12 cao/uncertainty rất cao; I14 vừa; I15/I16/I19 vừa–cao; I20 vừa. Với module commerce chưa wired tại HEAD, additive snapshot có khả năng tốn ít hơn commerce integration bị loại; đây là **INFERRED**, chưa có estimates đã review.

**VERIFIED academic plan:** WBS10.1/10.2/11.1/13.1/13.2/14.2 là sáu original commerce packages chuyển khỏi mandatory Core, không cộng lại với “17 Pxx tasks” vì hai grain khác nhau; snapshot capture một phần10.1 vẫn cần new CR child effort. 19.1/19.2 vốn P1, không tính là giảm P0. Timeline week4 từng chứa Preview→Order; week5 Payment→Sharing/Admin; week6 AR→Account/VI-EN/theme→accessibility và P1→freeze. New path bỏ Payment/Admin join nhưng **I08→new snapshot→I11→I12→I15→I16 trước end-week6** vẫn cần completed gates. M3 vẫn bottleneck preparation/sharing/AR; LEAD còn migration/security/review, M4 independent device/manual acceptance. WBS là proposed windows, chưa có dates/hours/capacity/velocity; không được reset week1 hoặc cam kết giữ nguyên7-week plan. Xem [WBS/Timeline assessment](ACADEMIC_CROSSWALK.md#7-timeline-và-week-6-freeze-assessment).

**Trả lời trực tiếp:** Có, MVP mới giảm scope thực chất và có thể bảo toàn các khả năng/kiến trúc I00–I07, nhưng không chứng minh được “zero code impact”. Phải cho phép boundary adaptations có giới hạn và giữ mobile AR gate. Nếu không được phép adaptation tương lai, cần sửa đề xuất trước khi chọn implementation.

Rollback proposal-only: không áp dụng CR thì baseline không đổi. Sau implementation được duyệt: disable entrypoints mới, revoke/suspend new grants trước khi ngừng access; giữ snapshots/pins/DB tables và applied migration history, không drop dữ liệu. Rollback app phải tương thích expanded schema; không quay về cleanup cũ bỏ qua new pins, không tạo paid Order thay thế. Xóa schema chỉ là migration riêng sau authorized retention cleanup.

## I. Decisions Required

| Quyết định thực sự cần authority | Khuyến nghị |
| --- | --- |
| Lecturer/Product Scope owner có chấp nhận bỏ purchase demo khỏi mandatory assessment? | Phê duyệt Core journey mới; C12/C13 và commercial C14/C15 thành P1; sửa G4/F06/F07/SC4/demo cùng lúc. |
| Business/architecture owners chọn snapshot identity và share entitlement nào? | Option A, không paid check cho finalized snapshot; không dùng Order giả; ít nhất một snapshot/version, một current grant cho mỗi snapshot. |
| Có cho phép adaptation tương lai tại I02/I05/I06 trong khi giữ các working contracts khác? | Cho phép patch giới hạn, review riêng. Delete eligibility phải hiểu finalized history, disable/restore phải hiểu new grants, cleanup phải hiểu new pins. |
| Lifecycle/retention của finalized snapshot khi revoke/archive/delete? | Archive-only Project sau finalization, kể cả chưa share; giữ pins đến assessment cleanup, revoke chỉ đổi access; existing grants sống qua archive; first grant cần Working. |
| Task tracking và P1 deferral chính thức? | I09 revision R2 cùng crosswalk bất biến; không reuse Pxx khác nghĩa; approve I17 deferral khỏi I19 Core gate; giữ backlog và owners. |
| Conditional MindAR/timing R1 và supported-device acceptance có được phê duyệt? | Resolve pending review, giữ V01–V12, Lead chốt thiết bị/browser demo dựa trên evidence thật; không tự chọn SDK mới hoặc miễn genuine recognition. |
| Academic amendments và week6 freeze được lecturer/nhóm chấp thuận thế nào? | Chốt exact FR/UC revisions, proposed FR-26/UC-13, source narratives/data/UC changes; revise35-package crosswalk/new child ID và resource estimates. Giữ freeze là target conditional, rebaseline nếu mandatory snapshot/share/device/UX gates không đạt; không dùng week7 để hoàn tất feature mới một cách mặc định. |

Owner/reviewer chịu trách nhiệm ký các quyết định, không cần người dùng xác nhận những thao tác đọc hay file proposal đã được cho phép. Không triển khai trước explicit approval.

## J. Proposal Files và Investigation Validation

R1 đã tạo năm proposal Markdown files. R2 chỉ **revise đúng năm file đó** và thêm `ACADEMIC_CROSSWALK.md` cùng thư mục để giữ formal51-row và WBS35-package/Timeline7-window mapping dễ review. Không sửa academic originals hoặc authority files; source/hash/locators được ghi trong crosswalk.

R1 verification được giữ như provenance: 252 local references và technical matrix coverage30 C/10 F/84 BR/14 INV/7 G/8 SC/26 T, cùng13 section-based quality rows. R2 bổ sung exact academic coverage25 FR/14 NFR/12 UC và source-linked WBS/Timeline; verification cuối kiểm tra toàn bộ revised local links/anchors, table structure, unchanged hashes và diff theo pre-R2 copies vì proposal files chưa tracked. Mermaid dependency được review, chưa render bằng runtime. Chưa có runtime/provider/device test pass mới.

**R2 verification result:** 572 local references/anchors hợp lệ; exact original wording của51 formal rows được đối chiếu với DOCX extraction; đủ35 WBS packages/7 Timeline windows; table columns/fences hợp lệ. Hash của480 tracked files, academic DOCX/XLSX và `lumical.dbml` không đổi; HEAD/index không đổi. Scope diff là5 proposal files revised +1 crosswalk mới, so với copies trước R2; Git tracked diff vẫn rỗng vì proposal directory chưa tracked.

SHA-256 aggregate của path+bytes trên 480 tracked files trước/sau giống nhau: `edeb762386762ec30fdd5993e1202827a1340f6b52a48f34c5671d8405b06dbb`. File untracked có sẵn `lumical.dbml` giữ hash `0aadc1e15a678793b252cc4464cea424de395c75e38509d7b66e5207da76537a`. Branch/HEAD không đổi; Git status chỉ thêm `?? docs/proposals/` bên cạnh `?? lumical.dbml` ban đầu.

Detailed inconsistencies corrected: [R2 findings register](ACADEMIC_CROSSWALK.md#8-reconciliation-findings-và-corrections); lifecycle unresolved/required approval: [Technical decision table](TECHNICAL_IMPACT.md#8-snapshot-sharing-lifecycle-decisions-r2). Các corrections là proposal/documentation, không implementation hoặc scope adoption.

Không chạy application unit/E2E/provider/device suites hoặc migrations trong read-only investigation. Mọi PASS cũ được gắn provenance và không được trình bày như fresh test tại HEAD hiện tại. Không sửa task statuses, WBS, CI, approved authorities, application code, Prisma schema hay migration history; không commit/push.

**RECOMMEND REVISING PROPOSAL** — giữ hướng giảm commerce, bổ sung approval rõ cho snapshot contract, lifecycle và các boundary adaptations tối thiểu trước khi thực hiện.
