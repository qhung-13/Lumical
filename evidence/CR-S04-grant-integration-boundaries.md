# CR-S04 — Ranh giới tích hợp Grant (I11) · Test design

> **Task:** CR-S04 (Owner version read, list and retained-content APIs) — Phase 5.
> **Owner:** MEMBER_4 · **Reviewer:** LEAD · **Date:** 2026-12-02.
> **Trạng thái:** design cho I11 (recipient sharing) — chưa implement, chưa test.
> Tài liệu cá nhân trong `evidence/`; `planning/` và `docs/` không bị sửa.

## 1. Mục đích

CR-S04 mở surface owner-scoped để đọc Version đã capture (POST finalizations,
GET list/detail, GET/HEAD byte stream). I11 sẽ thêm grant cho recipient. Tài
liệu này ghi lại ranh giới giữa hai workstream và test design cho phần tích
hợp, để I11 không phải đoán ngược lại code của S04.

Port typed duy nhất được CR-S04 thêm:
`backend/src/modules/calendar-projects/application/grant-restoration.ts`
— **interface-only**: không impl, không Nest provider, không migration, không
route. I11 implement; S04 chỉ compile-check contract.

## 2. Ranh giới bất biến (S04 ↔ I11)

1. **Finalization không tạo grant.** Capture chỉ ghi graph Version (root,
   12 Month snapshot, media reference pin, AR snapshot, intent). `RecipientShare`
   và `RecipientAccessSession` không nhận row nào từ surface S04.
2. **Version read không mang grant state.** `VersionReceipt`/`VersionDetail`
   không chứa shareId, generation, credentialDigest, lease, order hoặc bất kỳ
   Commerce field nào — bất kể caller là owner hay (sau này) recipient.
3. **Recipient scope là authorization path riêng.** Route S04 chỉ giải quyết
   owner cookie session; cấp phát quyền đọc cho recipient dùng
   `GrantRestorationPort` + session/lease của I11, không phải mở rộng route
   owner bằng header nào.
4. **Không resurrect revoked token.** Rotation/restoration luôn tăng
   generation; secret của generation cũ không bao giờ được cấp lại. Replay
   secret hết hạn trả metadata `SECRET_EXPIRED`, không âm thầm rotate.
5. **Không lộ bí mật.** Digest chỉ là giá trị one-way đã keyed; raw secret,
   provider URL, storage binding không đi qua port này hay qua DTO nào của S04.

## 3. Test design cho I11 (chưa viết — I11 sở hữu)

Design dưới đây là đề xuất để I11 nhận; CR-S04 không viết test cho endpoint
không tồn tại và không claim evidence chưa chạy.

### T-S04-01 — Capture không tạo grant (đã chạy trong CR-S04)

`backend/scripts/test-finalization-reads.mjs`:

- Sau POST `/finalizations` 201: `SELECT count(*) FROM lumical.recipient_shares`
  và `recipient_access_sessions` phải là 0; `orders` cũng 0.
- Replay cùng `Idempotency-Key`: vẫn 0 — replay không tạo thêm bất kỳ state
  chia sẻ nào.
- Danh sách Version/detail trả về không có key nào khớp
  `/share|generation|credential|lease|order/i` trong JSON body.

### T-I11-G1 — First grant eligibility (I11-P01)

- Đơn chưa thanh toán / Project nguồn ARCHIVED lần đầu → `NOT_ELIGIBLE`,
  không có row mới, không đổi trạng thái Project.
- Hợp lệ → generation 1, đúng một `RecipientShare`; capture transaction của
  S04 không chạy đồng thời với grant (không cùng transaction).

### T-I11-G2 — Rotation atomicity (I11-P01)

- Hai concurrent rotate với cùng `expectedGeneration`: đúng một
  `GRANTED`, bên kia `CONFLICT`.
- Secret cũ ngưng verify ngay khi rotate commit; request bằng secret cũ trả
  401/403 tương ứng của I11, không trả 206/200 nửa vời.

### T-I11-G3 — Revocation là terminal (I11-P01)

- Revoke → mọi request sau đó bằng credential cũ bị deny, kể cả đã download
  trước đó (pixels đã về tay không thu hồi được, nhưng quyền sau bị chặn).
- `restore` sau revoke phải ra generation mới (`generation + 1`); thử restore
  với `expectedGeneration` của generation đã revoke → `CONFLICT`/
  `REVOCATION_IS_TERMINAL`, không bao giờ bật lại credential cũ.
- Replay thao tác grant đã thành công (idempotency key cũ) → kết quả y như cũ,
  không tạo generation thêm.

### T-I11-S1 — Secret exchange/lease (I11-P02)

- Secret hết hạn → metadata `SECRET_EXPIRED`, không rotate im lặng.
- Lease có csrfDigest/leaseDigest one-way; không có raw secret trong response.

### T-I11-R1 — Version delivery theo grant (I11-P03)

- Recipient đọc retained Version bằng grant scope, KHÔNG qua owner cookie:
  sai versionId/không thuộc share → 404 safe (cùng shape), không leak owner
  scope.
- Byte stream theo grant vẫn giữ: `private, no-store`, nosniff, Range
  200/206/416 như owner path — nhưng qua port grant, không qua route owner.

## 4. Cổng kích hoạt (activation blockers, ghi nhận không tự xử lý)

| Blocker | Ảnh hưởng |
|---|---|
| Cloudinary immutable generation chưa chứng minh (BLOCKER của CR-S02) | POST `/finalizations` production bị fail-closed 503 `PROVIDER_UNAVAILABLE` bởi `GatedRetainedMediaStage`; mọi test dùng synthetic stage. Kích hoạt thật chờ LEAD/I06. |
| DG-03/DG-05 còn mở | Nội dung không truy cập được → fail-closed 404/409/503; không fallback bytes. |
| S02/S03 IN_REVIEW chưa có acceptance độc lập tên | S04 dựa trên contract đã merge; không tự nhận acceptance thay. |
| I11 chưa implement | Port interface-only; không route, không migration, không claim test nào ở mục 3 đã chạy. |

## 5. Không thuộc CR-S04

Không Order/Payment/checkout · không tự tạo Grant · không Project FINALIZED
status · không sửa `planning/` · không viết lại test đã xanh · không viết test
cho endpoint chưa tồn tại.
