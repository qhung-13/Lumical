BEGIN;
-- CreateTable
CREATE TABLE "lumical"."calendar_version_shares" (
    "id" UUID NOT NULL,
    "version_id" UUID NOT NULL,
    "project_id" UUID NOT NULL,
    "owner_id" UUID NOT NULL,
    "status" "lumical"."share_status" NOT NULL DEFAULT 'ACTIVE',
    "generation" INTEGER NOT NULL DEFAULT 1,
    "version" INTEGER NOT NULL DEFAULT 1,
    "credential_digest" TEXT,
    "revoked_at" TIMESTAMPTZ(3),
    "suspended_at" TIMESTAMPTZ(3),
    "restored_at" TIMESTAMPTZ(3),
    "restoration_reason" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "calendar_version_shares_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "calendar_version_shares_version_id_key" ON "lumical"."calendar_version_shares"("version_id");

-- CreateIndex
CREATE UNIQUE INDEX "calendar_version_shares_credential_digest_key" ON "lumical"."calendar_version_shares"("credential_digest");

-- CreateIndex
CREATE INDEX "calendar_version_shares_owner_idx" ON "lumical"."calendar_version_shares"("owner_id", "project_id", "created_at" DESC, "id" DESC);

-- CreateIndex
CREATE UNIQUE INDEX "calendar_version_shares_version_id_project_id_owner_id_key" ON "lumical"."calendar_version_shares"("version_id", "project_id", "owner_id");

-- AddForeignKey
ALTER TABLE "lumical"."calendar_version_shares" ADD CONSTRAINT "calendar_version_shares_version_id_project_id_owner_id_fkey" FOREIGN KEY ("version_id", "project_id", "owner_id") REFERENCES "lumical"."shareable_calendar_versions"("id", "project_id", "owner_id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- I11-P01 (DG-04): mirror the Order-bound recipient_shares integrity rules so
-- the database itself rejects a revoked grant that still carries a verifying
-- credential, and rejects a restore that would resurrect one: REVOKED rows
-- must have no digest, ACTIVE/SUSPENDED rows must have one, and generation/
-- version counters stay strictly positive.
ALTER TABLE lumical.calendar_version_shares
  ADD CONSTRAINT calendar_version_share_generation_check
    CHECK (generation>0 AND version>0),
  ADD CONSTRAINT calendar_version_share_digest_check
    CHECK ((status='REVOKED' AND credential_digest IS NULL)
        OR (status IN ('ACTIVE','SUSPENDED') AND credential_digest IS NOT NULL AND length(credential_digest)>0));

-- Least privilege: the runtime role never receives blanket table rights.
REVOKE ALL ON TABLE lumical.calendar_version_shares FROM PUBLIC, lumical_runtime;
GRANT SELECT, INSERT ON TABLE lumical.calendar_version_shares TO lumical_runtime;
GRANT UPDATE(status,generation,version,credential_digest,revoked_at,suspended_at,restored_at,restoration_reason)
  ON lumical.calendar_version_shares TO lumical_runtime;

COMMIT;
