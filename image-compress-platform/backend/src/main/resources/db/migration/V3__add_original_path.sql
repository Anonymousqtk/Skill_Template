-- V3__add_original_path.sql
ALTER TABLE compressed_images ADD COLUMN IF NOT EXISTS original_path VARCHAR(500);
