# I08 completion candidate and acceptance handoff

This candidate implements the approved D1–D4 and DG-06 directions. The [implementation contract](../docs/I08-AR_MAPPING_AND_TARGET_CONTRACT.md) identifies the endpoint, migration and raster rules for LEAD and API/DB review. Preserve the November 30 remediation records as the earlier verification baseline.

## Automated evidence from November 30

The [PostgreSQL P06 run](I08-completion-run-2026-11-30.json) passed 8/8 cases against PostgreSQL 17.11 with the real Nest HTTP handlers, AR worker and MindAR compiler. The harness supplies synthetic media bytes and a controlled clock. It supplies no mapping proof or readiness outcomes. The saved Project with 12 Months and zero Special Dates became AR-ready and content-ready after the Owner confirmation. Its root revision and `orderReady: false` stayed the same. The real worker produced a 1024 × 512 Photo Focus raster and a 1024 × 1024 Collage raster. The separate PostgreSQL readiness suite passed all 15 cases.

The focused production Playwright run passed 92 cases across Chromium, Firefox and WebKit. The full `pnpm --dir frontend test:e2e` run passed 206 cases. Each run skipped the same scanner case on Windows headless WebKit because that environment lacked the required camera/WebGL capabilities. The browser captured and sampled both visible crop layouts in all three engines. The run exercised the production scanner and CSP with synthetic camera input where supported. A reviewer still needs to record the V08 side-by-side comparison on the same saved revision, using its rendering and compiler provenance.

## V10 independent reproduction

Use a fresh checkout of the PR candidate, Node 24.21.0, pnpm 11.22.0, disposable PostgreSQL 17.11, and the Playwright browser binaries.

```powershell
pnpm install --frozen-lockfile --ignore-scripts
pnpm --dir frontend exec playwright install chromium firefox webkit
pnpm --dir backend run test:readiness-acceptance --json
pnpm --dir frontend build
pnpm --dir frontend exec playwright test e2e/project-preview.spec.ts e2e/ar-authoring.spec.ts e2e/ar-scanner.spec.ts e2e/foundation.spec.ts --project=chromium --project=firefox --project=webkit
```

Record the exact reviewed revision or patch and copy the generated run JSON out of backend `dist` before another backend build. Verify the same twelve-Month Project with zero Special Dates has false AR/content readiness before explicit confirmation and true values after it. Check that `orderReady` remains false and that the saved revision is unchanged. Verify wrong-owner rejection, stale preconditions, media revocation and reprepare with immutable old bytes. Compare source/reveal/artifact hashes, layout, raster dimensions and results with the candidate's run record. Report MATCH or DIFFER with actual logs and deviations. The reviewer must be a named person independent of the primary implementer.

## V08 and physical-device T16/T17

1. In a review environment with an active Owner and HTTPS, prepare the designated Month from a saved Project with distinct source and reveal assets. Use an asymmetric source that makes the visible crop obvious. Capture separate cases for the 2:1 Photo Focus and 1:1 Collage slots.
2. Record the Project revision, slot bounds, oriented dimensions, source digest, normalized raster dimensions and pixel digest, compiler/transform and artifact digest. Compare the visible primary photo crop with the canonical compiler region. Preserve screenshots and observations with synthetic media.
3. On a physical device and browser supported by I03/I07, scan the actual displayed crop for T16. Record device model, OS, browser version, HTTPS origin, time to recognition, expected reveal, observed reveal and wrong-target behavior. Submit the explicit Owner mapping confirmation after reviewing the target and loaded reveal. Verify positive saved Preview readiness without checking the separate Finalization acknowledgment.
4. For T17, deny camera access or use the camera-free control. Compare the authorized media and readable text. Repeat after a relevant edit or reveal revocation and record safe stale/unavailable behavior.
5. For V12, check the deployed vendor notice and lockfile, compiler/runtime compatibility and applicable transitive distribution terms. The automated record captures MIT metadata for MindAR, Apache-2.0 metadata for Sharp and TensorFlow.js, and the locally generated scanner notice. The installed TensorFlow.js package reports Apache-2.0 in metadata and the harness found no top-level license file for it. Review the applicable notice and license files for the actual distribution. Record any hardware or runtime restrictions and whether the supported path requires a paid service.

| Gate | Named tester, date and build | Environment | Observation and evidence | Approval |
| --- | --- | --- | --- | --- |
| V10 | Pending | Toolchain and reviewed patch | MATCH / DIFFER pending | Independent reviewer and LEAD pending |
| V08 | Pending | Saved layout and asymmetric photo | Region equivalence, hashes and evidence links | Reviewer pending |
| T16 | Pending | Physical device, browser and HTTPS origin | Recognition, intended reveal, errors and timings | Reviewer pending |
| T17 | Pending | Same revision on a physical device | Authorized fallback and stale/revoked negatives | Reviewer pending |
| V12 | Pending | Actual distributed runtime and dependency set | Notices, compatibility and licensing disposition | Reviewer pending |
