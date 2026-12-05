# Requirements traceability R2

Source: latest supplied SRS tables 3/4/6, SAD §9 tables 19/20 và Database §§3.5/5; [source manifest](REPLANNING_I08_I20.md#a-current-planning-state). Exactly **26 FR + 14 NFR + 13 UC = 53 IDs**; giữ mọi ID, không merge/rename FR-15/16 thành Finalization. Các links dưới là planning/evidence targets, chưa implementation acceptance. Academic DOCX không sửa.

## Functional Requirements

| ID | Exact SRS title | Priority | Ixx / task coverage | Observable planned proof |
| --- | --- | --- | --- | --- |
| FR-01 | Đăng ký tài khoản | P0 | I02 | Normalized unique email/password/role injection/hash. |
| FR-02 | Đăng nhập | P0 | I02 | Valid/invalid/disabled/rate-limited login; durable session. |
| FR-03 | Đăng xuất | P0 | I02 | Old cookie rejected after logout. |
| FR-04 | Xem mẫu lịch | P0 | I04 | Active published catalog; inactive create denied. |
| FR-05 | Tạo bộ lịch | P0 | I05 | Atomic create/baseline/owner/title/year. |
| FR-06 | Quản lý bộ lịch | P0 | I05; CR-S02; I14-P02 | Archive/restore/delete vs retained versions; no history loss. |
| FR-07 | Cấu trúc 12 tháng | P0 | I05; I07; CR-S02 | Exact Month 1–12 count/unique/range/rollback. |
| FR-08 | Cá nhân hóa tháng | P0 | I07; I08; CR-S02 | 0–4 Ready images, reuse/empty Month/caption limits. |
| FR-09 | Ngày và sự kiện cá nhân | P0 | I07; I08; CR-S02 | Gregorian/leap date, zero/multiple dates same day. |
| FR-10 | Quản lý tệp cá nhân | P0 | I06; CR-S02/06; I11-P03 | Trusted type/bytes/duration, private GET/HEAD/Range, pin-vs-cleanup. |
| FR-11 | Xem trước lịch | P0 | I08-P01/03/05/06 | Incomplete/year/month/list preview; independent readiness/current revision. |
| FR-12 | Thiết lập nội dung AR | P0 | I07; I08-P02/04/06; CR-S02; I12 | Actual rendered region/source hash→artifact; stale source denied. |
| FR-13 | Trải nghiệm AR của người nhận | P0 | I12-P01–P06 | Real supported-device scan; wrong/unknown/ambiguous version denied. |
| FR-14 | Xem không dùng camera | P0 | I11-P05; I12-P04 | Same pinned content on denied/unsupported/unavailable/revoked access. |
| FR-15 | Đặt đơn thử nghiệm (P1) | P1 | I09-P01/03/05 | Exact USD/quantity/contact and same checkout intent. |
| FR-16 | Bản chụp nội dung đơn (P1) | P1 | I09-P02/04/06/07 | Atomic immutable Order/history and unpaid cancellation. |
| FR-17 | Thanh toán Sandbox (P1) | P1 | I10-P01/04/05 | Sandbox pending/fail/cancel/retry/uncertainty. |
| FR-18 | Xác minh thanh toán (P1) | P1 | I10-P02/03/06/07 | Backend bound evidence/unique settlement/webhook/crash. |
| FR-19 | Xem tài khoản cá nhân | P0 + commercial history P1 | I14-P01/02/05; I14-R2-P01; CR-S04; P1 I14-P03/04 | Own Project/version/grant, latest draft separate; commercial history P1. |
| FR-20 | Chia sẻ có kiểm soát | P0 | I11-P01–P06; I14-R2-P01 | No-payment grant, generation/rotation/revoke/lease and minimal projection. |
| FR-21 | Quản trị mẫu lịch | P0 | I04 Admin retained; I15-P04; I16-P04; I19-P05 | Admin revision publication/immutability/availability/audit, no private draft browsing. |
| FR-22 | Quản trị trạng thái tài khoản | P0 | I02 retained; CR-S04; I11-P01/06; I19-P02/05 | Disable sessions/new version grants; audited eligible restoration never resurrect revoked token. |
| FR-23 | Quản trị đơn và xử lý demo (P1) | P1 | I13-P01–P06 | Purpose/audit inspection; verified-paid/current-state transitions. |
| FR-24 | Ngôn ngữ | P0 | I15-P01–P05 | VI/EN all Core states; no UGC/date/access mutation. |
| FR-25 | Giao diện sáng và tối | P0 | I15; I16 | Light/Dark preferences/contrast/focus/paper preview exception. |
| FR-26 | Chốt phiên bản lịch | P0 | CR-S01–CR-S06; I08-P05; I14-R2-P01 | Atomic capture/current reviewed source/12 children/pins/replay/V1-V2/no Order or automatic share. |

## Nonfunctional Requirements

All 14 NFR apply to Core where relevant; only Payment/Fulfillment/reset-specific portions follow P1. Không defer privacy, current authorization, integrity, accessibility hoặc migrations.

| ID | Exact SRS group | Task coverage | Planned verification / applicability |
| --- | --- | --- | --- |
| NFR-01 | Bảo mật | I02; I11; I19-P02 | Adaptive hash + no secrets/private payload logs/DTO. |
| NFR-02 | Bảo mật | I02; I11-P02; I19-P02 | Expiry/logout/disable/separate cookies/no localStorage; reset portion P1 I17. |
| NFR-03 | Phân quyền | CR-S01/04; I11; I19-P02 | Per-object active principal/Origin/CSRF/server authority negatives. |
| NFR-04 | Riêng tư | I06; I11-P03/05/06; I12-P06 | Private no-store SSR/API/GET/HEAD/Range, anonymous denial, next-read revoke. |
| NFR-05 | Riêng tư | I11-P03; I19-P05 | Two-owner minimal projection; Admin draft denial P0, purpose-bound Order inspection P1. |
| NFR-06 | Tin cậy | CR-S02/03/06; I11-P01/06; I19-P02 | Real DB atomicity/barriers/replay/stale; Commerce transactions P1. |
| NFR-07 | Toàn vẹn dữ liệu | CR-S02/06; I12-P06 | Immutable V1/V2/media/source/artifact pins; exact cents Commerce P1. |
| NFR-08 | Dễ sử dụng | I08-P03/05; CR-S05; I14; I19-P03 | Persistent saved/finalized result, draft/error/retry states. |
| NFR-09 | Khả năng tiếp cận | I16; I12-P04/05 | WCAG baseline keyboard/focus/alt/reduced motion; axe plus manual, not certification. |
| NFR-10 | Đáp ứng màn hình | I16-P01–P05 | 320px reflow + actual toolbar 200%, no hidden Save/Exit; Commerce Pay action P1. |
| NFR-11 | Ngôn ngữ | I15-P01/02/03/05 | Vietnamese glyphs/long labels; language leaves dates/access/UGC unchanged. |
| NFR-12 | Sáng và tối | I15; I16 | Rendered normal 4.5:1, qualifying large/non-text 3:1; both themes/focus. |
| NFR-13 | Bảo trì | CR-S01/04; I19-P01/06; I20-P01 | Typed HTTP/OpenAPI/runtime DTO, no frontend DB/business backend. |
| NFR-14 | Cơ sở dữ liệu | CR-S02/06; I19-P06 | Reviewed additive migrations blank+upgrade, applied files unchanged/runtime roles. |

## Use Cases

| ID | Exact SRS title | Priority | Coverage | Acceptance target |
| --- | --- | --- | --- | --- |
| UC-01 | Duyệt mẫu lịch | P0 | I04 | Browse active/published Template. |
| UC-02 | Đăng ký/đăng nhập | P0 | I02 | Register/login with active principal. |
| UC-03 | Tạo bộ lịch | P0 | I05 | Private twelve-month Project/baseline. |
| UC-04 | Cá nhân hóa lịch | P0 | I07 | Images/message/optional events/AR config. |
| UC-05 | Xem trước lịch | P0 | I08 | Saved Preview/readiness/current revision. |
| UC-06 | Đặt đơn (P1) | P1 | I09 Commerce | Fixed Order/checkout intent. |
| UC-07 | Thanh toán Sandbox (P1) | P1 | I10 | Verified Sandbox or honest retry/pending. |
| UC-08 | Quản lý tài khoản | P0; commercial history P1 | I14 + I14-R2-P01 | My Projects/Versions/Grants. |
| UC-09 | Chia sẻ lịch | P0 | I11 | Explicit version grant/revoke/rotate. |
| UC-10 | Xem trải nghiệm AR | P0 | I12 + I11 fallback | Genuine authorized recognition/equivalent fallback. |
| UC-11 | Quản trị mẫu lịch | P0 | I04; I19-P05 | Audited Template administration. |
| UC-12 | Quản trị đơn/xử lý (P1) | P1 | I13 | Purpose-bound Order and paid demo transition. |
| UC-13 | Chốt phiên bản lịch | P0 | CR-S01–CR-S06 | Independent immutable Finalization, Snapshot Ready before I11. |

## R04 business invariants remain traceable

Không sửa/renumber old INV IDs. Core variants dưới đây extend applicability, không rewrite original Commerce truth hoặc claim technical authority amendment đã approved. SAD §9.3 còn vài câu “ordered version/Order” trong legacy INV table dù main text đã independent version; ưu tiên explicit latest FR-20/26 và record reconciliation, không sửa DOCX.

| Existing INV | Current applicability | Planned proof |
| --- | --- | --- |
| INV-01 | P0 unchanged one non-transferable Owner | I02/I05 authorization + CR-S02 scoped references |
| INV-02 | P0 exact 12 Months, thêm finalized children | CR-S02/06; I19-P01/03 |
| INV-03 | P0 no cross-owner edits/reads | CR-S04; I11-P03/06; I19-P02 |
| INV-04 | P0 recipient projection chuyển subject sang Finalized Version; original Order variant P1 | I11-P03/06 runtime DTO forbidden keys |
| INV-05 | P0 immutable content/media/AR version variant; Order price/contact variant P1 | CR-S06 + I12-P06 + I19-P02/04 |
| INV-06 | Payment completion P1, giữ existing persistence regression | I10-P02/06/07 |
| INV-07 | Commerce honesty P1; Core no printing/shipping claims cũng giữ | I20-P04; future I13/I10 |
| INV-08 | P0 authorized target/version privacy | I12-P02/05/06 |
| INV-09 | Admin Fulfillment paid gate P1; Admin draft denial P0 | I13-P01/06; I19-P05 |
| INV-10 | Payment duplicate outcome P1 | I10-P02/03/06 |
| INV-11 | P0 inactive Template/create vs captured baseline | I04/I05 retained + CR-S06 |
| INV-12 | P0 one current grant per Finalized Version; original Order grant P1 | I11-P01/06 |
| INV-13 | Unique Order settlement P1 | I10-P02/06/07 |
| INV-14 | Ordered Project protection P1 retained; Core retained version/media deletion adaptation P0 | CR-S02/06; I14-P02; I19-P02 |

## R04 T01–T26 scenario applicability

| Existing test ID | Current treatment / planned task |
| --- | --- |
| T01 | KEEP P0 owner isolation I19-P02/03 |
| T02 | KEEP P0 inactive Template creation I04/I05 regression |
| T03 | KEEP captured baseline, ADD Core snapshot variant CR-S06 |
| T04 | KEEP/EXTEND atomic exact 12 capture CR-S02/06 |
| T05 | ADD Core immutable version/media/source/AR variant CR-S06/I12-P06; Order price variant P1 |
| T06 | Checkout intent original P1 I09-P03/07; new Finalization retry tests CR-S03/06 keep separate identity |
| T07 | Exact USD/quantity original P1 I09-P01/05 |
| T08 | Payment retry P1 I10-P05/06/07 |
| T09 | Frontend cannot mark paid P1 I10-P02/06; preserve no manual bypass in Core |
| T10 | Provider-bound evidence P1 I10-P02/07 |
| T11 | Completion/crash/dedup P1 I10-P03/06 |
| T12 | Unique settlement/uncertain attempt P1 I10-P02/06 |
| T13 | Fulfillment transitions P1 I13-P01/06 |
| T14 | KEEP P0 recipient privacy, new version subject I11-P03/06 |
| T15 | KEEP P0 revoke/rotate/disable/lease, new grants I11-P01/02/06 |
| T16 | MODIFY Core finalized target/version mapping I08/I12; original ordered variant P1 |
| T17 | KEEP P0 camera fallback I11-P05/I12-P04/05 |
| T18 | KEEP P0 Admin draft denied I19-P05; Order inspection purpose/audit P1 I13 |
| T19 | ADD zero-date Core Finalization CR-S06/I19-P03; Order variant P1, date capability/demo P0 |
| T20 | KEEP P0 image+message genuine reveal, no every-type requirement I08/I12 |
| T21 | KEEP P0 VI/EN/themes/focus/320px/200%/motion I15/I16 |
| T22 | KEEP P0 logout/disable/Origin/CSRF/cache; reset extension P1 I17 |
| T23 | KEEP P0 trusted Media finalize/ownership/duplicates I06 regression |
| T24 | ADD retained Core version/delete/media variant CR-S02/06; Order protection retained |
| T25 | Commerce sandbox/simulation wording P1; Core honest physical/media/device claims I20-P04 |
| T26 | EXTEND cleanup to new version/media/source/artifact pins CR-S02/06, recheck before purge |

All source-code/schema/migration/test files remain unchanged in this planning task. Requirements map tên tasks, không nói tests đã run hoặc pass.
