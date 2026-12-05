# I08-P06 — V10 automated rerun log (2026-12-05)

> **Bản chất — đọc trước khi dùng:** đây là *automanned rerun* do một session tự động
> chạy trong Linux fresh checkout, **không phải** independent human execution. Theo đúng
> [`I08-P06-V10-reproduction-record.md`](I08-P06-V10-reproduction-record.md): "procedure
> text, this template or an automated rerun of the harness **is not** independent human
> execution and must not be recorded as such." File này chỉ sản xuất **đầu vào**
> (logs + bảng MATCH/DIFFER) để reviewer có tên tự quan sát rồi ký record V10.
> **Record V10 vẫn `Pending` — không dòng nào trong đó được điền từ file này.**
>
> Ngày chạy: 2026-12-05 (UTC+7) · Người chạy: automated session, hỗ trợ bởi MEMBER_4 ·
> Quyết định phạm vi: chốt với chromium+firefox, WebKit ghi deviation (bạn duyệt 2026-12-05).

## 1. Revision & môi trường

| Field | Lần chạy này (rerun) | Candidate run (2026-11-30) | Ghi chú |
| --- | --- | --- | --- |
| Commit | `72739f825caf73f46f11230e1d29c1ac41aa75a0` (merge PR #71, detached HEAD, tree **sạch 0 file**) | `336c2f829ad413413514766540987e33d0e3682a` + working tree **modified** | Deviation D1: candidate run gốc chạy trên tree bẩn; rerun này chạy trên merge-state sạch của chính PR đó |
| Checkout | fresh `git clone https://github.com/qhung-13/Lumical.git` → `/tmp/opencode/i08-v10` | — | không reuse working copy cũ |
| Node | v24.21.0 | v24.21.0 | **MATCH** |
| pnpm | 11.22.0 | 11.22.0 | **MATCH** |
| PostgreSQL | `postgres:17.11-bookworm`, disposable container, tự xoá sau run | cùng image | **MATCH** |
| Docker | 29.1.3 (Ubuntu) | 29.6.1 (Windows) | khác phiên bản — không ảnh hưởng kết quả |
| Platform | linux/x64 | win32/x64 | khác OS — đây chính là ý nghĩa của independent reproduction |
| Playwright | 1.64.1 · chromium 156.0.8078.4 · firefox 157.0 · webkit-2370 | phiên bản pin cùng lockfile | — |

## 2. Gates đã chạy (tất cả PASS, 2026-12-05)

| # | Lệnh | Kết quả |
| --- | --- | --- |
| 1 | `pnpm install --frozen-lockfile --ignore-scripts` | PASS (38.9s, lockfile nguyên vẹn, 1066 gói) |
| 2 | `pnpm --dir frontend exec playwright install chromium firefox webkit` | PASS — binaries có sẵn trong cache; host validation cảnh báo thiếu deps WebKit (xem Deviation D3) |
| 3 | `pnpm --dir backend typecheck` | PASS |
| 4 | `pnpm --dir backend lint` | PASS |
| 5 | `pnpm --dir backend test` | PASS — **34 suites / 504 tests** |
| 6 | `pnpm --dir backend run test:readiness-acceptance --json` | **PASS 8/8** — run JSON sao lưu kèm file này |
| 7 | `pnpm --dir frontend typecheck` | PASS |
| 8 | `pnpm --dir frontend lint` | PASS |
| 9 | `pnpm --dir frontend test` | PASS — **30 files / 374 tests** |
| 10 | `pnpm --dir frontend build` | PASS (Next.js production build) |
| 11 | `pnpm --dir frontend exec playwright test e2e/project-preview.spec.ts e2e/ar-authoring.spec.ts e2e/ar-scanner.spec.ts e2e/foundation.spec.ts --project=chromium --project=firefox` | **PASS — 62/62** (31 chromium + 31 firefox, 54.1s, 0 failed) |
| 12 | … cùng lệnh với `--project=webkit` | **KHÔNG CHẠY** — xem Deviation D3 |

Tất cả lệnh trên chạy đúng thứ tự quy trình V10 trong
[`I08-completion-verification.md`](I08-completion-verification.md), loại bước
`--project=webkit` theo quyết định phạm vi ở đầu file.

## 3. So sánh preparation digests với candidate run record

Đích so sánh: `evidence/I08-completion-run-2026-11-30.json` (record mà
`I08-completion-verification.md` chỉ định).

| Trường | Rerun (2026-12-05) | Candidate (2026-11-30) | Kết luận |
| --- | --- | --- | --- |
| sourceDigest | `7e48cd1fc984d7065470c2fb459668e134d51fce11e8e919034c0ff5bae258ea` | `7e48cd1f…258ea` (cùng giá trị) | **MATCH** |
| pixelDigest | `6d8c404eca44c8bab02828fa6afb3bf0b6bc771bb9e983d0f317fe6945450a0d` | `6d8c404e…50a0d` (cùng giá trị) | **MATCH** |
| artifactDigest | `1ad23002a8899e969ecd4cca4432e3d1772f30d1096fe688806ab2cfc60c3184` | `1ad23002…3184` (cùng giá trị) | **MATCH** — artifact byte-identical |
| artifactBytes | 709801 | 709801 | **MATCH** |
| layout / transform | `PHOTO_FOCUS` / `primary-month-slot/auto-orient/center-cover-1024/white-srgb/v2` | cùng giá trị | **MATCH** |
| region | 1024 × 512 | 1024 × 512 | **MATCH** |
| targetId | `994d80df-f7dd-4742-8b5f-2bfa503b4786` | `621678f8-c2a4-4810-9791-c9b72bcb01b8` | DIFFER — **expected**: UUID sinh mới mỗi run trên disposable DB, không phải giá trị nội dung |

**Đối chiếu phụ với baseline cũ `I08-P06-acceptance-run.json`** (record đợt P06, trước
hardening): sourceDigest MATCH; pixelDigest/artifactDigest/artifactBytes DIFFER
(`752457` bytes, chưa có layout/transform/region). **Giải thích:** transform `v2` được
giới thiệu bởi chính commit hardening `979328b` ("verify Owner AR mapping against the
visible saved target", PR #71) — record P06 cũ là baseline trước v2. Đây là chênh lệch
**đúng kỳ vọng giữa hai baseline**, không phải reproduction failure; đích so sánh
bắt buộc theo completion-verification là record 11/30 (MATCH toàn bộ, §3 trên).

## 4. So sánh case details — 8/8 PASS hai bên, diff từng byte

Diff sâu toàn bộ `detail` của cả 8 case, loại trừ field volatile
(targetId/UUID, ms, commit, branch, platform):

**ALL CASE DETAILS MATCH — 8/8.**

Các observation bắt buộc theo [`I08-P06-V10-reproduction-record.md`](I08-P06-V10-reproduction-record.md):

| # | Observation (record V10) | Bằng chứng rerun | Kết luận |
| --- | --- | --- | --- |
| 1 | Fresh setup: permanent Project, owned image, saved AR config, một AR_PREPARE intent | P06-01: real MindARTargetCompiler / worker_threads / tfjs 4.22.0, fetchCalls=1, revision-pinned READY artifact (sourceRevision 3), artifact 709801 bytes | **MATCH** |
| 2 | Preparation + source binding: so digest với evidence | P06-01 digests = candidate (§3) | **MATCH** |
| 3 | Owner reveal + camera-free fallback cùng nội dung; target download = artifact đã compile | P06-02: `readableTextEqual=true`, `fallbackBytesEqual=true`, `targetBytesEqual=true`, revealDigest `0fb2b98d9b8d85f10fc0350431a1a8c0adce6d16b25a0bd844d16fb64b171924` | **MATCH** |
| 4 | Negatives: foreign/unknown 401/404, stale 412, unready không serve target, late compile CANCELLED/AR_SOURCE_STALE | P06-03: anonymous=401, foreignOwner=404, unknownProject=404, unknownTarget=404, staleRevision=412, unreadyStates=`[PREPARING, UNAVAILABLE]`, corruptReferenceRejected=`23514`, unverifiedProvenance=`fail-closed` · P06-05: condition=`CANCELLED`, safe_error_code=`AR_SOURCE_STALE`, attempts=1, artifacts=0, currentRevision=4, publicArReady=false | **MATCH** |
| 5 | Readiness truth: arReady false→true sau confirmation, orderReady giữ false, revision không đổi | P06-04: `emptyMonths=12`, `specialDates=0`, `previewReady=true` cả hai bên; beforeConfirmation `{arReady:false, finalizationContentReady:false, orderReady:false, issues.ar:[AR_OWNER_CONFIRMATION_REQUIRED], order:[AR_REQUIREMENTS_INCOMPLETE, PROJECT_REVIEW_REQUIRED]}` → afterConfirmation `{arReady:true, finalizationContentReady:true, orderReady:false, issues.ar:[], order:[PROJECT_REVIEW_REQUIRED]}`; `genuinePreparation=VERIFIED`; `concurrentConfirmationIdempotent=true` | **MATCH** |

Kèm (khớp cả hai bên): P06-06 `priorReferenceUnchanged=true`,
`priorBytesUnchanged=true`, `priorTargetStillServed=false`, `revealRevocationDenied=true`,
artifacts=2 · P06-07 `pendingCancelled=true`, `leasedCancelled=true`,
`exhaustedAttempts=3`, `recoveredRevision=6`, `saveDeleteRaceFenced=true`,
collageRegion 1024 × 1024 · V12 licenses (mind-ar 1.2.5 MIT, tfjs 4.22.0 Apache-2.0,
sharp 0.35.5 Apache-2.0), `scannerRuntimeCopiesLicenseAndNotice=true`,
`paidArSdkOrService=none`.

Khối `gates` và `blockers` trong run JSON của hai bên **giống hệt nhau**
(V08 PARTIAL, V12 PASS, V10/T16-T17 NOT EXECUTED; cùng 3 blockers).

Run JSON đầy đủ: [`I08-P06-V10-rerun-2026-12-05.json`](I08-P06-V10-rerun-2026-12-05.json).

## 5. Deviations đã ghi nhận

1. **D1 — Candidate run gốc chạy trên working tree modified** (`workingTreeModified: true`,
   commit `336c2f8`). Rerun này chạy trên tree sạch tại merge-state `72739f8` của chính
   PR #71. Mọi digest nội dung khớp hoàn toàn nên chênh lệch không ảnh hưởng kết luận.
2. **D2 — Khác OS/toolchain phụ:** linux/x64 thay vì win32/x64; Docker 29.1.3 thay vì
   29.6.1. Cùng Node v24.21.0, pnpm 11.22.0, PostgreSQL image.
3. **D3 — WebKit KHÔNG chạy được trên máy này:** Ubuntu 26.04 thiếu host deps
   (`libflite1`, `libavif16`, `libmanette-0.2-0`, `gstreamer1.0-libav`,
   `libbacktrace.so.0`); `sudo playwright install-deps` không thực hiện được trong
   phiên này. Chromium 156 và Firefox 157 khởi động OK và đã chạy đủ 4 spec (62/62).
   **Hệ quả:** e2e V10 lần này phủ 2/3 browser thay vì 3 như quy trình — reviewer tự
   quyết định có chấp nhận hay yêu cầu chạy lại đủ 3 browser sau khi cài deps.
4. **D4 — Chưa chạy và không thuộc phần tự động:** T16/T17 (thiết bị vật lý), V08
   (side-by-side crop do reviewer), V12 phần distributed-notice khi phân phối thật.

## 6. Kết luận

**MATCH** trên toàn bộ nội dung có thể tự động so sánh so với candidate run record
11/30: 8/8 cases, mọi digest (source/pixel/artifact byte-identical), mọi observation
readiness/negatives/reveal; toàn bộ gates typecheck/lint/unit/build PASS;
e2e chromium+firefox 62/62 PASS.

Phần tự động của V10 **đủ điều kiện để reviewer có tên ký** — nhưng record V10 vẫn ở
trạng thái **Pending** cho đến khi reviewer độc lập (không phải MEMBER_3 — implementer
của preparation path; P06 coordinator MEMBER_4 hoặc LEAD đủ điều kiện) tự quan sát và
ký từng dòng. Không có dòng `_pending_` nào trong record V10 được điền từ file này.

## 7. Re-verification sau khi `dev` tiến thêm (2026-12-05, `9a84e91`)

Sau khi #77 (owner version reads) và #78 (finalization confirmation) merge vào `dev`,
harness được chạy lại trên đúng `dev` head `9a84e91` để loại trừ regression:

```
$ pnpm install --frozen-lockfile --ignore-scripts   # PASS, 1066 packages, 2.8 s
$ pnpm --dir backend run test:readiness-acceptance
PASS P06-01 (6714 ms) … PASS P06-07 (10889 ms) … PASS V12 (29 ms)
RESULT: 8/8 proof cases passed. V08 PARTIAL, V12 automated checks PASS,
        V10/T16-T17 NOT EXECUTED. I08-P06 remains BLOCKED for acceptance.
```

Không có case nào đổi hành vi so với lần chạy tại `72739f8`; readiness sau
confirmation vẫn `arReady: true`, `orderReady: false`. Lần chạy này **không** thay
đổi bản chất: vẫn là automated rerun, không phải V10 human execution, và không
được dùng để ký record.

---

## Appendix — đầu ra thô trích từ lần chạy

```
$ pnpm --dir backend run test:readiness-acceptance --json
PASS P06-01 (6648 ms): Fresh setup: owner write -> after-commit AR_PREPARE job -> real MindAR compile -> revision-pinned READY artifact
PASS P06-02 (421 ms): Owner target + reveal + authorized camera-free fallback resolve identical authorized content
PASS P06-03 (214 ms): Wrong-owner, unknown, stale and unready targets fail closed without leaking other-owner bytes
PASS P06-04 (178 ms): Zero Special Dates, authorized mapping confirmation, and positive PostgreSQL Preview readiness
PASS P06-05 (6345 ms): Late preparation finishing after a content edit is CANCELLED/AR_SOURCE_STALE and publishes no artifact
PASS P06-06 (6835 ms): A newer AR write pins a new artifact; prior reference/bytes remain unchanged and the old target stops resolving
PASS P06-07 (11279 ms): Cancel pending or leased preparation on account disable, exhaust retries and recover through owner resave
PASS V12 (2 ms): Compiler/dependency licenses, local-only runtime and compatibility limits are recorded
PASS: removed only this run’s disposable PostgreSQL container.
Evidence written to backend/dist/i08-p06-run-f1d5c736-be4d-4cf6-b716-868bc6352175.json
RESULT: 8/8 proof cases passed. V08 PARTIAL, V12 automated checks PASS, V10/T16-T17 NOT EXECUTED. I08-P06 remains BLOCKED for acceptance.

$ pnpm --dir frontend exec playwright test e2e/project-preview.spec.ts e2e/ar-authoring.spec.ts e2e/ar-scanner.spec.ts e2e/foundation.spec.ts --project=chromium --project=firefox
62 passed (54.1s)          # 31 [chromium] + 31 [firefox], 0 failed

$ pnpm --dir backend test
Test Suites: 34 passed, 34 total
Tests:       504 passed, 504 total

$ pnpm --dir frontend test
Test Files  30 passed (30)
     Tests  374 passed (374)
```
