# I08-P06 — Device/manual recognition evidence (T16/T17)

**Status: NOT EXECUTED.** No real mobile device/browser camera session over
HTTPS has been run for this revision. Deterministic API tests, the real
compiler and an authorized fallback are not device recognition evidence, and no
screenshot is presented as a substitute.

## What is still required

On a supported mobile browser (Chrome/Android and Safari/iOS as the reviewed
matrix requires), with the app served over HTTPS:

1. Open the owner Project AR preview for the prepared target.
2. Grant camera access and confirm the compiled target is recognized.
3. Confirm the revealed content is the owner's intended image/text.
4. Deny camera access (or use the fallback control) and confirm the same
   meaningful content is shown from the authorized fallback.
5. Record the target/revision, device, browser version, HTTPS origin and
   whether recognition succeeded or failed.

## Record (fill in on the device; nothing is pre-filled)

| Field | Value |
| --- | --- |
| Tester (named human) | _pending_ |
| Device / OS | _pending_ |
| Browser + version | _pending_ |
| HTTPS origin | _pending_ |
| Commit / app build | _pending_ |
| Target ID + project revision | _pending_ |
| Camera granted, recognition | _pending_ — SUCCESS / FAILURE |
| Revealed content correct | _pending_ |
| Camera denied, fallback content correct | _pending_ |
| Observed issues / console errors | _pending_ |
| Attached redacted capture (optional) | _pending_ |

Until this is executed, the acceptance report marks the device gate as
unsatisfied and I08-P06 remains blocked.
