# Skill: Microservice ReactJS + Rust + PostgreSQL

## Thông tin skill

| Trường | Giá trị |
|--------|---------|
| ID | `microservice-react-rust-postgres` |
| Phiên bản | `1.0.0` |
| Trạng thái | `stable` |
| Danh mục | `architecture` |
| Áp dụng cho | `fullstack`, `backend`, `frontend`, `infra` |
| Lần review cuối | `2026-12-19` |
| Chủ sở hữu | `—` |

## Khi nào dùng

Dùng khi thiết kế, tạo, review hoặc vận hành hệ thống microservice ReactJS (Vite + TypeScript) + Rust (Axum; Actix-web nếu cần) + PostgreSQL, có API Gateway và cần cấu trúc thư mục, quy tắc code, bảo mật, testing, triển khai.

Giả định: monorepo hoặc polyrepo; SPA React (không SSR mặc định); PostgreSQL mỗi service một schema/db; gateway là điểm vào ngoài TLS. Nếu cần SSR/GraphQL/real-time, ghi rõ ngoại lệ và đánh giá lại.

## Khi KHÔNG dùng

Không mặc định tách microservice cho CRUD nhỏ/monolith. Bắt đầu modular monolith khi team nhỏ, deploy chung, dữ liệu gắn chặt; tách service khi có lý do rõ: domain/boundary riêng, ownership/deploy độc lập, scaling khác biệt, phụ thuộc team. Tránh shared database, shared business logic, chatty sync calls.

## Mục tiêu

Xây dựng hệ thống microservice React + Rust + PostgreSQL có boundary rõ ràng, mỗi service owns data, giao tiếp qua contract OpenAPI, bảo mật theo ASVS, observability đầy đủ, deploy/rollback độc lập và liên mạch với các skill bảo mật, contract, data migration, testing, CI/CD, observability.

## Nguyên tắc cốt lõi

- Boundary theo business capability/bounded context; mỗi service owns data của mình; không cross-service DB join; đồng bộ qua API, bất đồng qua event khi cần decoupling.
- Consistency đa service: saga/outbox cho transaction; idempotency cho mutation; tránh 2PC mặc định; xử lý duplicate/out-of-order.
- Mặc định:
  - Rust: Axum + Tokio + sqlx + tracing + tower/tower-http; Actix-web chỉ khi team/đặc thù cần.
  - DB: PostgreSQL, migration versioned (sqlx-cli/refinery), pool riêng từng service.
  - Frontend: Vite + TS + Tailwind; React stable hiện hành (khóa version); TanStack Query cho server state, Zustand/RTK cho client UI state; React Hook Form + Zod.
  - Gateway: Rust Axum nếu cần logic/routing chi tiết; NGINX/Envoy nếu chỉ TLS/routing/rate limit. Một điểm vào, không lộ service trực tiếp.
  - Cache/queue: Redis cho rate limit/session/cache khi cần; broker (NATS/RabbitMQ/Kafka) khi cần event/async; không thêm nếu chưa cần.

## Quy tắc chi tiết

Skill này tổ chức quy tắc theo từng lớp:
- Cấu trúc thư mục và hợp đồng FE↔BE: `Cấu trúc thư mục chuẩn`.
- Bảo mật: `Tiêu chuẩn bảo mật (bắt buộc)`.
- Code metrics: `Quy tắc chỉ số mã nguồn`.
- Rust: `Quy tắc code Rust`, `SOLID & Design Pattern (backend)`, `Quy tắc đặt tên Rust`.
- React/TypeScript: `Quy tắc code ReactJS`, `Quy tắc đặt tên ReactJS/TypeScript`, `JSON API`.
- Data/local/triển khai: `PostgreSQL`, `Môi trường chạy local`, `Lần thực thi`, `Checklist áp dụng`.

## Cấu trúc thư mục chuẩn

```
platform/
├── gateway/                    # API Gateway (Rust - Axum nếu chọn; NGINX/Envoy cũng được)
│   ├── src/
│   │   ├── main.rs
│   │   ├── config.rs
│   │   ├── routes.rs
│   │   ├── clients/
│   │   └── middleware/
│   ├── tests/
│   ├── Cargo.toml
│   ├── Cargo.lock
│   └── Dockerfile
├── services/
│   ├── auth-service/           # Đăng ký, đăng nhập, JWT, OAuth2
│   ├── user-service/
│   ├── order-service/
│   ├── product-service/
│   └── <service>/              # Template cho service mới
│       ├── src/
│       │   ├── main.rs
│       │   ├── config.rs
│       │   ├── domain/
│       │   ├── application/
│       │   │   ├── ports/
│       │   │   └── use_cases/
│       │   ├── adapters/
│       │   │   ├── http/
│       │   │   ├── persistence/
│       │   │   ├── security/
│       │   │   └── integrations/
│       │   └── middleware/
│       ├── tests/
│       ├── migrations/
│       ├── Cargo.toml
│       ├── Cargo.lock
│       └── Dockerfile
├── shared/                     # Chỉ contract/cross-cutting thật
│   ├── src/
│   │   ├── lib.rs
│   │   ├── error/
│   │   ├── http/
│   │   └── logging/
│   └── Cargo.toml
├── frontend/                   # ReactJS (Vite)
│   ├── public/
│   ├── src/
│   │   ├── main.tsx
│   │   ├── app/
│   │   ├── api/
│   │   ├── features/           # auth, users, orders...
│   │   ├── hooks/
│   │   ├── types/
│   │   └── shared/
│   ├── index.html
│   ├── package.json
│   ├── package-lock.json
│   ├── tsconfig.json
│   ├── vite.config.ts
│   ├── tailwind.config.js
│   └── eslint.config.js
├── infra/
│   ├── docker-compose.yml
│   ├── postgres/
│   ├── nginx/
│   ├── redis/
│   ├── observability/          # Prometheus/Grafana/Loki/OTel
│   └── scripts/                # backup/restore, certificate
├── security/
│   ├── policies/
│   ├── threat-models/
│   ├── asvs/
│   ├── checklists/
│   ├── sbom/
│   ├── ci/
│   ├── secrets-policy.md
│   └── cors-config.toml
├── api/                        # OpenAPI/contract nếu không sinh theo service
├── docs/                       # architecture, ADR, runbook
├── .dockerignore
├── .editorconfig
├── .github/
│   └── workflows/
│       └── ci.yml
├── .gitignore
├── .env.example
├── Makefile
└── README.md
```

Mỗi service trong `services/` dùng cùng cấu trúc template `<service>`; `<service>` là template minh hoạ, không tạo thư mục thật. Tên, logic nghiệp vụ và service-specific có thể khác, còn phân lớp và file cơ bản giữ nguyên. `gateway` và `shared` là crate riêng, không lồng vào `services/`.

### Hợp đồng & kiểu dữ liệu chia sẻ FE↔BE

- Hợp đồng OpenAPI (3.0) của từng service lưu tại `api/<service>/openapi.yaml` (hoặc `api/<service>/openapi.json`), versioned cùng mã, không bị `.gitignore`.
- Backend tự validate đối với OpenAPI của mình (utoipa/axum-extra hoặc equivalente); không viết kiểu thủ công trùng với hợp đồng.
- Frontend sinh kiểu TypeScript từ OpenAPI bằng `openapi-typescript` / `orax` (chọn một và nhất quán), xuất vào `frontend/src/types/generated/` (không chỉnh tay); các wrapper API gọi trực tiếp kiểu sinh ra.
- Lưu ý: `VITE_*` chỉ cho giá trị public runtime; kiểu dữ liệu contract không env.
- Contract test giữa gateway/client và từng service chạy trong CI (khớp status code, schema, headers bắt buộc); thay đổi breaking chặn merge trừ khi có version mới + grace period.
- JSON key `camelCase`, thời gian ISO 8601 UTC, tiền tệ `string` decimal + mã tiền tệ, ID UUID — nhất quán theo `api-contract-design`.

### Cấu trúc chi tiết `frontend/src/features/<domain>/`

Mỗi domain (auth, users, orders, products...) tự chứa:

```
features/<domain>/
  api.ts             # gọi gateway, trả về kiểu sinh từ OpenAPI, không gọi axios trực tiếp
  hooks.ts           # TanStack Query hooks (useUsers, useCreateOrder...), invalidation, retry
  components/        # componentUI/domain-specific,PascalCase file
  store.ts           # Zustand/RTK chỉ cho state giao diện (không duplicate server state)
  types.ts           # kiểu cục bộ nếu cần, re-export từ generated khi có thể
  validation.ts      # Zod schemas cho form (React Hook Form + Zod)
  index.ts           # public API của feature (export hooks, component, types)
```

Quy tắc: component chỉ render + gọi hook; hook gọi `api.ts`; `api.ts` gọi wrapper client có interceptor (token, 401 refresh/logout, timeout, normalize lỗi). Không business logic trong component.

Dependency rule: `domain` không import framework/DB; `application` chỉ định nghĩa use case/port; `adapters` implement port và được composition root inject; `main.rs`/composition root wire adapter -> use case -> port. Handler chỉ parse/validate/gọi use case/trả response; không business logic trong handler.

Quy ước tách code: DTO ở `adapters/http/dto`; entity/value object ở `domain`; port ở `application/ports`; implementation ở `adapters/*`. Không SQL trong `domain`; không rule nghiệp vụ trong `adapters/http`; không dùng `shared` cho DTO/rule riêng của một service.

Cargo: nếu dùng Cargo workspace, một `Cargo.lock` ở root và commit; service/library không cần lock riêng. Nếu polyrepo, mỗi binary/service commit `Cargo.lock`; library không bắt buộc. `package-lock.json` commit cho frontend.

File/module Rust: `snake_case`; ưu tiên `foo.rs` thay `foo/mod.rs` khi không cần nhiều con, chọn một và nhất quán. Enum variant/error variant: `PascalCase`. Test function: `snake_case` mô tả hành vi (`rejects_expired_token`).

## Tiêu chuẩn bảo mật (bắt buộc)

Toàn bộ kiểm soát bảo mật (OWASP Top 10:2025, ASVS 5.0.0, mã hóa, authz, secret, supply chain…) nằm tại `.kilo/skills/security-best-practices/SKILL.md`. Mức ASVS mặc định: L1 baseline, L2 cho app đăng nhập/dữ liệu cá nhân/ghi dịch vụ, L3 cho high-assurance. Không lặp lại nội dung bảo mật ở skill này.

Lưu artifact: threat model -> `security/threat-models/`; ASVS checklist -> `security/asvs/`, `security/checklists/`; SBOM -> `security/sbom/`; CI gate -> `security/ci/`; chính sách -> `security/policies/`.

## Quy tắc chỉ số mã nguồn (code metrics)

### Định nghĩa

| Chỉ số | Ý nghĩa |
|--------|---------|
| LOC | Tổng dòng mã nguồn (code + comment + trống) |
| NCLOC | Dòng mã không phải comment/trống |
| CC | Cyclomatic Complexity (if/else/loop/match) |
| DC | Depth of Coupling |
| MCD | Maximum Class/Module Depth |
| CBO | Coupling Between Objects (module/class/component) |
| DEP | Dependencies trực tiếp |
| GM | God Method/Module |

### Cách đo và hành động

- Đo trên working tree, loại `target/`, `node_modules/`, generated code, vendor, fixture/mock không phải source. Tests/config có thể báo riêng, không trộn vào ngưỡng source.
- Công cụ: `cloc`/`scc`/`tokei` cho LOC/NCLOC; `lizard` hoặc ESLint `complexity`/`max-lines` cho CC/dòng; `dependency-cruiser`/`madge`/`cargo udeps`/dependency graph cho DC/CBO/DEP; `cargo public-api`/module graph cho crate; GM bằng dòng hàm/module.
- Không dùng một tool cho tất cả; ghi tool + config vào CI/PR để kết quả tái lập.
- Code cũ dùng baseline/ratchet: chỉ gate change mới (stricter) hoặc theo dòng chảy thay vì chặn toàn repo. Không cắt thủ công để lừa ngưỡng.
- `warn` = review/plan; `hard` = block merge/CI nếu không có exception được approve + issue theo dõi.
- Coverage không thay thế metrics; đặt ngưỡng theo rủi ro/module, không chỉ line.

### Ngưỡng (warn / hard)

| Chỉ số | Backend | Frontend | Ghi chú |
|--------|--------|---------|---------|
| LOC/file | 200 / 300 | 250 / 350 | Tất cả file nguồn |
| NCLOC/file | 150 / 250 | 200 / 300 | Loại trừ comment + trống |
| CC/hàm | 8 / 12 | 8 / 12 | Phức tạp chu kỳ; `match`/handler tính theo tool |
| DC/module | 4 / 6 | 4 / 6 | Độ sâu phụ thuộc |
| MCD | 3 / 5 | 3 / 5 | Độ sâu class/module |
| CBO/class/module/component | 9 / 12 | 9 / 12 | Số entity/module/component tham chiếu |
| DEP/crate/package | 15 / 25 | 20 / 40 | Dependency trực tiếp |
| GM/hàm | 50 / 80 dòng | 60 / 100 dòng | Hàm/component quá lớn cần tách |

### Quy tắc

- Đếm NCLOC loại trừ dòng trống và comment; refactor theo nghĩa học, không cắt thủ công để lừa ngưỡng.
- Hàm vượt `CC hard` phải tách; module/class/component vượt `CBO hard` phải tách/port/interface-trait.
- Không cho phép dependency vòng giữa service hoặc giữa layer.
- Công cụ kiểm tra: `cargo fmt --check`, `cargo clippy`, `tsc --noEmit`, ESLint (`max-lines`, `complexity`), Prettier, Vitest; metrics như trên chạy riêng và báo cáo rõ.

## Quy tắc code Rust

- `axum` mặc định hoặc `actix-web`; `sqlx` (không raw SQL ghép chuỗi); `tokio`; `tracing`; `tower`/`tower-http`.
- Tách: `domain` (entity/rule/error), `application` (use case + port), `adapters/*`, `middleware`.
- `tracing` thay vì `println!`; lỗi trả `Result<T, AppError>`; dùng `thiserror` cho domain/app và `anyhow` cho main/context khi cần.
- Config typed (figment/config-rs/env) và validate ở startup; secret lấy từ secret manager ở runtime, env chỉ local/dev/overrides; không secret trong image/log.
- Không business logic trong handler; không SQL động; repository không trả DTO kèm HTTP.
- DB: `PgPool` có min/max/acquire/idle timeout; migration chạy job/step riêng, không migrate mỗi lần boot; expand-contract cho zero-downtime; test up/down.
- Async: không blocking trong async; `spawn_blocking` khi cần; request body/concurrency/timeout limit; graceful shutdown.
- Health/readiness/liveness, metrics/traces/OTel, correlation ID; timeout/retry/circuit breaker cho outbound.
- Testing: unit/integration (`sqlx::test`/testcontainers), `proptest`, `mockall`; contract với gateway/client; test failure path.
- Service client: `reqwest`/hyper với timeout, retry backoff+jitter, circuit breaker, idempotency; gRPC/tonic nếu cần (deadline, mTLS, error mapping).
- Dependency: `Cargo.lock`, `cargo-audit`/`cargo-deny`, pin MSRV/edition, minimal dependency, review `unsafe`.
- Docker: multi-stage, non-root, read-only rootfs, healthcheck, không secret trong image.

### SOLID & Design Pattern (backend)

| Nguyên tắc | Quy định |
|-----------|----------|
| SRP | Handler chỉ parse/validate/gọi use case/trả response; repository chỉ SQL/mapping. |
| OCP | Thêm feature bằng trait + adapter và sửa composition root; không sửa luồng cũ. |
| LSP | Implementation cùng trait phải thay thế được, cùng contract/error. |
| ISP | Trait nhỏ theo consumer (`TokenIssuer`, `UserRepository`...); không trait khổng lồ. |
| DIP | Use case phụ thuộc trait định nghĩa theo nghiệp vụ; infrastructure là adapter. |

Pattern khuyến nghị: Repository, Dependency Injection/Composition Root, Use Case, Strategy, Adapter, Factory, Facade, Middleware/Filter, Domain Event + Outbox, Circuit Breaker/Retry/Timeout.

### Quy tắc đặt tên Rust

| Item | Quy tắc | Ví dụ |
|------|---------|-------|
| File, module | `snake_case` | `user_handler.rs` |
| Struct, Enum, Trait, Type | `PascalCase` | `UserDto`, `AuthError` |
| Enum variant, error variant | `PascalCase` | `InvalidCredentials` |
| Function, method, variable | `snake_case` | `create_user` |
| Test function | `snake_case` mô tả hành vi | `rejects_expired_token` |
| Constant, static | `SCREAMING_SNAKE_CASE` | `MAX_PASSWORD_LENGTH` |
| Crate name, feature flag | `kebab-case` | `auth-service` |
| Route path | `kebab-case` | `/api/v1/auth/login` |

## Quy tắc code ReactJS

- Vite, TypeScript, Tailwind; React stable hiện hành, khóa version. Routing: React Router hoặc TanStack Router (chọn một và nhất quán).
- Server state: TanStack Query (cache/invalidation/retry); client UI state: Zustand hoặc Redux Toolkit; không duplicate dữ liệu server vào store nếu không cần.
- Gọi API qua axios/fetch wrapper có interceptor: gắn token, xử lý 401 refresh/logout, timeout, normalize error, retry có idempotency. Component không gọi axios trực tiếp.
- Tách lớp: `api/client.ts`, `features/*/api.ts`, `hooks/useX`, component (render), `features/*/store.ts`. Validate form trước khi gửi (React Hook Form + Zod); server luôn validate lại.
- UX: có loading/empty/error/retry; error boundary; xử lý trạng thái bất đồng; không nuốt lỗi im lặng.
- Bảo mật: ưu tiên BFF/HttpOnly/Secure/SameSite cookie qua gateway; nếu token ở memory thì refresh rotation + reuse detection, không lưu refresh token trong `localStorage`; CSP; không `dangerouslySetInnerHTML`; sanitize allowlist; CSRF nếu cookie auth.
- Testing: Vitest + React Testing Library + MSW cho unit/integration; Playwright cho E2E luồng quan trọng; axe/a11y; coverage theo rủi ro.
- A11y: semantic HTML, label, keyboard, focus, ARIA chỉ khi cần, contrast; mục tiêu WCAG 2.2 AA.
- Performance: code splitting/lazy, bundle analyzer, tối ưu ảnh, tránh memo vô căn cứ; production source map không public.
- i18n: nếu đa ngôn ngữ dùng i18n library, không hard-code text; locale cho date/number/currency. Cấu trúc const/i18n xem skill `frontend`.
- Build/env: chỉ `VITE_*` là public; không secret; validate env theo mode; source map/artifact theo môi trường.

### Quy tắc đặt tên ReactJS/TypeScript

| Item | Quy tắc | Ví dụ |
|------|---------|-------|
| Component file | `PascalCase` | `UserProfile.tsx` |
| Hook file/name | `useX.ts` / `useX` | `useAuth.ts` / `useAuth` |
| Utility/store file | `kebab-case` | `user-api.ts`, `auth-store.ts` |
| Test file | cùng tên + `.test.tsx`/`.test.ts` | `UserProfile.test.tsx`, `useAuth.test.ts` |
| Folder | `kebab-case` | `user-profile` |
| Type, Interface, Enum | `PascalCase` | `UserResponse` |
| Variable, function | `camelCase` | `userName` |
| Module-level constant | `UPPER_SNAKE_CASE` | `MAX_PAGE_SIZE` |
| CSS custom class | `kebab-case`; Tailwind utilities không đặt tên | `.btn-primary` |
| Environment variable | `UPPER_SNAKE_CASE`, `VITE_` cho client | `VITE_API_BASE_URL` |

### JSON API

Quy tắc định dạng JSON (camelCase, ISO 8601 UTC, tiền tệ, phân trang, lỗi RFC 7807, versioning, idempotency) xem chi tiết tại `.kilo/skills/api-contract-design/SKILL.md`. Không lặp lại nội dung hợp đồng API ở skill này.

## PostgreSQL

Quy tắc đặt tên bảng/cột/index, migration versioned, connection pool, backup/PITR xem `.kilo/skills/data-migration-postgres/SKILL.md`; tối ưu truy vấn, `EXPLAIN ANALYZE`, index xem `.kilo/skills/data-analysis-evaluation-sql/SKILL.md`. Quy tắc bảo mật DB (role least privilege, RLS, TLS, encryption) xem `security-best-practices`. Không lặp lại nội dung database ở skill này.

## Môi trường chạy local

```bash
# Ví dụ: một lệnh khởi động infra + migrate/seed + services (điều chỉnh theo Makefile)
make up

# Hoặc thủ công
docker compose -f infra/docker-compose.yml up -d
cd services/auth-service && cargo sqlx migrate run && cargo run
cd frontend && npm ci && npm run dev
```

Dùng profile/compose cho local vs test; testcontainers/test DB riêng cho integration; seed/deterministic fixture; hot reload cho frontend/Rust nếu có; env per service; frontend proxy qua gateway để test CORS/cookie. Trên Windows, ưu tiên Docker Desktop/WSL2 và giữ đường dẫn không space/ký tự đặc biệt nếu toolchain cần.

## Lần thực thi

0. Chốt use case/boundary, ASVS level, data classification, authz model, secret/key management, API contract/error/pagination/idempotency, observability/health, rollout/backup trước khi code.
1. Tạo cấu trúc/workspace, `.gitignore`, `.env.example`, CI lint/format/typecheck; khóa dependency.
2. Khai báo dependencies + SBOM + CI scan (SAST/SCA/secret/image); config typed/validate; migration versioned; sinh kiểu TypeScript từ OpenAPI cho frontend (`openapi-typescript`/`orax`) và đưa vào CI.
3. Viết migrations PostgreSQL cho từng service; tạo role/DB least privilege; seed/deterministic data.
4. Triển khai `auth-service` trước (đăng ký/đăng nhập/Argon2id/JWT/refresh rotation/MFA nếu cần) kèm test authz negative.
5. Triển khai gateway và các service business kèm authz/rate limit/headers/audit; contract test gateway/client; service-to-service auth; chạy contract test giữa OpenAPI của service và types sinh cho frontend.
6. Triển khai frontend kết nối qua gateway (BFF/cookie an toàn, CSP, validation, error/loading/empty, a11y, không secret client).
7. Bổ sung health/readiness/liveness, metrics/traces/logs, graceful shutdown, timeout/circuit breaker; chạy load test.
8. Chạy `docker compose` E2E; security scan/DAST/TLS/headers; backup/restore và PITR/DR nếu áp dụng; test rollback.
9. Ghi docs/ADR/runbook, deployment/rollback plan, dependency update/SBOM; rà DoD.

## Checklist áp dụng

Danh sách Definition of done trước khi coi là hoàn thành:

- [ ] Cấu trúc/template, dependency rule, quy ước tên file/route/DB, Cargo.lock/workspace và CI lint/format/typecheck được tuân theo.
- [ ] Authz server-side + default deny + test negative (IDOR/tenant/role); refresh rotation/MFA nếu cần; secret không nằm trong repo/client; rotation/incident runbook.
- [ ] API contract/OpenAPI, versioning/error/pagination/idempotency; contract test gateway/client; E2E qua gateway; kiểu TypeScript sinh từ OpenAPI và chạy trong CI; contract test FE↔BE pass.
- [ ] Testing: unit/integration/contract/E2E/perf/security/migration; CI gate fail đúng; SBOM/lockfile, signing nếu áp dụng; coverage theo rủi ro.
- [ ] Data: migration up/down/expand-contract, role least privilege, backup/PITR restore test, RLS/tenant nếu multi-tenant, index/performance check.
- [ ] Observability: health/readiness/liveness, metrics/traces/logs/correlation, alerting, graceful shutdown, load test.
- [ ] Frontend: error/loading/empty, a11y, testing, performance, i18n nếu cần; không secret/CSP/headers đúng.
- [ ] Deploy/rollback/resource limits/DR, docs/runbook/ADR, threat model/ASVS + đánh giá N/A (lý do + compensating control) được lưu.

## Anti-patterns

- Tách microservice cho CRUD/monolith chưa có lý do; shared database hoặc shared business logic giữa service.
- Sync chatty call cho mọi hỏi nhỏ; thiếu timeout/retry/circuit breaker, hoặc retry không idempotent.
- Sinh TypeScript/OpenAPI rồi sửa tay; bỏ contract test; contract lệch giữa FE và service.
- Dùng H2/DB mock cho test migration/dialect; không test up/down migration; `ddl-auto=update` production.
- Secret trong repo/image/bundle; role DB quá rộng; bỏ authz negative/IDOR/tenant test.
- Không observability/load test; chỉ alarm khi service chết; cardinality cao (user_id/request_id).
- Giữ service/hệ thống cũ không cleanup; drift và hai nguồn logic.
- Trộn framework/ngôn ngữ/build tool, nhiều lockfile, không khóa version.

## Mẫu nhanh

```rust
// gateway/src/routes/orders.rs
use axum::{extract::Json, http::StatusCode};
use serde::{Deserialize, Serialize};
use uuid::Uuid;

#[derive(Deserialize)]
pub struct CreateOrder {
    pub product_id: Uuid,
    pub quantity: u32,
}

#[derive(Serialize)]
pub struct OrderResponse {
    pub id: Uuid,
    pub status: String,
}

pub async fn create_order(Json(payload): Json<CreateOrder>) -> Result<Json<OrderResponse>, StatusCode> {
    if payload.quantity == 0 {
        return Err(StatusCode::UNPROCESSABLE_ENTITY);
    }

    // Route chỉ parse/validate/gọi use case/trả response; business logic ở application layer.
    let id = Uuid::new_v4();
    Ok(Json(OrderResponse {
        id,
        status: "PENDING".to_owned(),
    }))
}
```

Contract OpenAPI là source of truth; contract test FE↔BE phải chạy trong CI.

## Lưu ý / Ghi chú

- Chi tiết bảo mật xem `.kilo/skills/security-best-practices/SKILL.md`; API hợp đồng xem `api-contract-design`; PostgreSQL migration/xem `data-migration-postgres`; tối ưu SQL xem `data-analysis-evaluation-sql`; observability xem `monitoring-observability`; CI/CD xem `cicd-devops`; testing xem `testing-qa`; i18n xem `frontend`.
- Ghi last reviewed/owner/version; rà lại khi framework/toolchain/OWASP/ASVS/hạ tầng thay đổi.
- Không copy config từ tutorial khi môi trường khác; test CSP/headers/upload/TLS/rollback trong staging.
- Thuật ngữ dùng trong skill: ASVS (Application Security Verification Standard), SBOM (Software Bill of Materials), SCA/SAST/DAST (phân tích phụ thuộc/mã/DAST), OTel (OpenTelemetry), RLS (Row Level Security), DR/PITR (disaster recovery/point-in-time recovery), SLO, DLQ (dead-letter queue), saga/outbox, idempotency.

## Tham chiếu

- Skill liên quan: `microservice-java-spring-boot`, `migration-react-rust-to-angular-spring`, `messaging-event-driven`, `performance-tuning`, `security-best-practices`, `api-contract-design`, `data-migration-postgres`, `data-analysis-evaluation-sql`, `testing-qa`, `cicd-devops`, `monitoring-observability`, `frontend`, `website-design`, `git-workflow`.
- Tiêu chuẩn ngoại bộ: OWASP ASVS 5.0.0, OpenAPI 3.0/3.1, RFC 7807, WCAG 2.2 AA, tài liệu chính thức Rust/Axum/React/TypeScript/PostgreSQL.
