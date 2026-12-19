# Skill: Migration ReactJS + Rust → Angular + Spring Boot

## Thông tin skill

| Trường | Giá trị |
|--------|--------|
| ID | `migration-react-rust-to-angular-spring` |
| Phiên bản | `1.0.0` |
| Trạng thái | `stable` |
| Danh mục | `architecture` |
| Áp dụng cho | `fullstack`, `backend`, `frontend`, `infra` |
| Lần review cuối | `2026-12-19` |
| Chủ sở hữu | `—` |

## Khi nào dùng

- Cơ sở hiện tại là ReactJS (Vite + TypeScript) + Rust (Axum/Actix-web) + PostgreSQL, theo `microservice-react-rust-postgres`, và quyết định chuyển backend sang Spring Boot (Java 21, Spring Boot 3.x/4.x) + frontend sang Angular (standalone, TypeScript).
- Migration toàn bộ hoặc từng phần theo mô hình strangler fig, có kế hoạch contract/parity/data/cutover.
- Cần chuẩn bị cấu trúc thư mục, quy tắc code, mapping API, testing, bảo mật, CI/CD và triển khai.

## Khi KHÔNG dùng

- Chỉ muốn thay frontend bằng Angular mà giữ Rust backend: dùng `microservice-react-rust-postgres` + `frontend` cho phần frontend, không dùng skill migration fullstack này.
- Giữ Rust vì yêu cầu hiệu năng, domain hoặc hệ sinh thái: skill này không khuyến khích đổi ngôn ngữ backend nếu không có lý do rõ ràng.
- Big-bang rewrite không có contract, test parity và kế hoạch rollback: không áp dụng; cần viết ADR và chậm lại.

## Mục tiêu

Chuyển dần sang Angular + Spring Boot mà giữ hành vi nghiệp vụ, hợp đồng API và dữ liệu; giảm rủi ro bằng migration tăng dần, contract test và parity test; kết quả phải tương đương về bảo mật, kiểm thử, observability và khả năng deploy/rollback.

## Nguyên tắc cốt lõi

1. **Contract-first:** OpenAPI là source of truth; không thay đổi breaking mà không có version/grace period; chạy parity test giữa hệ thống cũ và mới.
2. **Strangler/incremental:** migrate theo route/feature/vertical slice; dual-run/read-only/shadow; dùng feature flag; cắt over từng phần; giữ phiên bản cũ deployable trong cửa sổ rollback.
3. **Không big-bang, không xóa hệ thống cũ trước khi mới ổn định.**
4. **Data an toàn:** expand-contract; mỗi bảng có một writer trong giai đoạn chuyển tiếp; migration phải tương thích với cả hai bản; backup; đối chiếu count/checksum; có rollback data.
5. **Auth/security kế tiếp:** giữ identity/issuer; Spring Security + Angular interceptor; authorization do server enforce; không lưu secret ở client; CSRF/cookie nếu dùng cookie session.
6. **Testing/observability parity:** unit/integration/contract/E2E/load/security; health/metrics/traces/logs; CI gate tương đương.
7. **Chọn công cụ và version theo team, khóa dependency; không copy config tutorial cho môi trường khác.**
8. **Giữ nối tiếp:** nếu Rust/React còn tồn tại, schema/API/contract không được vướng; cleanup sau rollout.

## Quy tắc chi tiết

### 1. Lộ trình migration (strangler)

| Phase | Nội dung | Điều kiện hoàn thành |
|-------|---------|---------------------|
| 0. Assess | Inventory endpoint (method/path/auth/request/response), màn hình/route, state, business rule, integration, entity/volume dữ liệu, auth/SSO, client thứ ba. Phân loại rủi ro. Viết ADR: phạm vi, phương án, thứ tự, rollback, chỉ số thành công. | Danh mục endpoint/màn hình/data/integration đầy đủ; ADR được approve |
| 1. Contract/foundation | Frozen OpenAPI cho phần migrate; characterization test trên hệ thống cũ; sinh kiểu/interface; CI chạy cả hai; skeleton Spring Boot + Angular; auth adapter; health/logging; Docker. | Contract review pass; CI cổng cho cả hai app; skeleton build |
| 2. Vertical slice | Chọn feature rủi ro thấp, ưu tiên read-only (list/detail, admin read-only). Implement BE + FE, bật bằng feature flag; so sánh response; shadow/canary; giữ cũ cho write. | Parity pass; E2E pass; metrics trong ngưỡng |
| 3. Data | Expand schema nếu cần; backfill idempotent; reconcile; switch read/write; contract. Migration phải an toàn cho bản cũ. | Count/checksum/sample pass; rollback data tested |
| 4. Rollout/cleanup | Canary/blue-green theo route/UI/tỉ lệ; giám sát; rollback theo ngưỡng; xóa code/dependency/secret cũ sau cửa sổ; docs/runbook/ADR; re-test performance/security. | Cutover stable; cleanup done; post-mortem/ADR cập nhật |

Lưu ý: cắt over route API và route UI có thể khác nhau. Client mobile/partner cần kế hoạch riêng, không được ngầm hưởng cắt over web. Dual-write là lựa chọn cuối và cần thiết kế rõ ràng; ưu tiên một writer + shadow/read-only.

### 2. Cấu trúc thư mục

Mặc định monorepo để phối hợp contract/CI, trừ khi team bắt buộc polyrepo.

```
repo/
├── api/                        # OpenAPI 3.0/3.1, example, contract test
├── backend/
│   ├── pom.xml hoặc build.gradle(.kts)   # chọn một; wrapper commit
│   ├── src/main/java/com/example/
│   │   ├── config/
│   │   ├── security/
│   │   ├── common/             # ProblemDetail, pagination, mapper
│   │   └── <feature>/          # user, order...
│   │       ├── api/            # controller, request/response DTO
│   │       ├── domain/         # entity/value object/business rule
│   │       ├── application/    # use case/service/port
│   │       └── infrastructure/ # JPA/repository/external client
│   ├── src/main/resources/db/migration/
│   ├── src/test/java/...
│   └── Dockerfile
├── frontend/
│   ├── src/app/
│   │   ├── core/               # api client, interceptors, auth, config, guards
│   │   ├── shared/             # UI components/pipes/directives thật sự dùng chung
│   │   └── features/<domain>/  # routes, pages, components, data, models
│   ├── angular.json, package.json, package-lock.json, tsconfig*.json
│   └── Dockerfile
├── infra/                      # docker-compose, nginx/gateway, observability
├── docs/                       # ADR, runbook, migration plan
├── security/                   # threat model, ASVS, SBOM, CI scans
└── .github/workflows/
```

Quy ước: backend package-by-feature với `api/domain/application/infrastructure` cho domain phức tạp; CRUD nhỏ có thể dùng layered đơn giản, không ép hexagonal. Angular feature lazy load; `shared` chỉ chứa thứ dùng nhiều feature. Code sinh từ OpenAPI nằm ở thư mục generated, không sửa tay.

### 3. Mapping Rust → Spring Boot

| Rust hiện có | Spring Boot (mặc định) | Ghi chú |
|-------------|----------------------|---------|
| Axum/Actix handler + extractor | `@RestController`, `@GetMapping`/`@PostMapping`, `@RequestBody`, `@PathVariable`, `@RequestParam`, `@Valid` | Handler chỉ HTTP/mapping/validation; logic vào service/use case |
| `serde` struct/enum | Java `record`/class DTO + Jackson; enum; `@JsonProperty` khi cần | Không expose entity; kiểm tra camelCase/null/date |
| `thiserror`/`anyhow` | Exception domain + `@ControllerAdvice` + `ProblemDetail` (RFC 7807) | Không trả stack trace; map lỗi theo contract |
| `sqlx`/query | Spring Data JPA, `JdbcTemplate` hoặc jOOQ | JPA cho CRUD phổ biến; jOOQ/MyBatis cho SQL phức tạp; native query dùng named parameter |
| `figment`/env config | `@ConfigurationProperties` + `@Validated`, profile, secret manager | Validate ở startup; không secret trong repo |
| `tracing` | SLF4J/Logback + Micrometer Tracing/OTel | Correlation ID; không log PII/secret |
| `tower`/middleware | Spring Security filter chain, servlet/filter, gateway | Rate limit/audit ở gateway hoặc app nếu cần |
| `reqwest`/hyper client | `RestClient`/`WebClient` (Spring 6.2+) | Timeout, retry backoff+jitter, circuit breaker, idempotency |
| `sqlx-cli`/refinery | Flyway/Liquibase | Migration versioned; `ddl-auto=validate/none` |
| `tokio`/async | Spring MVC mặc định (thread/virtual threads); WebFlux chỉ khi thật sự cần | Không dùng reactive cho mọi thứ; blocking trong reactive phải xử lý đúng |
| Cargo workspace | Maven/Gradle multi-module hoặc module Spring Boot | Một build tool; version/lock rõ |
| Shared state/`Arc` | Bean singleton; tránh mutable state; session/cache tách bạch | An toàn concurrency |
| `mpsc`/event | `ApplicationEvent` trong process; outbox/queue cho async đáng tin | Không giả định in-memory event cho critical |

Kotlin được nếu team đã chuẩn; không trộn Java/Kotlin trong cùng module nếu không duyệt. Không dùng WebFlux chỉ vì "mặc định".

### 4. Quy tắc backend Spring Boot

- Java 21 LTS + Spring Boot 3.x/4.x (version theo tổ chức duyệt, tương thích Jakarta); Maven hoặc Gradle, không trộn; commit wrapper; khóa dependency/BOM; `spring-boot-starter-web` (MVC) mặc định.
- Controller không business logic; use case/service `@Transactional` ở boundary; repository chỉ persistence; entity không dùng làm DTO/API.
- Request/response DTO riêng; MapStruct hoặc mapping thủ công rõ ràng; `jakarta.validation` + `@Valid`; lỗi 400/401/403/404/409/422/500 theo contract, `ProblemDetail` kèm field error; không lộ internals.
- Transaction: `@Transactional` ở use case; `readOnly=true` cho read; tránh self-invocation proxy; `@Version` optimistic locking cho update đồng thời; timeout; isolation chỉ khi thật sự cần.
- DB: PostgreSQL; Flyway/Liquibase; `ddl-auto=validate/none` (không `update` production); HikariCP pool/timeout; migration ở job/step riêng, không migrate mỗi request; test up/down; expand-contract; kiểm tra index/`EXPLAIN`; tránh N+1 bằng fetch join/`@EntityGraph`/pagination; native SQL named parameter, không nối chuỗi.
- Auth: Spring Security 6; JWT RS256/ES256 hoặc opaque + introspection; validate `iss`/`aud`/`exp`/`nbf`; `@PreAuthorize`/method security; RBAC/ABAC; default deny. Nếu hash cũ là Argon2id: verify và rehash khi login hoặc force reset theo kế hoạch; không tạo lại hash yếu. Nếu cookie: `HttpOnly`/`Secure`/`SameSite`, CSRF; CORS chỉ origin Angular qua gateway, không `*` kèm credentials; rate limit; audit.
- Config: `@ConfigurationProperties` + `@Validated`; env/secret manager; profile theo môi trường; không secret trong image/log; validate required config.
- Observability: Actuator health/readiness/liveness đúng semantic; Micrometer metrics; OTel traces; correlation ID; structured logs, không PII/secret; graceful shutdown; outbound timeout/retry/circuit breaker; idempotency cho mutation.
- Testing: JUnit 5 + Mockito; `@WebMvcTest` + `MockMvc`; `@SpringBootTest` + Testcontainers PostgreSQL; test repository/integration; contract OpenAPI; migration; authz negative; concurrency/rollback. Không dùng H2 thay dialect SQL thật.
- Build/quality: Checkstyle/Spotless/Error Prone/SpotBugs tùy team; OWASP dependency check/SCA; SBOM CycloneDX; CI gate; coverage theo rủi ro; SonarQube nếu có. Giữ nguyên quy tắc warn/hard trong skill hiện có.
- Docker: multi-stage, non-root, read-only rootfs nếu được, healthcheck, không secret; giới hạn RAM/ CPU; native image chỉ nếu cần (tradeoff build/debug).

### 5. Mapping React → Angular

| ReactJS | Angular | Ghi chú |
|---------|---------|--------|
| Function component + JSX | `@Component` standalone, template, `ChangeDetectionStrategy.OnPush` | Dùng signal/input/output; không `any` |
| `useState`/`useReducer` | Signal local, hoặc service với signal/RxJS | Tách state UI và server state |
| `useEffect` | `ngOnInit`/constructor + `takeUntilDestroyed` hoặc signal effect | Tránh leak/subscribe lỗi; cleanup |
| Custom hook | Service/store `providedIn: 'root'` hoặc function trả signal | Theo quy ước team; không bắt buộc tên "hook" |
| React Router | Angular Router (`provideRouter`, lazy `loadComponent`), guards, resolver (cân nhắc) | Deep link cần server rewrite về index.html |
| Context/provider | InjectionToken/`providedIn` root service | Scope rõ |
| Redux/Zustand | NgRx nếu cần; ngược lại RxJS store/signal service; server state qua HttpClient | Không duplicate cache server |
| React Hook Form + Zod | Reactive Forms + validators; schema nếu cần; server validate | Không chỉ validate client |
| axios/fetch + interceptor | `HttpClient` + functional interceptor | Token/401/error/timeout/retry có idempotency |
| TanStack Query | `HttpClient` + RxJS; cache/invalidation rõ ràng hoặc library được duyệt | Không ad-hoc mỗi component |
| Tailwind/MUI | Angular Material/Bootstrap/Tailwind/design system | Chọn một hệ thống; dùng CSS token |
| Vitest/RTL + MSW | Jasmine/Karma hoặc Jest + TestBed/Angular Testing Library; `HttpTestingController` hoặc mock HTTP | Team chọn và nhất quán |
| Vite | Angular CLI (esbuild) | `angular.json`, budgets, lazy |
| `VITE_*` | Environment/build-time hoặc runtime config endpoint | Không secret; URL theo môi trường |

Chi tiết:

- Angular standalone, TypeScript strict, `strictTemplates`; response typing từ OpenAPI generated.
- Routing lazy; guard cho auth/role (UI chỉ, server enforcement); 404; xử lý focus/scroll; a11y.
- Forms: Reactive Forms, validator sync/async, map server field error, disable khi pending, error message accessible.
- HTTP: base URL từ config/runtime; thứ tự interceptor; gắn token; 401 refresh/logout một flight; không retry non-idempotent; timeout; normalize lỗi; có loading/empty/error/retry; không nuốt lỗi.
- State: signal cho UI đơn giản; RxJS cho async/HTTP; NgRx cho cross-cutting phức tạp; cache server quản lý tường minh; không rải cache nhiều store; chỉ persist thứ cần, không secret/token nếu tránh được.
- i18n: Transloco/ngx-translate; toàn bộ text cố định theo skill `frontend`; date/number/currency bằng `LOCALE_ID`/Intl.
- A11y: WCAG 2.2 AA; semantic HTML, label, focus, keyboard, ARIA tối thiểu; test axe.
- Testing: TestBed, `HttpTestingController` cho HTTP; component/service test; E2E Playwright/Cypress cho luồng quan trọng; performance/lazy/budget; a11y.
- Build/security: production build, source map không public; không secret trong `environment`/bundle; CSP/headers ở gateway; CSRF nếu cookie; dependency audit/SBOM.

### 6. API, contract và dữ liệu chia sẻ

- OpenAPI 3.0/3.1 trong `api/`; version `/api/v1`; ưu tiên additive; breaking cần version + grace; có example.
- Sinh TypeScript Angular từ OpenAPI (`openapi-typescript`/generator) vào thư mục generated và commit; Spring dùng OpenAPI để sinh interface/mock hoặc validate controller; DTO vẫn map rõ; không hand-write trùng contract.
- JSON: camelCase, ISO 8601 UTC, tiền tệ `string` + mã tiền tệ, ID UUID, pagination ổn định (`limit/offset` hoặc `cursor` theo contract), sorting/filtering whitelist, lỗi RFC 7807, idempotency key cho mutation, correlation ID.
- Parity: golden/characterization test old vs new cho success, validation, not found, conflict, 401/403, pagination boundary, unicode, ID lớn, date/timezone, làm tròn tiền. So sánh ngữ nghĩa không byte; log diff.
- Data: dùng chung PostgreSQL nếu được; expand-contract; Rust và Spring cùng chạy phải tương thích schema; Flyway/Liquibase là owner migration duy nhất; backfill idempotent; reconcile count/checksum/sample; backup; rollback data được test. Nếu tách DB: mỗi table một owner, không cross-DB join; dùng event/outbox.
- Dual-write: ưu tiên một writer + shadow/read-only; nếu buộc phải dual-write thì outbox/idempotent/ordering/reconciliation, đặc biệt với money/state.
- Token cũ: Spring validate cùng JWT/JWKS/issuer; kế hoạch session/cookie/refresh rotation; có thể buộc re-login nếu cần, nhưng không invalidate toàn bộ vô cớ; phối hợp identity provider.

### 7. Testing, observability, CI/CD

- Test: unit BE (logic/mapping/validation), slice controller, integration DB bằng Testcontainers, contract OpenAPI cả hai phía, E2E luồng quan trọng qua gateway, parity old/new, migration/data, load/perf so baseline (p95/p99/error/throughput), security SAST/SCA/DAST/secret, a11y.
- CI: lint/format/build/test cho app cũ và mới; sinh type/contract; chạy parity; SBOM; dependency/secret scan; build Docker; artifact riêng; deploy qua feature flag. Không merge khi parity/security critical fail.
- CD: blue-green/canary qua gateway; route/UI theo tỉ lệ; health/readiness; tự rollback theo metric; DB expand trước, contract sau; runbook có command/owner; phối hợp mobile/partner.
- Observability: correlation ID xuyên gateway/BE/FE (FE gửi header); log/metric/trace; business metric (login, order); SLO/error budget; alert error rate/latency/DB/queue; dashboard old/new trong dual-run; điều chỉnh alert cho scope migrate cũ.
- Performance: so sánh p95/p99, payload, query plan, bundle; tránh regression; cache/CDN, index; virtual threads/reactive chỉ khi đo.

### 8. Quy tắc đặt tên Java/Angular

| Thành phần | Java/Spring Boot | Angular/TypeScript |
|-----------|-----------------|-------------------|
| File | Khớp public class (`UserService.java`) | `kebab-case.component.ts`, `kebab-case.service.ts`, spec cùng tên |
| Class/interface/type/enum | `PascalCase` | `PascalCase`, không prefix `I` |
| Package/folder | lowercase dot (`com.example.feature`) | kebab-case (`user-list`) |
| Method/variable/field | `camelCase` | `camelCase` |
| Constant | `UPPER_SNAKE_CASE` | `UPPER_SNAKE_CASE` |
| Route/URL | kebab-case | kebab-case |
| Test | `UserServiceTest.java` | `user-list.component.spec.ts` |
| DTO | `*Request`/`*Response` | generated model hoặc `*Dto` nhất quán |
| Env/config | biến `UPPER_SNAKE_CASE`, `@ConfigurationProperties` camelCase | runtime config/environment; không secret |

## Checklist áp dụng

- [ ] Đã assess endpoint/màn hình/data/integration/auth; có ADR, thứ tự migrate, chỉ số thành công, rollback.
- [ ] OpenAPI frozen cho scope migrate; contract review; characterization/parity test đã có.
- [ ] Skeleton Spring Boot build với wrapper/khung dependency, config validate, health, logging; Angular build/strict/lint.
- [ ] Backend: tách DTO/entity/service/repository; validation; transaction; mapping lỗi; authz server-side; migration versioned; pool/timeout; observability.
- [ ] Frontend: standalone/strict; routing lazy; HTTP interceptor/401; form và error state; state rõ ràng; a11y; i18n; không secret/hard-code text.
- [ ] Data: expand-contract, backfill idempotent, reconcile, backup, rollback data tested; mỗi bảng một writer trong transition.
- [ ] Auth: token/session/refresh/SSO kế hoạch; không break client cũ; CSRF/CORS/cookie đúng nếu dùng.
- [ ] Test: unit/integration/contract/E2E/parity/load/security/a11y; CI gate fail đúng; SBOM/dependency scan.
- [ ] Deploy: canary/blue-green, feature flag, health/readiness, rollback và runbook; phối hợp client/partner.
- [ ] Cleanup sau rollout: xóa code/dependency/secret cũ, cập nhật docs/runbook/ADR; performance/security re-test.

## Anti-patterns

- Big-bang rewrite toàn hệ thống khi chưa có contract/parity/rollback.
- Hai ứng dụng cùng ghi một bảng/dữ liệu thiết yếu mà không có thiết kế hội đồng, idempotency và reconcile.
- `ddl-auto=update` hoặc migration phá vỡ bản cũ đang chạy; migration không test up/down.
- Expose entity/JPA as API; business logic trong controller/component; chỉ validate ở client.
- Dùng WebFlux/microservices/over-engineering khi MVC/monolith đủ.
- Sinh type/contract rồi sửa tay hoặc bỏ contract test.
- Lưu secret/token trong Angular bundle/`localStorage` khi có thể dùng BFF/cookie HttpOnly.
- Migrate auth mà không kế hoạch refresh/SSO, gây logout hàng loạt hoặc token cũ không validate.
- Giữ Rust/React cũ mãi không cleanup, dẫn đến drift và hai nguồn logic.
- Trộn Maven/Gradle, nhiều lockfile, hoặc không khóa version.
- Cắt over route API cho web nhưng bỏ client mobile/partner.
- Bỏ observability/load test/security scan vì migration "chỉ đổi ngôn ngữ".

## Mẫu nhanh

```java
// backend/src/main/java/com/example/user/api/UserController.java
@RestController
@RequestMapping("/api/v1/users")
class UserController {
    private final UserService users;

    UserController(UserService users) {
        this.users = users;
    }

    @GetMapping("/{id}")
    UserResponse get(@PathVariable UUID id) {
        return users.get(id);
    }
}
```

```typescript
// frontend/src/app/core/user-api.ts
import { HttpClient } from "@angular/common/http";
import { Injectable, inject } from "@angular/core";
import { Observable } from "rxjs";
import { User } from "./generated/user";

@Injectable({ providedIn: "root" })
export class UserApi {
  private readonly http = inject(HttpClient);

  getUser(id: string): Observable<User> {
    return this.http.get<User>(`/api/v1/users/${id}`);
  }
}
```

Interceptor xử lý token/401 và lỗi nằm trong `core/`, không gọi `HttpClient` trực tiếp trong component.

## Lưu ý / Ghi chú

- Nếu chỉ migrate một phần: giữ `microservice-react-rust-postgres` cho phần còn lại và cập nhật ADR/schema/contract.
- Framework/version thay đổi: cập nhật `meta.json`, `catalog.json`, `lastReviewed`.
- Không hard-code URL/secret; dùng config/runtime, secret manager.
- Angular SSR: chỉ khi thật sự cần; nếu có, xử lý auth/cookie/header và tránh SSR dữ liệu cá nhân tùy tiện.
- Kotlin: nếu team chuẩn, tương đương Java; không trộn không cần thiết.
- WebFlux: chỉ khi có yêu cầu I/O real-time/high concurrency được đo; MVC + virtual threads thường đủ.
- Khi xung đột: `security-best-practices`, `api-contract-design` và `data-migration-postgres` thắng cho control/contract/data; skill này thắng cho quy trình/mapping stack.

## Tham chiếu

- Skill liên quan: `microservice-react-rust-postgres` (stack hiện tại), `security-best-practices`, `api-contract-design`, `data-migration-postgres`, `testing-qa`, `cicd-devops`, `monitoring-observability`, `frontend`, `website-design`, `git-workflow`.
- Tiêu chuẩn ngoại bộ: OWASP ASVS 5.0.0, OpenAPI 3.0/3.1, RFC 7807, WCAG 2.2 AA, tài liệu chính thức Spring Boot/Angular/PostgreSQL (không hard-code version cụ thể trong code).
