# Image Compress Platform

Backend: Spring Boot 3.x + Java 21 + PostgreSQL + JWT
Frontend: Angular 17+ standalone + TypeScript

## Cấu trúc
- `backend/` — Spring Boot modular monolith
- `frontend/` — Angular standalone
- `api/openapi.yaml` — Hợp đồng API
- `infra/docker-compose.yml` — PostgreSQL local

## Yêu cầu
- Java 21, Maven
- Node 18+, Angular CLI
- Docker & Docker Compose (infra)

## Chạy local
```bash
# 1. Sao chép env
cp .env.example .env
# sửa giá trị trong .env

# 2. Khởi động infra (PostgreSQL)
cd infra && docker compose up -d

# 3. Chạy migration & backend
cd ../backend
./mvnw flyway:migrate
./mvnw spring-boot:run

# 4. Chạy frontend
cd ../frontend
npm ci
npm start
```

Backend: http://localhost:8080
Frontend: http://localhost:4200
Swagger UI: http://localhost:8080/swagger-ui.html