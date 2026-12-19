# Skill: Microservice ReactJS + Rust + PostgreSQL

## Khi nào dùng / không dùng

Dùng khi thiết kế, tạo, review hoặc vận hành hệ thống microservice ReactJS (Vite + TypeScript) + Rust (Axum; Actix-web nếu cần) + PostgreSQL, có API Gateway và cần cấu trúc thư mục, quy tắc code, bảo mật, testing, triển khai.

Không mặc định tách microservice cho CRUD nhỏ/monolith. Bắt đầu modular monolith khi team nhỏ, deploy chung, dữ liệu gắn chặt; tách service khi có lý do rõ: domain/boundary riêng, ownership/deploy độc lập, scaling khác biệt, phụ thuộc team. Tránh shared database, shared business logic, chatty sync calls.

Giả định: monorepo hoặc polyrepo; SPA React (không SSR mặc định); PostgreSQL mỗi service một schema/db; gateway là điểm vào ngoài TLS. Nếu cần SSR/GraphQL/real-time, ghi rõ ngoại lệ và đánh giá lại.

Chi tiết bảo mật theo `.kilo/skills/security-best-practices/SKILL.md`; file này giữ cấu trúc stack, quy tắc code, metrics, checklist triển khai. Khi xung đột: security skill thắng cho control; file này thắng cho layout/naming stack.

## Nguyên tắc và mặc định

- Boundary theo business capability/bounded context; mỗi service owns data của mình; không cross-service DB join; đồng bộ qua API, bất đồng qua event khi cần decoupling.
- Consistency đa service: saga/outbox cho transaction; idempotency cho mutation; tránh 2PC mặc định; xử lý duplicate/out-of-order.
- Mặc định:
  - Rust: Axum + Tokio + sqlx + tracing + tower/tower-http; Actix-web chỉ khi team/đặc thù cần.
  - DB: PostgreSQL, migration versioned (sqlx-cli/refinery), pool riêng từng service.
  - Frontend: Vite + TS + Tailwind; React stable hiện hành (khóa version); TanStack Query cho server state, Zustand/RTK cho client UI state; React Hook Form + Zod.
  - Gateway: Rust Axum nếu cần logic/routing chi tiết; NGINX/Envoy nếu chỉ TLS/routing/rate limit. Một điểm vào, không lộ service trực tiếp.
  - Cache/queue: Redis cho rate limit/session/cache khi cần; broker (NATS/RabbitMQ/Kafka) khi cần event/async; không thêm nếu chưa cần.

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

Ánh xạ đầy đủ theo OWASP Top 10:2025 và ASVS 5.0.0 nằm ở `.kilo/skills/security-best-practices/SKILL.md`. Mức ASVS mặc định: L1 baseline, L2 cho app đăng nhập/dữ liệu cá nhân/ghi dịch vụ, L3 cho high-assurance.

| Yêu cầu | Công cụ/Crate | Vị trí |
|---------|--------------|--------|
| ASVS 5.0.0 + Top 10:2025 | CSV/JSON chính thức, checklist | Toàn hệ thống |
| Hash mật khẩu | `argon2` (Argon2id) | adapters/security |
| JWT signing/verify | `jsonwebtoken` (allowlist alg, `exp`/`nbf`/`iss`/`aud`/`sub`, `kid`) | adapters/security, gateway middleware |
| Refresh token rotation/revocation | Token opaque + Redis/DB hash + reuse detection | auth-service |
| MFA/brute force | TOTP/WebAuthn + `tower-governor`/Redis | auth-service/Gateway |
| CSRF (cookie auth) | SameSite + CSRF token/double-submit | Gateway/auth |
| OAuth2/OIDC (tuỳ chọn) | `oauth2` + PKCE; client credentials cho service-to-service | adapters/security |
| SQL injection | `sqlx` (prepared statements/bind) | adapters/persistence |
| Input validation | `validator` + `serde` | adapters/http |
| CORS giới hạn origin | `tower-http` cors (không `*` với credentials) | Gateway + services |
| Rate limiting | `tower-governor` / Redis, theo IP/route/account/tenant | Gateway |
| Security headers/CSP | Nginx/CDN + `tower-http` | Gateway/frontend |
| TLS/HTTPS | Nginx (TLS 1.2+, 1.3 ưu tiên), cert/rotate | infra/nginx |
| Secret management/rotation | Vault/Docker secrets/cloud secret manager + rotation runbook | infra/all |
| Audit/trace/alert logging | `tracing` + `opentelemetry`, redaction, audit event, correlation ID | Mọi service |
| Error handling generic | `AppError` mapping, không lộ stack/path | adapters/http |
| Service-to-service authn/authz | mTLS hoặc JWT scope/audience; gateway inject identity qua mTLS; không tin header client | Gateway/services |
| Tenant/RLS | tenant ID server-side, RLS/schema separation, test IDOR/tenant | services/DB |
| Upload/SSRF/webhook | size/type/MIME, storage ngoài webroot, AV, egress allowlist, block private/metadata, webhook signature/replay | integrations/gateway |
| Supply chain/SBOM/scan | `cargo-audit`/`cargo-deny`, `npm audit`, Trivy, gitleaks, SBOM | CI/CD |
| Container hardening | Non-root, read-only, drop caps, scan | Dockerfile/infra |
| Secret rotation/incident | Rotation runbook, break-glass, incident response, forensic log | infra/security |

### Ánh xạ bắt buộc theo Top 10:2025

- **A01 Broken Access Control:** authz server-side theo resource + action, default deny; test IDOR/tenant/role; CORS không phải authz; SSRF allowlist và chặn private/metadata; chặn internal admin endpoint.
- **A02 Security Misconfiguration:** hardening, tắt debug/defaults/directory listing, security headers, CORS explicit allowlist, TLS, cloud IAM least privilege, admin bảo vệ (VPN/MFA), config as code, scan image/config.
- **A03 Software Supply Chain Failures:** dependency pin/lockfile/SBOM/scan + CI least privilege, private registry/proxy, checksum/provenance, signed artifact, build isolation.
- **A04 Cryptographic Failures:** Argon2id/AEAD/secret manager + TLS, không ECB/hash yếu, encrypt PII at rest/backups, constant-time compare, không crypto trong client.
- **A05 Injection:** parameterized SQL/CSP/tránh `dangerouslySetInnerHTML`, output encoding, DOMPurify allowlist, escape shell/header, tắt XXE/external entity, không deserialize untrusted theo native format.
- **A06 Insecure Design:** threat model + idempotency/anti-automation, abuse cases, upload limit, business logic abuse, privacy/minimization.
- **A07 Authentication Failures:** session rotation/PKCE/refresh rotation, MFA, brute force backoff có đạo đức, reset token single-use/hashed/short TTL, credential stuffing detection.
- **A08 Software or Data Integrity Failures:** signed artifact/trusted build, CI/CD integrity, immutable infra, không load code không tin, verify update.
- **A09 Security Logging and Alerting Failures:** audit/redaction không log secret/PII, retention, tamper-evident, alert/responder.
- **A10 Mishandling of Exceptional Conditions:** fail closed/timeout/circuit breaker/error generic, test failure path, không fail open.

Lưu artifact: threat model -> `security/threat-models/`; mapping/checklist ASVS -> `security/asvs/`, `security/checklists/`; SBOM -> `security/sbom/`; cấu hình CI gate -> `security/ci/`; chính sách CORS/rate limit/password/secret rotation -> `security/policies/`.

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
- i18n: nếu đa ngôn ngữ dùng i18n library, không hard-code text; locale cho date/number/currency.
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

- Key JSON: `camelCase`; query parameter cũng `camelCase` cho nhất quán (nếu team đã dùng snake_case toàn hệ thống thì giữ, không trộn).
- Thời gian: ISO 8601 UTC (`...Z` hoặc offset rõ); ID: UUID/string ổn định; money: string decimal + currency; enum: string ổn định, không đổi nghĩa.
- Null vs omitted: ghi rõ schema; pagination envelope hoặc header theo convention; sorting/filtering/idempotency key có định nghĩa.
- Lỗi: format thống nhất (khuyến nghị RFC 7807 `application/problem+json`), không lộ chi tiết nội bộ; có correlation ID.
- Version: `/v1` hoặc header theo policy; deprecation có thời hạn; content-type/charset đúng.

## PostgreSQL

| Item | Quy tắc | Ví dụ |
|------|---------|-------|
| Table | `snake_case`, số ít | `users`, `orders` |
| Column | `snake_case` | `user_id`, `created_at` |
| Primary key | `pk_<table>` | `pk_users_id` |
| Foreign key | `fk_<child>_<parent>` | `fk_orders_users` |
| Unique | `uq_<table>_<columns>` | `uq_users_email` |
| Check | `ck_<table>_<rule>` | `ck_users_age_range` |
| Index | `idx_<table>_<columns>`; composite theo thứ tự dùng; partial thêm `_partial` | `idx_users_email_verified` |
| Migration file | `<timestamp>_<description>.sql` | `20260101000001_create_users.sql` |

- Kiểu dữ liệu: `timestamptz` cho thời gian (UTC); `numeric` cho money + currency; `uuid` cho public ID; `text` + check cho chuỗi dài; `jsonb` có kiểm soát, không thay thế schema; enum type vs lookup table chọn theo dùng đổi/yêu cầu kiểm soát.
- Audit/soft delete: `created_at`, `updated_at`, `deleted_at` (nếu dùng); soft delete cần policy/index và query consistency; không dùng timestamp của client làm nguồn sự thật.
- Migration: versioned, review lock/backward compatibility, expand-contract cho zero-downtime; không destructive trong cùng deploy với code cũ; test up/down; chạy riêng khỏi app boot.
- DB/security: role/DB riêng theo service, không superuser, GRANT tối thiểu, schema riêng; TLS tới DB; RLS/tenant isolation nếu multi-tenant; backup mã hóa + PITR, test restore định kỳ.
- Performance: index theo truy vấn thật, composite/partial phù hợp, `EXPLAIN`, tránh N+1, connection pool giới hạn, monitor/vacuum/analyze, isolation/deadlock có retry.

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

## Definition of done

- [ ] Cấu trúc/template, dependency rule, quy ước tên file/route/DB, Cargo.lock/workspace và CI lint/format/typecheck được tuân theo.
- [ ] Authz server-side + default deny + test negative (IDOR/tenant/role); refresh rotation/MFA nếu cần; secret không nằm trong repo/client; rotation/incident runbook.
- [ ] API contract/OpenAPI, versioning/error/pagination/idempotency; contract test gateway/client; E2E qua gateway; kiểu TypeScript sinh từ OpenAPI và chạy trong CI; contract test FE↔BE pass.
- [ ] Testing: unit/integration/contract/E2E/perf/security/migration; CI gate fail đúng; SBOM/lockfile, signing nếu áp dụng; coverage theo rủi ro.
- [ ] Data: migration up/down/expand-contract, role least privilege, backup/PITR restore test, RLS/tenant nếu multi-tenant, index/performance check.
- [ ] Observability: health/readiness/liveness, metrics/traces/logs/correlation, alerting, graceful shutdown, load test.
- [ ] Frontend: error/loading/empty, a11y, testing, performance, i18n nếu cần; không secret/CSP/headers đúng.
- [ ] Deploy/rollback/resource limits/DR, docs/runbook/ADR, threat model/ASVS + đánh giá N/A (lý do + compensating control) được lưu.

## Bảo trì

- Ghi last reviewed/owner/version; rà lại khi framework/toolchain/OWASP/ASVS/hạ tầng thay đổi.
- Không copy config từ tutorial khi môi trường khác; test CSP/headers/upload/TLS/rollback trong staging.
- Thuật ngữ dùng trong skill: ASVS (Application Security Verification Standard), SBOM (Software Bill of Materials), SCA/SAST/DAST (phân tích phụ thuộc/mã/DAST), OTel (OpenTelemetry), RLS (Row Level Security), DR/PITR (disaster recovery/point-in-time recovery), SLO, DLQ (dead-letter queue), saga/outbox, idempotency.
