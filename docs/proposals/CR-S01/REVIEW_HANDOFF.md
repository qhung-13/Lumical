# CR-S01 review handoff

**Status: LEAD design decisions recorded on 2026-11-30. Ready for independent teammate review.** Owner `LEAD`, milestone `I09-R2`. Branch `docs/CR-S01-finalization-contract-design`, isolated worktree `D:/Project/Lumical-CR-S01`, base `origin/dev` at `82a4b80aff60c83e19d6f2e3a18c9ed47ef58ec7` (merge of PR #73). The [decision matrix](DECISION_MATRIX.md) is the dated approval record. Named independent review, technical contract approval and implementation acceptance remain open.

## Review package

| Document | Review focus |
| --- | --- |
| [Requirements crosswalk](REQUIREMENTS_CROSSWALK.md) | Academic FR-26/UC-13 and SAD/Schema provenance, R03/R04 authority and pre-decision conflicts. Use the dated decision record for their current disposition. |
| [Domain design](FINALIZATION_DOMAIN_DESIGN.md) | Saved-revision readiness, identity, historical rendering, lifecycle and typed integration boundaries. |
| [API and DB proposal](API_DB_CONTRACT_PROPOSAL.md) | P05-compatible receipt, scoped history reads, durable replay, additive DB model, locking and retention sequence. |
| [Decision matrix](DECISION_MATRIX.md) | Exact DG-01–05 questions, trade-offs, LEAD approvals and unresolved parameters. |
| [Proposed acceptance scenarios](ACCEPTANCE_SCENARIOS.md) | Fixture set, positive and negative cases, real PostgreSQL races, HTTP and future integration scope. |

Sources include the three manifest-matching academic DOCX files, R2 replan/traceability and I08/I09/I11 plans, approved engineering docs and accepted ADR boundaries, the historical CR package, existing migrations and the I08 readiness/AR/P05 implementation and tests. The [crosswalk](REQUIREMENTS_CROSSWALK.md) records identities and section references. The [I08 completion handoff](../../../evidence/I08-completion-verification.md) is prior run evidence with manual and independent gates marked pending.

## Review and admission

| Owner and slice | Review outcome before dependent work |
| --- | --- |
| Independent teammate, CR-S01, with affected module owners | Review the recorded DG-01–05 dispositions, attestation, lossless capture and immutable pins against source authority. Record named review evidence, verify the minimum additive CR scope and record any available formal academic sign-off. |
| LEAD, CR-S02, with I05, I06/MEMBER_3 and DB reviewer | Approve additive schema, immutable media generation and digest strategy, byte budget, scoped FKs, hard-delete compatibility, coordinated GC/fencing and least-privilege migration. Confirm I01/I02/I05/I06/I07/I08 gates under the milestone plan. Deploy protections before a writer. Test clean/upgrade PostgreSQL and rollback compatibility. |
| LEAD, CR-S03, with independent DB/API reviewer | Review receipt and replay implementation of approved DG-01 and resolve the DG-03 replay/purge policy before enabling its affected behavior. Exercise real DB conflicts and auth before replay. |
| MEMBER_4, CR-S04, with LEAD, MEMBER_2 and MEMBER_3 | Review version reads, DTO/HTTP/error/Range safety and explicit I02/I11 authorization boundary. Then coordinate published contract, OpenAPI and client in reviewed implementation. |
| MEMBER_2, CR-S05 and I08-P05 consumer | Preserve the exact current-preview handoff and explicit acknowledgement/review UX. Confirm lost-response and `412` recovery after wire decisions. |
| MEMBER_3, CR-S06, with LEAD and an independent reviewer | Record Snapshot Ready for Sharing using atomicity/history/privacy/compatibility and retained-byte evidence. Link outstanding I08 V08/V10/T16/T17/V12 evidence and I03/I07 gate decisions from their owners. |
| MEMBER_3, I11, with LEAD/I02, MEMBER_4 and affected owners | Admit I11 after Snapshot Ready for Sharing. Amend the paid-Order-only published authority for the independent subject. Implement the approved DG-04 direction after reviewing the remaining lease TTLs, rotate/revoke preconditions and audited restore mechanics. Verify scoped recipient delivery and coexistence with legacy Order authorization. I12/I19 own integrated recipient AR proof. |

### Review checklist

- [x] Record LEAD design decisions and approval date in the decision matrix.
- [ ] Record named independent teammate review with explicit evidence.
- [ ] Reconcile FR-20/26 and FR-06 with R04 Sharing and Project delete semantics. Preserve Commerce Order, USD pricing, Checkout, verified Payment and Fulfillment.
- [ ] Confirm eligibility uses saved N, distinct I08 mapping evidence, owner attestation and full association/pin checks. Confirm exactly 12 Months, optional dates, image limits and genuine AR.
- [ ] Confirm atomic read/write order, same-key replay, intentional version identity, historical read/access and lock compatibility with Project edit/archive/delete, account disable and asset GC.
- [ ] Resolve DG-03 policy ownership, retention and replay/tombstone windows and cleanup rollback before the affected rollout. Set DG-05 numeric thresholds through capacity review before public writer admission. Keep first-time Sharing an explicit I11 action.
- [ ] Link any independent/manual/device evidence needed for the implementation admission gates. Distinguish the proposed scenarios from historical runs and future executed acceptance.

## Submission and validation scope

This package contains six Markdown proposals. Review tracked and untracked scope with `git status --short`, `git diff --check` and `git diff --stat`. Include the new files in read-only whitespace/stat checks with `git diff --no-index` comparisons and validate local links, headings, tables and decision-question fidelity. No application runtime or database evidence is created by those checks. Record named independent review and the relevant acceptance evidence before advancing status to `VERIFIED` or `DONE`.
