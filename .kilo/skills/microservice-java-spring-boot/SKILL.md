# Skill: Microservice Java Spring Boot

## Thông tin skill

| Trường | Giá trị |
|--------|---------|
| ID | `microservice-java-spring-boot` |
| Phiên bản | `1.0.0` |
| Trạng thái | `stable` |
| Danh mục | `architecture` |
| Áp dụng cho | `fullstack`, `backend`, `infra` |
| Lần review cuối | `2026-12-19` |
| Chủ sở hữu | `—` |

## Khi nào dùng

- Thiết kế, tạo, review hoặc vận hành hệ thống microservice Java (Spring Boot 3.x/4.x, Java 21 LTS) có API Gateway, service discovery, config server và nhiều service độc lập.
- Cần cấu trúc thư mục, quy tắc code, bảo mật, testing, observability và CI/CD cho từng service.
- Mỗi service sở hữu database riêng, giao tiếp qua API (sync) và event (async khi cần decoupling).

## Khi KHÔNG dùng

- Chỉ cần monolith Spring Boot hoặc modular monolith: dùng skill `backend` hoặc skill tương ứng, không tách microservice không cần thiết.
- CRUD nhỏ, team nhỏ, deploy chung, dữ liệu gắn chặt: bắt đầu modular monolith, tách service sau khi có lý do rõ (domain boundary riêng, deploy/scaling khác biệt, ownership team khác).
- Cần SSR/GraphQL/real-time mặc định: ghi rõ ngoại lệ và đánh giá lại.

## Mục tiêu

Xây dựng hệ thống microservice Java Spring Boot có boundary rõ ràng, mỗi service owns data, giao tiếp qua contract OpenAPI, bảo mật theo ASVS, observability đầy đủ, có thể deploy/rollback độc lập và liên mạch với skill bảo mật, contract, data migration, testing, CI/CD, observability.

## Nguyên tắc cốt lõi

1. **Boundary theo business capability/bounded context:** mỗi service owns data của mình; không cross-service DB join; đồng bộ qua API, bất đồng qua event khi cần decoupling.
2. **Consistency đa service:** saga/outbox cho transaction phân tán; idempotency cho mutation; tránh 2PC mặc định; xử lý duplicate/out-of-order.
3. **Contract-first:** OpenAPI là source of truth cho từng service; breaking change cần version + grace period; sinh kiểu từ contract, không viết tay trùng.
4. **Deploy độc lập:** mỗi service có pipeline/Dockerfile riêng; gateway là điểm vào duy nhất TLS; không lộ service trực tiếp ra ngoài.
5. **Không over-engineering:** dùng Spring MVC (không ép WebFlux trừ khi có yêu cầu I/O real-time/high concurrency được đo); không tách microservice khi modular monolith đủ.

## Quy tắc chi tiết

Skill này tổ chức quy tắc theo từng lớp:
- Cấu trúc thư mục, quy tắc đặt tên, hợp đồng FE↔BE: `Cấu trúc thư mục chuẩn`, `Hợp đồng & kiểu dữ liệu chia sẻ FE↔BE`, `Cấu trúc chi tiết ...`, `Quy tắc đặt tên Java/Spring Boot`.
- Bảo mật: `Tiêu chuẩn bảo mật (bắt buộc)`.
- Metrics/code/SOLID/PostgreSQL/Frontend/local/thực thi: các section chuyên biệt ngay sau đây.
- Checklist hoàn thành: `Checklist áp dụng` (Definition of done); anti-patterns/mẫu/ghi chú/tham chiếu ở cuối.

## Cấu trúc thư mục chuẩn

```
platform/
├── gateway/                    # API Gateway (Spring Cloud Gateway)
│   ├── src/main/java/com/example/gateway/
│   │   ├── config/
│   │   ├── routes/
│   │   ├── filter/
│   │   └── security/
│   ├── src/test/java/...
│   ├── pom.xml hoặc build.gradle(.kts)
│   └── Dockerfile
├── config-server/              # Spring Cloud Config Server (nếu dùng)
│   ├── src/main/java/com/example/config/
│   ├── pom.xml hoặc build.gradle(.kts)
│   └── Dockerfile
├── discovery-server/           # Spring Cloud Netflix Eureka (hoặc Consul)
│   ├── src/main/java/com/example/discovery/
│   ├── pom.xml hoặc build.gradle(.kts)
│   └── Dockerfile
├── services/
│   ├── auth-service/           # Đăng ký, đăng nhập, JWT, OAuth2, refresh rotation
│   ├── user-service/
│   ├── order-service/
│   ├── product-service/
│   └── <service>/              # Template cho service mới (không tạo thật)
│       ├── src/main/java/com/example/<service>/
│       │   ├── config/
│       │   ├── security/
│       │   ├── common/           # ProblemDetail, pagination, mapper
│       │   └── <feature>/        # user, order...
│       │       ├── api/          # controller, request/response DTO
│       │       ├── domain/       # entity/value object/business rule
│       │       ├── application/  # use case/service/port
│       │       └── infrastructure/ # JPA/repository/external client
│       ├── src/main/resources/db/migration/
│       ├── src/test/java/...
│       ├── pom.xml hoặc build.gradle(.kts)
│       └── Dockerfile
├── shared/                     # Chỉ contract/cross-cutting thật (không business rule của service)
│   ├── src/main/java/com/example/shared/
│   │   ├── exception/
│       ├── dto/
│       └── logging/
│   ├── pom.xml hoặc build.gradle(.kts)
│   └── Dockerfile (nếu publish như lib)
├── frontend/                   # Angular (standalone, TypeScript)
│   ├── src/app/
│   │   ├── core/
│   │   ├── shared/
│   │   └── features/<domain>/
│   ├── angular.json, package.json, package-lock.json, tsconfig*.json
│   └── Dockerfile
├── api/                        # OpenAPI 3.0/3.1 của từng service: api/<service>/openapi.yaml
├── infra/                      # docker-compose, postgres, redis, observability, nginx
├── docs/                       # architecture, ADR, runbook
├── security/                   # threat model, ASVS, SBOM, CI scans
├── .github/workflows/
├── .dockerignore
├── .editorconfig
├── .env.example
├── Makefile
└── README.md
```

Mỗi service trong `services/` dùng cùng cấu trúc template `<service>`; tên, logic nghiệp vụ và service-specific có thể khác, phân lớp và file cơ bản giữ nguyên. `gateway`, `config-server`, `discovery-server` và `shared` là module riêng, không lồng vào `services/`.

### Hợp đồng & kiểu dữ liệu chia sẻ FE↔BE

- OpenAPI 3.0/3.1 của từng service lưu tại `api/<service>/openapi.yaml` (hoặc `.json`), versioned cùng mã, không bị `.gitignore`.
- Backend validate đối với OpenAPI của mình (Spring doc-openapi hoặc generator); không viết kiểu thủ công trùng với hợp đồng.
- Frontend sinh kiểu TypeScript từ OpenAPI (`openapi-typescript`/generator) vào thư mục generated, commit, không chỉnh tay.
- JSON: `camelCase`, ISO 8601 UTC, tiền tệ `string` decimal + mã tiền tệ, ID UUID — nhất quán theo `api-contract-design`.
- Contract test giữa gateway/client và từng service chạy trong CI (khớp status code, schema, headers bắt buộc); thay đổi breaking chặn merge trừ khi có version mới + grace period.
- ID: UUID; phân trang `limit/offset` hoặc `cursor` theo contract; lỗi RFC 7807 (`ProblemDetail`); idempotency key cho mutation; correlation ID xuyên gateway/service.

### Cấu trúc chi tiết `services/<service>/src/main/java/com/example/<service>/`

- `config/` — `@ConfigurationProperties`, security config, OpenAPI config, profile.
- `security/` — Spring Security filter chain, JWT validator, method security, `@PreAuthorize`.
- `common/` — `ProblemDetail` (RFC 7807), pagination, mapper, exception base.
- `<feature>/api/` — `@RestController`, `@RequestMapping`, request/response DTO, `@Valid`.
- `<feature>/domain/` — entity, value object, domain error, business rule (không import framework/DB).
- `<feature>/application/` — use case/service interface (port), business logic.
- `<feature>/infrastructure/` — JPA repository, external client, mapper impl.

Quy tắc phân lớp: `domain` không import framework/DB; `application` chỉ định nghĩa use case/port; `adapters` (infrastructure) implement port và composition root inject; controller chỉ parse/validate/gọi use case/trả response; không business logic trong controller.

Dependency rule: không dependency vòng giữa service hoặc giữa layer. `shared` chỉ chứa exception/DTO cơ bản/logging, không chứa business rule riêng của một service.

Build: chọn Maven hoặc Gradle, không trộn; commit wrapper; khóa dependency/BOM; mỗi service commit lockfile nếu polyrepo, root lock nếu monorepo workspace.

### Quy tắc đặt tên Java/Spring Boot

| Thành phần | Quy tắc | Ví dụ |
|------------|---------|-------|
| File | Khớp public class | `UserService.java` |
| Class/interface/type/enum | `PascalCase`, không prefix `I` | `UserService`, `UserRepository` |
| Package/folder | lowercase dot | `com.example.order.service` |
| Method/variable/field | `camelCase` | `createOrder` |
| Constant | `UPPER_SNAKE_CASE` | `MAX_PAGE_SIZE` |
| Route/URL | kebab-case | `/api/v1/orders` |
| Test | `*Test.java` | `UserServiceTest.java` |
| DTO | `*Request`/`*Response` | `CreateOrderRequest`, `OrderResponse` |
| Env/config | biến `UPPER_SNAKE_CASE`, `@ConfigurationProperties` camelCase | `SPRING_DATASOURCE_URL` |

## Tiêu chuẩn bảo mật (bắt buộc)

Toàn bộ kiểm soát bảo mật (OWASP Top 10:2025, ASVS 5.0.0, mã hóa, authz, secret, supply chain…) nằm tại `.kilo/skills/security-best-practices/SKILL.md`. Mức ASVS mặc định: L1 baseline, L2 cho app đăng nhập/dữ liệu cá nhân/ghi dịch vụ, L3 cho high-assurance. Không lặp lại nội dung bảo mật ở skill này.

- Auth: Spring Security 6; JWT RS256/ES256 hoặc opaque + introspection; validate `iss`/`aud`/`exp`/`nbf`; `@PreAuthorize`/method security; RBAC/ABAC; default deny.
- Nếu hash cũ là dạng yếu (MD5/SHA-1/bcrypt cost thấp): verify và rehash lên Argon2id khi login; không tạo lại hash yếu.
- Cookie: `HttpOnly`/`Secure`/`SameSite`, CSRF; CORS chỉ origin Angular qua gateway, không `*` kèm credentials; rate limit; audit.
- Gateway là điểm vào TLS duy nhất; không lộ service trực tiếp; service-to-service auth (mTLS hoặc token truyền qua header correlation).
- Không secret trong repo/image/log; lấy từ secret manager ở runtime; env chỉ local/dev/overrides.

Lưu artifact: threat model -> `security/threat-models/`; ASVS checklist -> `security/asvs/`, `security/checklists/`; SBOM -> `security/sbom/`; CI gate -> `security/ci/`; chính sách -> `security/policies/`.

## Quy tắc chỉ số mã nguồn (code metrics)

### Định nghĩa

| Chỉ số | Ý nghĩa |
|--------|---------|
| LOC | Tổng dòng mã nguồn (code + comment + trống) |
| NCLOC | Dòng mã không phải comment/trống |
| CC | Cyclomatic Complexity (if/else/loop/switch) |
| DC | Depth of Coupling |
| MCD | Maximum Class Depth |
| CBO | Coupling Between Objects |
| DEP | Dependencies trực tiếp |
| GM | God Method/Class |

### Cách đo và hành động

- Đo trên working tree, loại `target/`, `build/`, `node_modules/`, generated code, vendor, fixture/mock không phải source. Tests/config báo riêng, không trộn vào ngưỡng source.
- Công cụ: `cloc`/`scc` cho LOC/NCLOC; `lizard` cho CC; dependency graph cho DC/CBO/DEP; GM bằng dòng hàm/class.
- Không dùng một tool cho tất cả; ghi tool + config vào CI/PR để kết quả tái lập.
- Code cũ dùng baseline/ratchet: chỉ gate change mới (stricter). Không cắt thủ công để lừa ngưỡng.
- `warn` = review/plan; `hard` = block merge/CI nếu không có exception được approve + issue theo dõi.

### Ngưỡng (warn / hard)

| Chỉ số | Backend Java | Ghi chú |
|--------|-------------|---------|
| LOC/file | 200 / 300 | Tất cả file nguồn |
| NCLOC/file | 150 / 250 | Loại trừ comment + trống |
| CC/hàm | 8 / 12 | Phức tạp chu kỳ |
| DC/class | 4 / 6 | Độ sâu phụ thuộc |
| MCD | 3 / 5 | Độ sâu class |
| CBO/class | 9 / 12 | Số class tham chiếu |
| DEP/service | 15 / 25 | Dependency trực tiếp |
| GM/hàm | 50 / 80 dòng | Hàm quá lớn cần tách |

### Quy tắc

- Hàm vượt `CC hard` phải tách; class vượt `CBO hard` phải tách/port/interface.
- Không cho phép dependency vòng giữa service hoặc giữa layer.
- Công cụ kiểm tra: Maven/Gradle checkstyle/spotless/error-prone/spotbugs, `mvn test`, Jacoco coverage; metrics chạy riêng và báo cáo rõ.

## Quy tắc code Spring Boot

- Java 21 LTS + Spring Boot 3.x/4.x (version theo tổ chức duyệt, Jakarta tương thích); Maven hoặc Gradle, không trộn; commit wrapper; khóa dependency/BOM; `spring-boot-starter-web` (MVC) mặc định.
- Controller không business logic; use case/service `@Transactional` ở boundary; repository chỉ persistence; entity không dùng làm DTO/API.
- Request/response DTO riêng; MapStruct hoặc mapping thủ công rõ ràng; `jakarta.validation` + `@Valid`; lỗi 400/401/403/404/409/422/500 theo contract, `ProblemDetail` kèm field error; không lộ internals.
- Transaction: `@Transactional` ở use case; `readOnly=true` cho read; tránh self-invocation proxy; `@Version` optimistic locking cho update đồng thời; timeout; isolation chỉ khi thật sự cần.
- DB: PostgreSQL; Flyway/Liquibase; `ddl-auto=validate/none` (không `update` production); HikariCP pool/timeout; migration ở job/step riêng, không migrate mỗi request; test up/down; expand-contract; kiểm tra index/`EXPLAIN`; tránh N+1 bằng fetch join/`@EntityGraph`/pagination; native SQL named parameter, không nối chuỗi.
- Config: `@ConfigurationProperties` + `@Validated`; env/secret manager; profile theo môi trường; không secret trong image/log; validate required config.
- Observability: Actuator health/readiness/liveness đúng semantic; Micrometer metrics; OTel traces; correlation ID; structured logs, không PII/secret; graceful shutdown; outbound timeout/retry/circuit breaker; idempotency cho mutation.
- Testing: JUnit 5 + Mockito; `@WebMvcTest` + `MockMvc`; `@SpringBootTest` + Testcontainers PostgreSQL; test repository/integration; contract OpenAPI; migration; authz negative; concurrency/rollback. Không dùng H2 thay dialect SQL thật.
- Build/quality: Checkstyle/Spotless/Error Prone/SpotBugs tùy team; OWASP dependency check/SCA; SBOM CycloneDX; CI gate; coverage theo rủi ro; SonarQube nếu có.
- Docker: multi-stage, non-root, read-only rootfs nếu được, healthcheck, không secret; giới hạn RAM/CPU; native image chỉ nếu cần (tradeoff build/debug).

## SOLID & Design Pattern (backend)

| Nguyên tắc | Quy định |
|-----------|----------|
| SRP | Controller chỉ parse/validate/gọi use case/trả response; repository chỉ SQL/mapping. |
| OCP | Thêm feature bằng interface + implementation và sửa composition root; không sửa luồng cũ. |
| LSP | Implementation cùng interface phải thay thế được, cùng contract/error. |
| ISP | Interface nhỏ theo consumer (`TokenIssuer`, `UserRepository`...); không interface khổng lồ. |
| DIP | Use case phụ thuộc interface định nghĩa theo nghiệp vụ; infrastructure là adapter. |

Pattern khuyến nghị: Repository, Dependency Injection/Composition Root, Use Case, Strategy, Adapter, Factory, Facade, Middleware/Filter, Domain Event + Outbox, Circuit Breaker/Retry/Timeout, Saga, API Gateway, Service Discovery, Config Server.

## PostgreSQL & Data

Quy tắc đặt tên bảng/cột/index, migration versioned, connection pool, backup/PITR xem `.kilo/skills/data-migration-postgres/SKILL.md`; tối ưu truy vấn, `EXPLAIN ANALYZE`, index xem `.kilo/skills/data-analysis-evaluation-sql/SKILL.md`. Quy tắc bảo mật DB (role least privilege, RLS, TLS, encryption) xem `security-best-practices`. Không lặp lại nội dung database ở skill này.

Mỗi service một schema/db riêng; không cross-service DB join; đồng bộ qua API, bất đồng qua event/outbox.

## Frontend (Angular)

Frontend dùng skill `frontend` và skill `website-design` cho i18n/a11y/const. Giao tiếp qua gateway bằng `HttpClient` + functional interceptor (token, 401 refresh/logout, timeout, normalize error, retry idempotency). Component không gọi `HttpClient` trực tiếp.

- Standalone, TypeScript strict, `strictTemplates`; response typing từ OpenAPI generated.
- Routing lazy; guard cho auth/role (UI chỉ, server enforcement); 404; a11y.
- Forms: Reactive Forms, validator sync/async, map server field error, disable khi pending.
- State: signal cho UI đơn giản; RxJS cho async/HTTP; NgRx cho cross-cutting phức tạp; không duplicate server state.
- Không secret trong `environment`/bundle; CSP/headers ở gateway; CSRF nếu cookie.

## Môi trường chạy local

```bash
# Ví dụ: khởi động infra + migrate/seed + services (điều chỉnh theo Makefile)
make up

# Hoặc thủ công
docker compose -f infra/docker-compose.yml up -d
cd services/auth-service && ./mvnw flyway:migrate && ./mvnw spring-boot:run
cd frontend && npm ci && npm run dev
```

Dùng profile/compose cho local vs test; testcontainers/test DB riêng cho integration; seed/deterministic fixture; hot reload nếu có; env per service; frontend proxy qua gateway để test CORS/cookie. Trên Windows, ưu tiên Docker Desktop/WSL2 và giữ đường dẫn không space/ký tự đặc biệt nếu toolchain cần.

## Lần thực thi

0. Chốt use case/boundary, ASVS level, data classification, authz model, secret/key management, API contract/error/pagination/idempotency, observability/health, rollout/backup trước khi code.
1. Tạo cấu trúc/workspace, `.gitignore`, `.env.example`, CI lint/format/typecheck; khóa dependency.
2. Khai báo dependencies + SBOM + CI scan (SAST/SCA/secret/image); config typed/validate; migration versioned; sinh kiểu TypeScript từ OpenAPI cho frontend và đưa vào CI.
3. Viết migrations PostgreSQL cho từng service; tạo role/DB least privilege; seed/deterministic data.
4. Triển khai `auth-service` trước (đăng ký/đăng nhập/Argon2id/JWT/refresh rotation/MFA nếu cần) kèm test authz negative.
5. Triển khai discovery/config/gateway và các service business kèm authz/rate limit/headers/audit; contract test gateway/client; service-to-service auth; chạy contract test giữa OpenAPI của service và types sinh cho frontend.
6. Triển khai frontend kết nối qua gateway (BFF/cookie an toàn, CSP, validation, error/loading/empty, a11y, không secret client).
7. Bổ sung health/readiness/liveness, metrics/traces/logs, graceful shutdown, timeout/circuit breaker; chạy load test.
8. Chạy `docker compose` E2E; security scan/DAST/TLS/headers; backup/restore và PITR/DR nếu áp dụng; test rollback.
9. Ghi docs/ADR/runbook, deployment/rollback plan, dependency update/SBOM; rà DoD.

## Checklist áp dụng

Danh sách Definition of done trước khi coi là hoàn thành:

- [ ] Cấu trúc/template, dependency rule, quy ước tên file/route/DB, lockfile và CI lint/format/typecheck được tuân theo.
- [ ] Authz server-side + default deny + test negative (IDOR/tenant/role); refresh rotation/MFA nếu cần; secret không nằm trong repo/client; rotation/incident runbook.
- [ ] API contract/OpenAPI, versioning/error/pagination/idempotency; contract test gateway/client; E2E qua gateway; kiểu TypeScript sinh từ OpenAPI và chạy trong CI; contract test FE↔BE pass.
- [ ] Testing: unit/integration/contract/E2E/perf/security/migration; CI gate fail đúng; SBOM/lockfile, signing nếu áp dụng; coverage theo rủi ro.
- [ ] Data: migration up/down/expand-contract, role least privilege, backup/PITR restore test, RLS/tenant nếu multi-tenant, index/performance check.
- [ ] Observability: health/readiness/liveness, metrics/traces/logs/correlation, alerting, graceful shutdown, load test.
- [ ] Frontend: error/loading/empty, a11y, testing, performance, i18n nếu cần; không secret/CSP/headers đúng.
- [ ] Deploy/rollback/resource limits/DR, docs/runbook/ADR, threat model/ASVS + đánh giá N/A (lý do + compensating control) được lưu.

## Anti-patterns

- Big-bang rewrite toàn hệ thống khi chưa có contract/parity/rollback.
- Hai service cùng ghi một bảng/dữ liệu thiết yếu mà không có thiết kế saga/outbox, idempotency và reconcile.
- `ddl-auto=update` hoặc migration phá vỡ service khác đang chạy; migration không test up/down.
- Expose entity/JPA as API; business logic trong controller; chỉ validate ở client.
- Dùng WebFlux/microservice/over-engineering khi MVC/monolith đủ.
- Sinh type/contract rồi sửa tay hoặc bỏ contract test.
- Lưu secret/token trong Angular bundle/`localStorage` khi có thể dùng BFF/cookie HttpOnly.
- Migrate auth mà không kế hoạch refresh/SSO, gây logout hàng loạt hoặc token cũ không validate.
- Giữ hệ thống cũ mãi không cleanup, dẫn đến drift và hai nguồn logic.
- Trộn Maven/Gradle, nhiều lockfile, hoặc không khóa version.
- Cắt over route API cho web nhưng bỏ client mobile/partner.
- Bỏ observability/load test/security scan vì chỉ đổi stack.

## Mẫu nhanh

```java
// services/order-service/src/main/java/com/example/order/api/OrderController.java
@RestController
@RequestMapping("/api/v1/orders")
class OrderController {
    private final OrderService orders;

    OrderController(OrderService orders) {
        this.orders = orders;
    }

    @GetMapping("/{id}")
    OrderResponse get(@PathVariable UUID id) {
        return orders.get(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    OrderResponse create(@Valid @RequestBody CreateOrderRequest request) {
        return orders.create(request);
    }
}
```

```yaml
# api/order-service/openapi.yaml (trích đoạn)
openapi: 3.1.0
info:
  title: Order Service
  version: 1.0.0
paths:
  /api/v1/orders/{id}:
    get:
      summary: Lấy đơn hàng theo ID
      parameters:
        - in: path
          name: id
          required: true
          schema:
            type: string
            format: uuid
      responses:
        '200':
          description: OK
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/OrderResponse'
```

## Lưu ý / Ghi chú

- Kotlin được nếu team đã chuẩn; không trộn Java/Kotlin trong cùng module nếu không duyệt.
- WebFlux: chỉ khi có yêu cầu I/O real-time/high concurrency được đo; MVC + virtual threads thường đủ.
- Angular SSR: chỉ khi thật sự cần; nếu có, xử lý auth/cookie/header và tránh SSR dữ liệu cá nhân tùy tiện.
- Khi xung đột: `security-best-practices`, `api-contract-design` và `data-migration-postgres` thắng cho control/contract/data; skill này thắng cho layout/mapping stack Spring Boot microservice.
- Không hard-code URL/secret; dùng config/runtime, secret manager.

## Tham chiếu

- Skill liên quan: `microservice-react-rust-postgres`, `messaging-event-driven`, `performance-tuning`, `security-best-practices`, `api-contract-design`, `data-migration-postgres`, `data-analysis-evaluation-sql`, `testing-qa`, `cicd-devops`, `monitoring-observability`, `frontend`, `website-design`, `git-workflow`, `migration-react-rust-to-angular-spring`.
- Tiêu chuẩn ngoại bộ: OWASP ASVS 5.0.0, OpenAPI 3.0/3.1, RFC 7807, WCAG 2.2 AA, tài liệu chính thức Spring Boot/Spring Cloud/PostgreSQL (không hard-code version cụ thể trong code).
