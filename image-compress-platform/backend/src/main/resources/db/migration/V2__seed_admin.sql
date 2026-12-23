-- V2__seed_admin.sql
-- Default admin credentials: admin@example.com / Admin@12345
-- Password is bcrypt-hashed (cost 12).
INSERT INTO users (email, password, full_name, role)
VALUES ('admin@example.com', '$2b$12$LanTQeWLjhBzQm9mil6Os.XgLeAQ32BrED2LTfL8i0FNtWMJiftWS', 'Quản trị viên', 'ADMIN')
ON CONFLICT (email) DO NOTHING;
