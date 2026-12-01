BEGIN;
-- CreateEnum
CREATE TYPE "lumical"."shareable_media_purpose" AS ENUM ('MONTH_IMAGE', 'AR_REVEAL');

-- CreateTable
CREATE TABLE "lumical"."shareable_calendar_versions" (
    "id" UUID NOT NULL,
    "project_id" UUID NOT NULL,
    "owner_id" UUID NOT NULL,
    "source_project_revision" INTEGER NOT NULL,
    "reviewed_project_version" INTEGER NOT NULL,
    "version_number" INTEGER NOT NULL,
    "snapshot_format_version" INTEGER NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "capture_transaction" TEXT NOT NULL DEFAULT (pg_current_xact_id())::text,
    "title" TEXT NOT NULL,
    "year" SMALLINT NOT NULL,
    "recipient_name" TEXT NOT NULL,
    "template_id" UUID NOT NULL,
    "template_revision_id" UUID NOT NULL,
    "template_revision_number" INTEGER NOT NULL,
    "template_name_vi" TEXT NOT NULL,
    "template_name_en" TEXT NOT NULL,
    "layout" JSONB NOT NULL,
    "style_preset" JSONB NOT NULL,

    CONSTRAINT "shareable_calendar_versions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "lumical"."finalization_sequences" (
    "project_id" UUID NOT NULL,
    "owner_id" UUID NOT NULL,
    "last_version_number" INTEGER NOT NULL,

    CONSTRAINT "finalization_sequences_pkey" PRIMARY KEY ("project_id")
);

-- CreateTable
CREATE TABLE "lumical"."shareable_month_snapshots" (
    "version_id" UUID NOT NULL,
    "project_id" UUID NOT NULL,
    "owner_id" UUID NOT NULL,
    "month_number" SMALLINT NOT NULL,
    "caption" TEXT,

    CONSTRAINT "shareable_month_snapshots_pkey" PRIMARY KEY ("version_id","month_number")
);

-- CreateTable
CREATE TABLE "lumical"."shareable_special_date_snapshots" (
    "id" UUID NOT NULL,
    "version_id" UUID NOT NULL,
    "project_id" UUID NOT NULL,
    "owner_id" UUID NOT NULL,
    "event_date" DATE NOT NULL,
    "title" TEXT NOT NULL,
    "note" TEXT,

    CONSTRAINT "shareable_special_date_snapshots_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "lumical"."shareable_media_references" (
    "id" UUID NOT NULL,
    "version_id" UUID NOT NULL,
    "project_id" UUID NOT NULL,
    "owner_id" UUID NOT NULL,
    "asset_id" UUID NOT NULL,
    "purpose" "lumical"."shareable_media_purpose" NOT NULL,
    "category" "lumical"."media_category" NOT NULL,
    "content_version" INTEGER NOT NULL,
    "source_storage_reference" TEXT NOT NULL,
    "storage_key" TEXT NOT NULL,
    "storage_generation" TEXT NOT NULL,
    "content_hash" VARCHAR(64) NOT NULL,
    "byte_length" INTEGER NOT NULL,
    "mime_type" TEXT NOT NULL,
    "duration_ms" INTEGER,
    "month_number" SMALLINT,
    "position" SMALLINT,
    "crop" JSONB,
    "alt_text" TEXT,

    CONSTRAINT "shareable_media_references_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "lumical"."shareable_ar_snapshots" (
    "version_id" UUID NOT NULL,
    "project_id" UUID NOT NULL,
    "owner_id" UUID NOT NULL,
    "source_revision" INTEGER NOT NULL,
    "month_number" SMALLINT NOT NULL,
    "source_reference_id" UUID NOT NULL,
    "source_purpose" "lumical"."shareable_media_purpose" NOT NULL DEFAULT 'MONTH_IMAGE',
    "source_position" SMALLINT NOT NULL DEFAULT 0,
    "source_hash" VARCHAR(64) NOT NULL,
    "pixel_digest" VARCHAR(64) NOT NULL,
    "region" JSONB NOT NULL,
    "compiler" TEXT NOT NULL,
    "transform" TEXT NOT NULL,
    "artifact_id" UUID NOT NULL,
    "target_id" UUID NOT NULL,
    "artifact_bytes" BYTEA NOT NULL,
    "artifact_digest" VARCHAR(64) NOT NULL,
    "prepared_at" TIMESTAMPTZ(3) NOT NULL,
    "mapping_digest" VARCHAR(64) NOT NULL,
    "mapping_confirmed_at" TIMESTAMPTZ(3) NOT NULL,
    "reveal_reference_id" UUID NOT NULL,
    "reveal_purpose" "lumical"."shareable_media_purpose" NOT NULL DEFAULT 'AR_REVEAL',
    "reveal_content_version" INTEGER NOT NULL,
    "readable_text" TEXT NOT NULL,

    CONSTRAINT "shareable_ar_snapshots_pkey" PRIMARY KEY ("version_id")
);

-- CreateTable
CREATE TABLE "lumical"."finalization_intents" (
    "actor_id" UUID NOT NULL,
    "operation" TEXT NOT NULL,
    "key_digest" VARCHAR(64) NOT NULL,
    "request_digest" VARCHAR(64) NOT NULL,
    "version_id" UUID NOT NULL,
    "project_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "finalization_intents_pkey" PRIMARY KEY ("actor_id","operation","key_digest")
);

-- CreateIndex
CREATE INDEX "shareable_versions_owner_history_idx" ON "lumical"."shareable_calendar_versions"("owner_id", "project_id", "created_at" DESC, "id" DESC);

-- CreateIndex
CREATE INDEX "shareable_versions_template_idx" ON "lumical"."shareable_calendar_versions"("template_revision_id", "template_id");

-- CreateIndex
CREATE UNIQUE INDEX "shareable_calendar_versions_id_project_id_owner_id_key" ON "lumical"."shareable_calendar_versions"("id", "project_id", "owner_id");

-- CreateIndex
CREATE UNIQUE INDEX "shareable_calendar_versions_project_id_version_number_key" ON "lumical"."shareable_calendar_versions"("project_id", "version_number");

-- CreateIndex
CREATE UNIQUE INDEX "finalization_sequences_project_id_owner_id_key" ON "lumical"."finalization_sequences"("project_id", "owner_id");

-- CreateIndex
CREATE UNIQUE INDEX "shareable_months_scope_key" ON "lumical"."shareable_month_snapshots"("version_id", "project_id", "owner_id", "month_number");

-- CreateIndex
CREATE INDEX "shareable_dates_calendar_idx" ON "lumical"."shareable_special_date_snapshots"("version_id", "event_date", "id");

-- CreateIndex
CREATE INDEX "shareable_media_asset_idx" ON "lumical"."shareable_media_references"("asset_id", "owner_id");

-- CreateIndex
CREATE INDEX "shareable_media_object_idx" ON "lumical"."shareable_media_references"("storage_key", "storage_generation");

-- CreateIndex
CREATE UNIQUE INDEX "shareable_media_month_position_key" ON "lumical"."shareable_media_references"("version_id", "month_number", "position");

-- CreateIndex
CREATE UNIQUE INDEX "shareable_media_source_key" ON "lumical"."shareable_media_references"("id", "version_id", "purpose", "month_number", "position", "content_hash");

-- CreateIndex
CREATE UNIQUE INDEX "shareable_media_reveal_key" ON "lumical"."shareable_media_references"("id", "version_id", "purpose", "content_version");

-- CreateIndex
CREATE UNIQUE INDEX "shareable_ar_scope_key" ON "lumical"."shareable_ar_snapshots"("version_id", "project_id", "owner_id");

-- CreateIndex
CREATE UNIQUE INDEX "finalization_intents_version_id_key" ON "lumical"."finalization_intents"("version_id");

-- CreateIndex
CREATE UNIQUE INDEX "finalization_intents_version_scope_key" ON "lumical"."finalization_intents"("version_id", "project_id", "actor_id");

-- AddForeignKey
ALTER TABLE "lumical"."shareable_calendar_versions" ADD CONSTRAINT "shareable_calendar_versions_project_id_owner_id_fkey" FOREIGN KEY ("project_id", "owner_id") REFERENCES "lumical"."calendar_projects"("id", "owner_id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "lumical"."shareable_calendar_versions" ADD CONSTRAINT "shareable_calendar_versions_template_revision_id_template__fkey" FOREIGN KEY ("template_revision_id", "template_id") REFERENCES "lumical"."template_revisions"("id", "template_id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "lumical"."finalization_sequences" ADD CONSTRAINT "finalization_sequences_project_id_owner_id_fkey" FOREIGN KEY ("project_id", "owner_id") REFERENCES "lumical"."calendar_projects"("id", "owner_id") ON DELETE CASCADE ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "lumical"."shareable_month_snapshots" ADD CONSTRAINT "shareable_month_snapshots_version_id_project_id_owner_id_fkey" FOREIGN KEY ("version_id", "project_id", "owner_id") REFERENCES "lumical"."shareable_calendar_versions"("id", "project_id", "owner_id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "lumical"."shareable_special_date_snapshots" ADD CONSTRAINT "shareable_special_date_snapshots_version_id_project_id_own_fkey" FOREIGN KEY ("version_id", "project_id", "owner_id") REFERENCES "lumical"."shareable_calendar_versions"("id", "project_id", "owner_id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "lumical"."shareable_media_references" ADD CONSTRAINT "shareable_media_references_version_id_project_id_owner_id_fkey" FOREIGN KEY ("version_id", "project_id", "owner_id") REFERENCES "lumical"."shareable_calendar_versions"("id", "project_id", "owner_id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "lumical"."shareable_media_references" ADD CONSTRAINT "shareable_media_references_version_id_project_id_owner_id__fkey" FOREIGN KEY ("version_id", "project_id", "owner_id", "month_number") REFERENCES "lumical"."shareable_month_snapshots"("version_id", "project_id", "owner_id", "month_number") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "lumical"."shareable_media_references" ADD CONSTRAINT "shareable_media_references_asset_id_owner_id_fkey" FOREIGN KEY ("asset_id", "owner_id") REFERENCES "lumical"."media_assets"("id", "owner_id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "lumical"."shareable_ar_snapshots" ADD CONSTRAINT "shareable_ar_snapshots_version_id_project_id_owner_id_fkey" FOREIGN KEY ("version_id", "project_id", "owner_id") REFERENCES "lumical"."shareable_calendar_versions"("id", "project_id", "owner_id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "lumical"."shareable_ar_snapshots" ADD CONSTRAINT "shareable_ar_source_fkey" FOREIGN KEY ("source_reference_id", "version_id", "source_purpose", "month_number", "source_position", "source_hash") REFERENCES "lumical"."shareable_media_references"("id", "version_id", "purpose", "month_number", "position", "content_hash") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "lumical"."shareable_ar_snapshots" ADD CONSTRAINT "shareable_ar_reveal_fkey" FOREIGN KEY ("reveal_reference_id", "version_id", "reveal_purpose", "reveal_content_version") REFERENCES "lumical"."shareable_media_references"("id", "version_id", "purpose", "content_version") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "lumical"."finalization_intents" ADD CONSTRAINT "finalization_intents_version_id_project_id_actor_id_fkey" FOREIGN KEY ("version_id", "project_id", "actor_id") REFERENCES "lumical"."shareable_calendar_versions"("id", "project_id", "owner_id") ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE lumical.shareable_calendar_versions ADD CONSTRAINT shareable_version_facts_check CHECK (
  source_project_revision > 0 AND reviewed_project_version = source_project_revision
  AND version_number > 0 AND snapshot_format_version > 0 AND template_revision_number > 0
  AND year BETWEEN 1 AND 9999 AND length(btrim(title)) > 0 AND length(btrim(recipient_name)) > 0
  AND jsonb_typeof(layout) = 'object' AND jsonb_typeof(style_preset) = 'object'
);
ALTER TABLE lumical.finalization_sequences ADD CONSTRAINT finalization_sequence_positive CHECK (last_version_number > 0);
ALTER TABLE lumical.shareable_month_snapshots ADD CONSTRAINT shareable_month_number_check CHECK (month_number BETWEEN 1 AND 12);
ALTER TABLE lumical.shareable_special_date_snapshots ADD CONSTRAINT shareable_date_facts_check CHECK (isfinite(event_date) AND length(btrim(title)) > 0);
ALTER TABLE lumical.shareable_media_references ADD CONSTRAINT shareable_media_facts_check CHECK (
  content_version > 0 AND byte_length > 0 AND content_hash ~ '^[0-9a-f]{64}$'
  AND length(btrim(source_storage_reference)) > 0 AND length(btrim(storage_key)) > 0
  AND length(btrim(storage_generation)) > 0 AND storage_key <> source_storage_reference
  AND CASE category
    WHEN 'IMAGE' THEN mime_type IN ('image/jpeg','image/png','image/webp') AND duration_ms IS NULL
    WHEN 'VIDEO' THEN mime_type IN ('video/mp4','video/webm') AND duration_ms IS NOT NULL AND duration_ms > 0
    WHEN 'AUDIO' THEN mime_type IN ('audio/mpeg','audio/mp4','audio/ogg','audio/wav','audio/webm') AND duration_ms IS NOT NULL AND duration_ms > 0
  END
  AND CASE purpose
    WHEN 'MONTH_IMAGE' THEN category = 'IMAGE' AND month_number IS NOT NULL
      AND month_number BETWEEN 1 AND 12 AND position IS NOT NULL AND position BETWEEN 0 AND 3 AND alt_text IS NOT NULL
    WHEN 'AR_REVEAL' THEN month_number IS NULL AND position IS NULL AND crop IS NULL AND alt_text IS NULL
  END
);
CREATE UNIQUE INDEX shareable_media_reveal_per_version_idx ON lumical.shareable_media_references(version_id) WHERE purpose = 'AR_REVEAL';

ALTER TABLE lumical.shareable_ar_snapshots ADD CONSTRAINT shareable_ar_facts_check CHECK (
  source_revision > 0 AND source_purpose = 'MONTH_IMAGE' AND source_position = 0
  AND reveal_purpose = 'AR_REVEAL' AND reveal_content_version > 0
  AND octet_length(artifact_bytes) BETWEEN 1 AND 8388608 AND artifact_digest = encode(sha256(artifact_bytes), 'hex')
  AND pixel_digest ~ '^[0-9a-f]{64}$' AND mapping_digest ~ '^[0-9a-f]{64}$' AND mapping_confirmed_at >= prepared_at
  AND length(btrim(compiler)) > 0 AND length(btrim(transform)) > 0
  AND jsonb_typeof(region) = 'object' AND length(btrim(readable_text)) > 0
);
ALTER TABLE lumical.finalization_intents ADD CONSTRAINT finalization_intent_digest_check CHECK (
  length(btrim(operation)) > 0 AND key_digest ~ '^[0-9a-f]{64}$' AND request_digest ~ '^[0-9a-f]{64}$'
);

-- The capture root advances the MVCC row version without changing the saved
-- revision. An older Serializable Project deletion snapshot must retry.
CREATE FUNCTION lumical.guard_shareable_version_root() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.capture_transaction <> pg_current_xact_id()::text THEN
    RAISE EXCEPTION 'Invalid snapshot capture transaction' USING ERRCODE = '23514';
  END IF;
  UPDATE lumical.calendar_projects SET version = version
  WHERE id = NEW.project_id AND owner_id = NEW.owner_id AND status = 'WORKING'
    AND version = NEW.source_project_revision AND year = NEW.year AND template_revision_id = NEW.template_revision_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Snapshot must capture the current Working Project' USING ERRCODE = '23514';
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM lumical.finalization_sequences
    WHERE project_id = NEW.project_id AND owner_id = NEW.owner_id AND last_version_number = NEW.version_number
  ) THEN
    RAISE EXCEPTION 'Snapshot requires a version allocation' USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END $$;

-- INSERT is permitted for capture. Even INSERT privileges cannot extend
-- the child graph of a previously committed snapshot.
CREATE FUNCTION lumical.guard_shareable_child_insert() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE root lumical.shareable_calendar_versions%ROWTYPE;
BEGIN
  SELECT * INTO root FROM lumical.shareable_calendar_versions WHERE id = NEW.version_id;
  IF NOT FOUND OR root.capture_transaction <> pg_current_xact_id()::text THEN
    RAISE EXCEPTION 'Snapshot graph is closed' USING ERRCODE = '23514';
  END IF;
  IF TG_TABLE_NAME = 'shareable_special_date_snapshots' THEN
    IF NOT isfinite(NEW.event_date) OR extract(year FROM NEW.event_date) <> root.year THEN
      RAISE EXCEPTION 'Special Date outside captured year' USING ERRCODE = '23514';
    END IF;
  ELSIF TG_TABLE_NAME = 'shareable_ar_snapshots' THEN
    IF NEW.source_revision <> root.source_project_revision THEN
      RAISE EXCEPTION 'AR revision differs from captured revision' USING ERRCODE = '23514';
    END IF;
  END IF;
  RETURN NEW;
END $$;

CREATE FUNCTION lumical.require_complete_shareable_version() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF (SELECT count(*) FROM lumical.shareable_month_snapshots WHERE version_id = NEW.id) <> 12
    OR NOT EXISTS (SELECT 1 FROM lumical.shareable_ar_snapshots WHERE version_id = NEW.id) THEN
    RAISE EXCEPTION 'Snapshot requires twelve Months and one AR mapping' USING ERRCODE = '23514';
  END IF;
  RETURN NULL;
END $$;

CREATE TRIGGER shareable_version_root_guard BEFORE INSERT ON lumical.shareable_calendar_versions
FOR EACH ROW EXECUTE FUNCTION lumical.guard_shareable_version_root();
CREATE CONSTRAINT TRIGGER shareable_version_complete AFTER INSERT ON lumical.shareable_calendar_versions
DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION lumical.require_complete_shareable_version();

CREATE TRIGGER shareable_month_insert_guard BEFORE INSERT ON lumical.shareable_month_snapshots
FOR EACH ROW EXECUTE FUNCTION lumical.guard_shareable_child_insert();
CREATE TRIGGER shareable_date_insert_guard BEFORE INSERT ON lumical.shareable_special_date_snapshots
FOR EACH ROW EXECUTE FUNCTION lumical.guard_shareable_child_insert();
CREATE TRIGGER shareable_ar_insert_guard BEFORE INSERT ON lumical.shareable_ar_snapshots
FOR EACH ROW EXECUTE FUNCTION lumical.guard_shareable_child_insert();
CREATE TRIGGER shareable_intent_insert_guard BEFORE INSERT ON lumical.finalization_intents
FOR EACH ROW EXECUTE FUNCTION lumical.guard_shareable_child_insert();
CREATE TRIGGER shareable_media_insert_guard BEFORE INSERT ON lumical.shareable_media_references
FOR EACH ROW EXECUTE FUNCTION lumical.guard_shareable_child_insert();

CREATE FUNCTION lumical.guard_shareable_media_pin() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  -- Share the I06 asset fence. Advance the MVCC row version even for a
  -- Read Committed SQL insert racing an older Serializable cleanup transaction.
  UPDATE lumical.media_assets SET status = status
  WHERE id = NEW.asset_id AND owner_id = NEW.owner_id AND deleted_at IS NULL AND status = 'READY'
    AND verified_at IS NOT NULL AND category = NEW.category AND content_version = NEW.content_version
    AND storage_reference = NEW.source_storage_reference AND verified_bytes = NEW.byte_length
    AND content_type = NEW.mime_type AND duration_ms IS NOT DISTINCT FROM NEW.duration_ms;
  IF NOT FOUND OR EXISTS (
    SELECT 1 FROM lumical.job_records WHERE kind = 'MEDIA_DELETE' AND object_id = NEW.asset_id
  ) THEN
    RAISE EXCEPTION 'Media unavailable for snapshot pin' USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER shareable_media_pin_guard BEFORE INSERT ON lumical.shareable_media_references
FOR EACH ROW EXECUTE FUNCTION lumical.guard_shareable_media_pin();

-- Protect old binaries too. Existing cleanup leases always have a durable
-- MEDIA_DELETE row, so they also prevent this migration's new pins.
CREATE OR REPLACE FUNCTION lumical.guard_media_cleanup_job() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  UPDATE lumical.media_assets SET status=status WHERE id=NEW.object_id;
  IF NOT FOUND THEN RETURN NEW; END IF;
  IF NEW.kind='MEDIA_DELETE' THEN
    IF NEW.operation_identity <> 'MEDIA_DELETE:' || NEW.object_id::text OR
      EXISTS (SELECT 1 FROM lumical.project_month_media WHERE asset_id=NEW.object_id) OR
      EXISTS (SELECT 1 FROM lumical.project_ar_experiences WHERE reveal_asset_id=NEW.object_id) OR
      EXISTS (SELECT 1 FROM lumical.order_media_references WHERE asset_id=NEW.object_id) OR
      EXISTS (SELECT 1 FROM lumical.shareable_media_references WHERE asset_id=NEW.object_id) OR
      EXISTS (SELECT 1 FROM lumical.job_records WHERE object_id=NEW.object_id AND id<>NEW.id AND kind<>'MEDIA_DELETE' AND condition NOT IN ('COMPLETED','FAILED','CANCELLED')) THEN
      RAISE EXCEPTION 'Referenced media cannot be purged' USING ERRCODE='23514';
    END IF;
  ELSIF NEW.condition NOT IN ('COMPLETED','FAILED','CANCELLED') AND EXISTS (
    SELECT 1 FROM lumical.job_records WHERE kind='MEDIA_DELETE' AND object_id=NEW.object_id
  ) THEN
    RAISE EXCEPTION 'Media cleanup already requested' USING ERRCODE='23514';
  END IF;
  RETURN NEW;
END $$;

CREATE FUNCTION lumical.require_shareable_sequence_allocation() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF (TG_OP = 'INSERT' AND NEW.last_version_number <> 1) OR
     (TG_OP = 'UPDATE' AND NEW.last_version_number::bigint <> OLD.last_version_number::bigint + 1) OR
     NOT EXISTS (
       SELECT 1 FROM lumical.shareable_calendar_versions
       WHERE project_id = NEW.project_id AND owner_id = NEW.owner_id AND version_number = NEW.last_version_number
     ) THEN
    RAISE EXCEPTION 'Invalid snapshot version allocation' USING ERRCODE = '23514';
  END IF;
  RETURN NULL;
END $$;
CREATE CONSTRAINT TRIGGER shareable_sequence_allocation
AFTER INSERT OR UPDATE ON lumical.finalization_sequences DEFERRABLE INITIALLY DEFERRED
FOR EACH ROW EXECUTE FUNCTION lumical.require_shareable_sequence_allocation();

-- A cleanup lease is backed by a durable tombstone. Removing the job would
-- allow a new pin while an old worker still held a provider deletion target.
CREATE FUNCTION lumical.preserve_media_cleanup_fence() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'Media cleanup fence must be retained' USING ERRCODE = '23514';
END $$;
CREATE TRIGGER preserve_media_cleanup_fence BEFORE DELETE ON lumical.job_records
FOR EACH ROW WHEN (OLD.kind = 'MEDIA_DELETE') EXECUTE FUNCTION lumical.preserve_media_cleanup_fence();
REVOKE ALL ON TABLE
  lumical.shareable_calendar_versions, lumical.finalization_sequences, lumical.shareable_month_snapshots,
  lumical.shareable_special_date_snapshots, lumical.shareable_media_references, lumical.shareable_ar_snapshots,
  lumical.finalization_intents
FROM PUBLIC, lumical_runtime;
GRANT SELECT, INSERT ON TABLE
  lumical.shareable_calendar_versions, lumical.finalization_sequences, lumical.shareable_month_snapshots,
  lumical.shareable_special_date_snapshots, lumical.shareable_media_references, lumical.shareable_ar_snapshots,
  lumical.finalization_intents
TO lumical_runtime;
GRANT UPDATE(last_version_number) ON lumical.finalization_sequences TO lumical_runtime;

REVOKE ALL ON FUNCTION lumical.guard_shareable_version_root(), lumical.guard_shareable_child_insert(),
  lumical.require_complete_shareable_version(), lumical.guard_shareable_media_pin(),
  lumical.require_shareable_sequence_allocation(), lumical.preserve_media_cleanup_fence() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION lumical.guard_shareable_version_root(), lumical.guard_shareable_child_insert(),
  lumical.require_complete_shareable_version(), lumical.guard_shareable_media_pin(),
  lumical.require_shareable_sequence_allocation(), lumical.preserve_media_cleanup_fence() TO lumical_runtime;

COMMIT;
