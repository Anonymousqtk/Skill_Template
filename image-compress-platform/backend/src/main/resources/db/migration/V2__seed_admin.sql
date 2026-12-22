-- V2__seed_admin.sql
INSERT INTO users (email, password, full_name, role)
VALUES ('admin@example.com', '$2a$12$K6x3lQ2wY3Z5vB7mN9pR2eW1tY6uI8oP4aS5dF7gHjK1lZ3xC5vB', 'Quản trị viên', 'ADMIN')
ON CONFLICT (email) DO NOTHING;
