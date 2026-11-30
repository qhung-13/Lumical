# I08-P06 — V10 independent reproduction record

**Status: NOT EXECUTED.** No named human other than the primary preparation
implementer (MEMBER_3) has run the fresh reproduction in this environment.
Procedure text, this template or an automated rerun of the harness **is not**
independent human execution and must not be recorded as such. I08-P06 cannot
be accepted and `Snapshot Ready` must not be declared until this record is
filled by a real reviewer.

## Who must execute it

A named human reviewer who did not implement the preparation path — e.g. the
P06 coordinator (MEMBER_4), a LEAD-approved teammate, or LEAD. The implementer
(MEMBER_3) may support but cannot be the reproducer.

## Reproduction procedure (to be executed by that human)

Start from a clean clone at the commit under review, with Docker available and
Node/pnpm matching the recorded toolchain:

```bash
git fetch origin
git switch feature/I08-P06-readiness-acceptance-proof
git rev-parse HEAD                     # record it below
pnpm install --frozen-lockfile
pnpm --dir backend test:readiness-acceptance
pnpm --dir backend typecheck && pnpm --dir backend lint && pnpm --dir backend test
pnpm --dir frontend typecheck && pnpm --dir frontend lint && pnpm --dir frontend test
```

What the reproducer must independently observe (not just read):

1. **Fresh setup**: permanent Project, one owned image, one saved AR
   configuration, one `AR_PREPARE` intent.
2. **Preparation + source binding**: the real compiler publishes one READY
   artifact pinned to the current revision; compare the printed source/artifact
   digests with the evidence file.
3. **Owner correct-content reveal and fallback**: target-bound reveal and
   camera-free fallback return the same readable text and reveal bytes; the
   target download matches the compiled artifact.
4. **Negatives**: foreign owner/unknown access 404 or 401, stale revision 412,
   unready config serves no target, and a late compile after an edit is
   `CANCELLED`/`AR_SOURCE_STALE` with no artifact.
5. **Readiness truth**: the integrated query still reports `arReady: false`
   for the genuine artifact while `preparation = VERIFIED`; confirm this
   matches the report rather than accepting a policy-only claim.

## Result record (fill in; do not pre-fill identity or outcome)

| Field | Value |
| --- | --- |
| Reproducer (named human, not MEMBER_3) | _pending_ |
| Role / reviewer authority | _pending_ |
| Date | _pending_ |
| Commit verified (`git rev-parse HEAD`) | _pending_ |
| OS / Node / pnpm / Docker / PostgreSQL image | _pending_ |
| Fresh setup observed | _pending_ |
| Preparation + source binding (digests) | _pending_ — MATCH / DIFFER |
| Owner reveal + fallback same content | _pending_ — MATCH / DIFFER |
| Wrong/stale/unready negatives | _pending_ — MATCH / DIFFER |
| Late-job race (`CANCELLED`/`AR_SOURCE_STALE`) | _pending_ — MATCH / DIFFER |
| Integrated readiness truth (arReady false, VERIFIED) | _pending_ — MATCH / DIFFER |
| Deviations / notes | _pending_ |
| Reviewer signature | _pending_ |
| LEAD acceptance of the record | _pending_ |

Every row must record **MATCH** or **DIFFER** against
`I08-P06-acceptance-report.md` / `I08-P06-acceptance-run.json`; a DIFFER row
blocks acceptance until explained and re-run. Attach any screenshots or logs
under a redacted path; do not include credentials or personal data.
