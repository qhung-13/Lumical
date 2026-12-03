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

1. **Subject là Version (I09-R2).** Grant độc lập phục vụ trực tiếp
   `ShareableCalendarVersion` — không gắn Order, payment hay checkout.
   Sharing kiểu cũ gắn Order (Commerce) đi đường riêng, không mô tả ở đây.
2. **Finalization không tạo grant.** Capture chỉ ghi graph Version (root,
   12 Month snapshot, media reference pin, AR snapshot, intent). `RecipientShare`
   và `RecipientAccessSession` không nhận row nào từ surface S04.
3. **Version read không mang grant state.** `VersionReceipt`/`VersionDetail`
   không chứa shareId, generation, credential, lease hoặc bất kỳ Commerce
   field nào — bất kể caller là owner hay (sau này) recipient.
4. **Recipient scope là authorization path riêng.** Route S04 chỉ giải quyết
   owner cookie session; cấp phát quyền đọc cho recipient dùng
   `GrantRestorationPort` + session/lease của I11, không phải mở rộng route
   owner bằng header nào.
5. **Không resurrect revoked token.** Rotation/restoration luôn tăng
   generation; secret của generation cũ không bao giờ được cấp lại ("revoked
   grants stay revoked" — bất biến đã được I02 test).
6. **Không lộ bí mật.** Tại biên giới này chỉ tồn tại giá trị one-way mờ:
   raw secret và cả credential digest đều không xuất hiện trong record của
   port hay DTO của S04 (DG-04 Option A: digest-only storage).

Chính sách **còn treo** (không chốt ở đây, do I11/I02 quyết định dưới
DG-04): lease TTL, precondition chính xác của rotate/revoke, credential-
generation policy, và eligibility của restore có audit.

## 3. Test design cho I11 (chưa viết — I11 sở hữu)

Design dưới đây là đề xuất để I11 nhận; CR-S04 không viết test cho endpoint
không tồn tại và không claim evidence chưa chạy.

### T-S04-01 — Capture không tạo grant (đã chạy trong CR-S04)

`backend/scripts/test-finalization-reads.mjs` — helper
`assertNoSharingState` kiểm cả ba bảng `recipient_shares`,
`recipient_access_sessions`, `orders` bằng 0 tại **ba mốc**:

- Sau POST `/finalizations` 201 (initial capture) → cả ba = 0.
- Sau authorized replay cùng `Idempotency-Key` → cả ba = 0.
- Sau capture bằng key mới (2 Version) → cả ba = 0.

Kèm theo (cũng đã chạy): digest của pin đã lưu trong
`shareable_media_references.content_hash` phải bằng SHA-256 của bytes thật
trả về; mỗi binding stream đúng bytes riêng của nó (full, prefix, suffix,
reveal khác ảnh hiển thị) — fixture phân biệt theo asset ID, không dùng chung
một blob.

### T-I11-G1 — First grant trên Version subject (I11-P01)

- Scope là `versionId` (không Order); source Version không đủ điều kiện →
  `NOT_FOUND`/`CONFLICT` tùy trường hợp, không có row mới, không đổi trạng
  thái Project. **Điều kiện "đủ điều kiện" (eligibility) là quyết định của
  I11/I02 dưới DG-04** — port không tự chốt.
- Hợp lệ → generation 1, đúng một grant row; capture transaction của S04
  không chạy đồng thời với grant (không cùng transaction).

### T-I11-G2 — Rotation atomicity (I11-P01)

- Hai concurrent rotate với cùng `expectedGeneration`: đúng một
  `GRANTED`, bên kia `CONFLICT`.
- Secret cũ ngưng verify ngay khi rotate commit; request bằng secret cũ bị
  deny dứt khoát, không trả 206/200 nửa vời.

### T-I11-G3 — Revocation là terminal (I11-P01)

- Revoke → mọi request sau đó bằng credential cũ bị deny, kể cả đã download
  trước đó (pixels đã về tay không thu hồi được, nhưng quyền sau bị chặn).
- `restore` sau revoke/suspend phải ra generation mới (`generation + 1`);
  thử restore với `expectedGeneration` của generation đã revoke → `CONFLICT`/
  `REVOCATION_IS_TERMINAL`, không bao giờ bật lại credential cũ.
- Replay thao tác grant đã thành công (idempotency key cũ) → kết quả y như cũ,
  không tạo generation thêm.

### T-I11-S1 — Secret exchange/lease (I11-P02)

- **Digest-only, không raw secret** (DG-04 Option A): response không bao giờ
  chứa raw secret hay credential digest.
- Phần TTL của lease, hành vi replay khi secret không giao lại được, và
  preconditions rotate/revoke **còn treo ở DG-04** — I11/I02 chốt rồi mới
  viết test tương ứng; tài liệu này không tự ước lượng giá trị.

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
