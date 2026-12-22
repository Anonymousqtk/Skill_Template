-- V5__add_image_jobs_table.sql
CREATE TABLE IF NOT EXISTS image_jobs (
    id UUID PRIMARY KEY,
    status VARCHAR(20) NOT NULL DEFAULT 'PENDING',
    original_name VARCHAR(255),
    original_size BIGINT,
    image_id UUID,
    image_url VARCHAR(500),
    error_message VARCHAR(1000),
    uploaded_by UUID NOT NULL REFERENCES users(id),
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_image_jobs_uploaded_by ON image_jobs(uploaded_by);
CREATE INDEX idx_image_jobs_status ON image_jobs(status);
CREATE INDEX idx_image_jobs_created_at ON image_jobs(created_at DESC);
