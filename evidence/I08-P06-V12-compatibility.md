# I08-P06 — V12 compatibility, license and runtime-cost evidence

Gate: applicable compiler/dependency license/notice obligations and
compatibility limits are recorded; a mandatory paid AR SDK/runtime/service is
not required. Material restrictions trigger R1 reconsideration.

Recorded by the `V12` case of `backend/scripts/accept-i08-p06.mjs` from the
installed packages and the scanner runtime script, on the same revision and
toolchain as the acceptance run.

## License and notice

| Package | Installed version | License field | License file |
| --- | --- | --- | --- |
| `mind-ar` | 1.2.5 | MIT | Present (`node_modules/mind-ar/LICENSE`) |
| `@tensorflow/tfjs` | 4.22.0 | Apache-2.0 | No separate file in the npm tarball; Apache-2.0 headers ship in the distributed bundles |
| `sharp` | 0.35.5 | Apache-2.0 | Present (`node_modules/sharp/LICENSE`) |

The scanner runtime build (`frontend/scripts/prepare-ar-runtime.mjs`) copies
`mind-ar/LICENSE` to `MINDAR-LICENSE` in the served runtime and writes a
`NOTICE` naming MindAR 1.2.5 (MIT) and the Apache-2.0 TFJS notices; the harness
asserts both references are present in that script.

## Compatibility limits

- Target format is MindAR 1.2.5 compiled by
  `mind-ar@1.2.5/tfjs@4.22.0/cpu/sharp@0.35.5` with transform
  `primary-month-image/auto-orient/fit-1024/white-srgb/v1`.
  The exact identity is persisted in `adapter_metadata` and verified by the
  readiness query, so a compiler/transform upgrade cannot silently reuse old
  artifacts: the verifier rejects mismatched metadata and a fixture retest is
  required.
- Compilation runs in a `worker_threads` worker with
  `maxOldGenerationSizeMb: 256`, on the local CPU backend; no GPU vendor SDK,
  cloud compiler or network provider is involved.
- Browser scanner runtime pins `mind-ar@1.2.5` (frontend dependency), matching
  the backend compiler version.
- Artifact size 752,457 bytes for the synthetic target, inside the 8 MiB
  `MAX_TARGET_BYTES` limit; measured compile 12.5 s on this machine.

## Runtime cost and paid-service check

- No paid AR SDK, runtime, cloud recognition service or metered compiler is
  required: the manifest scan for `zappar`, `8thwall`, `vuforia`, `wikitude`,
  `onirix`, `webar-sdk` returns none, and the harness runs offline.
- Cost is bounded local CPU: one compile per job pass, one artifact row per
  revision, 256 MiB worker cap, 8 MiB artifact cap, 90 s preparation timeout,
  3 attempts, 2 min lease.

## Disposition

No material license or cost restriction was found, so this gate does not
trigger R1 reconsideration. It does not replace the R1 review if the compiler,
provider or runtime changes to a paid or restrictively licensed option.
