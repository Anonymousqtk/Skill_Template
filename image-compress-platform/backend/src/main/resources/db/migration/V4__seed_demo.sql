-- V4__seed_demo.sql
-- Default demo credentials: demo@example.com / Demo@12345
-- Password is bcrypt-hashed (cost 12).
INSERT INTO users (email, password, full_name, role)
VALUES ('demo@example.com', '$2b$12$i2kOJnrz1UYXRlTZUmNUHOys4CEP8cJkTOS9VuCSwucX8OL4qQzPO', 'Demo User', 'USER')
ON CONFLICT (email) DO NOTHING;
