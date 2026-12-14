-- Add the private object-store key while retaining legacy file_data reads.
-- New production uploads use storage_key; existing PDF bytes remain readable
-- until they are moved to S3-compatible storage.

ALTER TABLE documents ADD COLUMN IF NOT EXISTS storage_key VARCHAR(255);
CREATE INDEX IF NOT EXISTS idx_documents_storage_key ON documents(storage_key) WHERE storage_key IS NOT NULL;
