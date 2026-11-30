# I08-P06 — V08 source/artifact verification evidence

Gate: source bytes/hash, current Project revision, verified provenance, full
artifact integrity, immutable identity and readiness for future Order pinning;
stale preparation cannot replace current or pinned content.

Executed by `backend/scripts/accept-i08-p06.mjs` against disposable PostgreSQL
and the real MindAR compiler (measured compile 12.5 s in the recorded run). Synthetic source:
`spikes/ar/fixtures/targets/version-a.png` (24,525 bytes).

## Prepared artifact (revision 3)

| Fact | Value | Checked against |
| --- | --- | --- |
| Source SHA-256 | `7e48cd1fc984d7065470c2fb459668e134d51fce11e8e919034c0ff5bae258ea` | Re-hashed fixture bytes in the harness |
| Pixel digest | `003a2953b40e141b3ab6b313cb20988779f813025e017e5453a7093f6de0d958` | Emitted by the real compiler; distinct from the source digest |
| Artifact SHA-256 | `c9a3a21cc733aafb9c70662428608a28229ede3adbb6fa9a15f29c68d67b33d3` | Re-hashed stored `artifact_bytes` |
| Artifact size | 752,457 bytes | `<= MAX_TARGET_BYTES` (8 MiB) |
| Reference | `db:ar:{artifactId}:{artifactSha256}` | Recomputed and compared |
| Pinned revision | `source_revision = 3` | Current `calendar_projects.version` at publish |
| Compiler identity | `mind-ar@1.2.5/tfjs@4.22.0/cpu/sharp@0.35.5` | Stored `adapter_metadata.compiler` |
| Transform identity | `primary-month-image/auto-orient/fit-1024/white-srgb/v1` | Stored `adapter_metadata.transform` |
| Month/source pin | `monthNumber = 1`, `sourceAssetId`, `sourceContentVersion` | Saved Month image and immutable media content version |
| Reveal pin | `revealAssetId`, `revealContentVersion` | Current AR config and reveal media |
| Job | `COMPLETED`, attempts 1, no safe error | `AR_PREPARE:{project}:3` job row |

## Negative and concurrency checks

- **Wrong/unknown/stale**: anonymous → 401; foreign owner → 404; unknown
  Project/target → 404; stale `projectVersion` → 412. No bytes are returned.
- **Unready**: `PREPARING` and `UNAVAILABLE` configs serve no target and no
  target-bound reveal, while the authorized camera-free fallback still returns
  the owner's reveal.
- **Corrupt reference**: a direct insert whose `artifact_reference` does not
  equal `db:ar:{id}:{sha256(bytes)}` is rejected by the database constraint
  (`23514`).
- **Unverified provenance**: a byte-consistent artifact whose
  `adapter_metadata.sourceDigest` is invalid is served to nobody — the verifier
  yields no proof, the target is `UNAVAILABLE` and the reveal falls back.
- **Late job**: a compile that finishes after a content edit is
  `CANCELLED`/`AR_SOURCE_STALE`; no artifact row is inserted, the config stays
  not-READY and readiness reports `STALE`.
- **Re-preparation**: a new AR write pins a second artifact at the new
  revision. The prior row's reference, bytes, target ID and revision are
  byte-identical afterwards; the old target ID no longer resolves, the new
  one does.

## Immutability / future Order pinning

Artifacts are separate rows keyed by ID with immutable byte content and a
digest-bearing reference; AR configuration points at one current artifact and
never mutates a prior row. The harness reads the prior row after
re-preparation and compares reference/bytes/revision/target ID, so an Order can
later pin an existing row without interference from newer preparation.

## Not proven by V08 here

- Cross-machine reproducibility of the compiled bytes (harness runs on
  Linux/x64, Node v24.21.0; a second machine is part of V10).
- Real device recognition of the produced target (T16/T17, not executed).
- Producer-side render provenance beyond the pinned primary Month image
  (`crop = null`, primary image order) and the recorded transform identity.
