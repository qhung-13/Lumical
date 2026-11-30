BEGIN;
ALTER TABLE lumical.project_ar_experiences
  ADD COLUMN mapping_confirmation_digest varchar(64),
  ADD COLUMN mapping_confirmed_at timestamptz(3),
  ADD CONSTRAINT ar_mapping_confirmation_pair_check CHECK (
    (mapping_confirmation_digest IS NULL AND mapping_confirmed_at IS NULL)
    OR (mapping_confirmation_digest IS NOT NULL AND mapping_confirmed_at IS NOT NULL
        AND mapping_confirmation_digest ~ '^[a-f0-9]{64}$')
  );
GRANT UPDATE(mapping_confirmation_digest, mapping_confirmed_at)
  ON lumical.project_ar_experiences TO lumical_runtime;
COMMIT;
