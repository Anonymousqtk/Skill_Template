# CodeAIReview Skill Library

Kho chứa các skill file (quy tắc thiết kế, bảo mật, cấu trúc dự án, CI/CD, kiểm thử, API, Git) dùng cho Kilo Agent Manager.

## Cấu trúc

- `.kilo/skills/` — chứa toàn bộ skill files (canonical source of truth)
- `.kilo/skills/_template/` — mẫu chuẩn và SOP viết skill mới
- `.kilo/catalog.json` — manifest toàn bộ skill (version, status, category, …)
- `.kilo/README.md` — index danh sách skill và cách sử dụng

## Skills hiện có

| Skill | Mục đích |
|-------|----------|
| `website-design` | Quy tắc thiết kế website (màu sắc, typography, layout, component, a11y) |
| `security-best-practices` | Checklist bảo mật OWASP Top 10:2025 + ASVS 5.0.0 |
| `microservice-react-rust-postgres` | Cấu trúc microservice React + Rust + PostgreSQL |
| `migration-react-rust-to-angular-spring` | Kế hoạch migration tăng dần từ React + Rust sang Angular + Spring Boot (contract-first, strangler, parity/data/cutover) |
| `microservice-java-spring-boot` | Cấu trúc microservice Java Spring Boot: gateway, discovery/config server, nhiều service độc lập, OpenAPI contract |
| `cicd-devops` | Pipeline CI/CD, Docker, deploy, rollback, môi trường, secret, quét bảo mật |
| `testing-qa` | Tiêu chí kiểm thử: unit, integration, contract, E2E, performance, a11y, coverage |
| `api-contract-design` | Thiết kế hợp đồng API: REST, OpenAPI, versioning, pagination, định dạng lỗi, idempotency |
| `git-workflow` | Quy trình phát triển: branching, commit convention, PR, code review, ADR, release |
| `monitoring-observability` | OTel, Prometheus, Grafana, alerting: metrics, traces, logs, SLO/SLI, cảnh báo |
| `data-migration-postgres` | PostgreSQL: migration versioned, backup, PITR, tối ưu truy vấn, connection pool |
| `data-analysis-evaluation-sql` | Phân tích, đánh giá dữ liệu: KPI, data quality, truy vấn SQL, tối ưu & EXPLAIN |

## Cách sử dụng

Mỗi skill là một file `SKILL.md` trong thư mục `.kilo/skills/<skill-id>/`. Đọc skill phù hợp với tác vụ bạn đang thực hiện, sau đó áp dụng quy tắc, cấu trúc và checklist vào code.

Tất cả file trong `.kilo/skills/` là **canonical source of truth**. Không trân tại nội dung skill ở ngoài thư mục này.
