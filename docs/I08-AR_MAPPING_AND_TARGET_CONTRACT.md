# I08 owner AR mapping and canonical target

LEAD approved the D1–D4 and DG-06 directions. The endpoint, additive schema and raster details below are the implementation proposal for PR review. Standalone readiness and the previously proposed reveal routes retain their recorded contract-review status.

## Owner confirmation

`PUT /api/v1/projects/{projectId}/ar/mapping-confirmation` accepts exactly `{artifactId,revealAssetId,revealContentVersion}` with the active Owner cookie, Origin, X-CSRF-Token and `If-Match: "<projectVersion>"`. The two IDs are UUIDs. The media content version is an integer from 1 through 2,147,483,647. The client can submit this explicit attestation after presenting the current mapping and loading its authorized reveal. Both camera and camera-free Preview can support the action. Scanner events and GETs do not record confirmation.

The server authenticates inside a serializable transaction. It acquires the same Project lock used by Owner edits and worker publication, checks the expected version and re-verifies the current prepared artifact, provenance, source, reveal pin and fallback. A foreign Project, wrong artifact or unavailable mapping returns 404. A stale Project precondition returns 412, a missing precondition returns 428, malformed pins return 422 and a non-Working Project follows the existing edit-conflict policy. Repeat confirmation of the same valid mapping returns 204 and preserves the first timestamp. Success leaves the Project revision unchanged and returns its ETag. Responses are private and no-store. A subsequent Preview GET evaluates current readiness even when its `If-None-Match` carries the same root ETag.

Two nullable columns on the existing AR configuration store a server-produced SHA-256 fingerprint and timestamp as a pair. The fingerprint covers owner, Project, revision, target and artifact identities, artifact bytes digest, source bytes digest, reveal asset/version and readable text. A config save clears the pair. Root edits, artifact replacement and invalid source/reveal facts invalidate eligibility even if a prior pair still exists. The schema adds no independent retention subject, backfill or lifecycle. The UI-only P05 acknowledgment does not populate the full-review field. `orderReady` keeps its legacy meaning.

## Canonical primary photo

Use position 0 in the designated saved Month. `PHOTO_FOCUS` uses a rectangular 2:1 slot and `COLLAGE` uses 1:1. The authorized original image is orientation-corrected, center-covered and clipped to that slot. Both Preview layouts explicitly use the same center and orientation. Existing `crop:null` selects this default. Non-null crop remains unsupported under the existing Month contract.

Preparation uses Sharp to center-cover the oriented source into a raster of the approved ratio. Raster height is the minimum of oriented input height, oriented input width divided by the slot aspect and rounded down, and 1024 divided by the slot aspect. Raster width is height times the slot aspect. The worker rejects a raster height below 64 px and bounds input decoding at 40 million pixels. The target raster uses white compositing and sRGB RGBA. Preview applies white backing and displays the full rectangular crop. Browser interpolation at display scale can differ from the compiler raster. The target region, crop center and aspect ratio remain the same.

Persist layout, raster dimensions, transform version, original source SHA-256 and normalized pixel SHA-256 with the existing source/reveal pins. Verify the provenance and artifact bytes before serving or confirming current artifacts. Existing v1 artifacts retain their bytes and are ineligible under the new transform. Owners can save AR again using the existing action. No automatic reprepare or new media route is introduced.

## Rollout review

Apply the additive migration before starting application code that reads the new columns. Confirm the review environment and the expected Owner reprepare workflow for existing v1 targets before approving rollout. A schema rollback must follow an application rollback because current readers select the new columns.
