# Kilo Skills Index

Danh sách toàn bộ skill files được quản lý bởi Kilo Agent Manager.

## Cấu trúc

- `.kilo/skills/` — chứa toàn bộ skill files (canonical source of truth)
- `.kilo/skills/_template/` — mẫu chuẩn và SOP viết skill mới
- `.kilo/catalog.json` — manifest toàn bộ skill (version, status, category, …)
- `.kilo/README.md` — index danh sách skill và cách sử dụng

## Skills hiện có

| Skill | Mô tả | Danh mục | Trạng thái | Vị trí |
|-------|-------|----------|------------|--------|
| **website-design** | Thiết kế website tối giản, đẹp, chuyên nghiệp, hiện đại (màu sắc, typography, layout, component, a11y, hiệu ứng) | design | stable | `.kilo/skills/website-design/SKILL.md` |
| **security-best-practices** | Checklist bảo mật OWASP Top 10:2025 + ASVS 5.0.0 cho React + Rust + PostgreSQL microservice | security | stable | `.kilo/skills/security-best-practices/SKILL.md` |
| **microservice-react-rust-postgres** | Cấu trúc chuẩn microservice: ReactJS (Vite) + Rust (Axum/Actix) + PostgreSQL, bảo mật, CI/CD | architecture | stable | `.kilo/skills/microservice-react-rust-postgres/SKILL.md` |
| **microservice-java-spring-boot** | Cấu trúc microservice Java Spring Boot: gateway, discovery/config, nhiều service, OpenAPI, Spring Boot/Angular | architecture | stable | `.kilo/skills/microservice-java-spring-boot/SKILL.md` |
| **migration-react-rust-to-angular-spring** | Kế hoạch migration tăng dần từ ReactJS + Rust sang Angular + Spring Boot: contract-first, strangler, parity/data/cutover | architecture | stable | `.kilo/skills/migration-react-rust-to-angular-spring/SKILL.md` |
| **cicd-devops** | Pipeline CI/CD, Docker, deploy, rollback, môi trường, secret, quét bảo mật | devops | stable | `.kilo/skills/cicd-devops/SKILL.md` |
| **testing-qa** | Tiêu chí kiểm thử: unit, integration, contract, E2E, performance, a11y, coverage | testing | stable | `.kilo/skills/testing-qa/SKILL.md` |
| **api-contract-design** | Thiết kế hợp đồng API: REST, OpenAPI, versioning, pagination, định dạng lỗi, idempotency | api | stable | `.kilo/skills/api-contract-design/SKILL.md` |
| **git-workflow** | Quy trình phát triển: branching, commit convention, PR, code review, ADR, release | git | stable | `.kilo/skills/git-workflow/SKILL.md` |
| **monitoring-observability** | OTel, Prometheus, Grafana, alerting: metrics, traces, logs, SLO/SLI, cảnh báo chủ động | devops | stable | `.kilo/skills/monitoring-observability/SKILL.md` |
| **data-migration-postgres** | PostgreSQL: migration versioned, backup, PITR, tối ưu truy vấn, connection pool | devops | stable | `.kilo/skills/data-migration-postgres/SKILL.md` |
| **data-analysis-evaluation-sql** | Phân tích, đánh giá dữ liệu: KPI, data quality, truy vấn SQL, tối ưu & EXPLAIN | devops | stable | `.kilo/skills/data-analysis-evaluation-sql/SKILL.md` |
| **frontend** | Đa ngôn ngữ const cho text cố định, quy ước giao diện i18n | frontend | stable | `.kilo/skills/frontend/SKILL.md` |
| **backend** | File const dùng chung toàn project, migration CREATE VIEW cho danh mục cố định | backend | stable | `.kilo/skills/backend/SKILL.md` |
| **messaging-event-driven** | Message/event-driven: outbox/inbox, idempotency, ordering, retry/DLQ, schema evolution, saga | architecture | stable | `.kilo/skills/messaging-event-driven/SKILL.md` |
| **performance-tuning** | Profiling, benchmarking, load/soak test, caching, DB/query, frontend performance, regression gate | devops | stable | `.kilo/skills/performance-tuning/SKILL.md` |

## Cách sử dụng

Mỗi skill là một file `SKILL.md` trong thư mục `.kilo/skills/<skill-id>/`. Đọc skill phù hợp với tác vụ bạn đang thực hiện, sau đó áp dụng quy tắc, cấu trúc và checklist vào code.

Tất cả file trong `.kilo/skills/` là **canonical source of truth**. Không trân tại nội dung skill ở ngoài thư mục này.

## Thêm skill mới

Xem `.kilo/skills/_template/SKILL.md` để biết cấu trúc, quy ước tên, schema `meta.json` và quy trình đăng ký skill vào `catalog.json` và file index này.

Trước khi đăng ký, chạy `node scripts/validate-skills.js` để kiểm tra catalog/meta, section bắt buộc, thứ tự section, dependency graph và README.
