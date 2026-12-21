# Skill: Security Best Practices (OWASP Top 10:2025 + ASVS 5.0.0)

## Thông tin skill

| Trường | Giá trị |
|--------|---------|
| ID | `security-best-practices` |
| Phiên bản | `1.0.0` |
| Trạng thái | `stable` |
| Danh mục | `security` |
| Áp dụng cho | `web`, `frontend`, `backend`, `fullstack`, `infra` |
| Lần review cuối | `2026-12-19` |
| Chủ sở hữu | `—` |

## Khi nào dùng

Khi thiết kế, triển khai, review hoặc vận hành hệ thống React/Vite/TS + Rust/Axum + PostgreSQL microservice, và cần checklist bảo mật theo OWASP Top 10:2025/ASVS 5.0.0 cho thiết kế, code review, CI/CD và kiểm thử.

## Khi KHÔNG dùng

- Chỉ chạy script local/prototype không có dữ liệu thật, không auth/network, không cần kiểm chứng bảo mật: vẫn nên làm việc an toàn, nhưng có thể bỏ checklist CI/ASVS level.
- CTF/exercise có dữ liệu giả và môi trường cô lập: tập trung học kỹ năng, không áp dụng mức production.
- Team đã có chương trình bảo mật/chứng nhận mạnh hơn: dùng chuẩn đó làm nguồn chính, skill này làm nền tảng/ánh xạ.

## Mục tiêu

Áp dụng kiểm soát bảo mật cho hệ thống ReactJS (Vite + TypeScript) + Rust (Axum) + PostgreSQL + microservice/API Gateway. Skill này dùng như checklist cho thiết kế, code review, CI/CD và vận hành; không thay thế penetration test hoặc chứng nhận compliance.

## Nguyên tắc cốt lõi

1. Secure by default và fail closed: request không xác thực/authorization bị từ chối trừ khi được phép rõ ràng.
2. Least privilege: người, service, DB role, CI token chỉ có quyền cần cho nhiệm vụ.
3. Defense in depth: không dựa vào một lớp duy nhất (UI, gateway, service, database).
4. Complete mediation: kiểm tra authorization ở server cho mọi thao tác đọc/ghi, không chỉ ở frontend/route.
5. Minimize data: không thu thập/lưu/log/chia sẻ dữ liệu không cần; hạn chế hậu quả khi bị lộ.
6. Zero trust: không tin network/client; xác thực và phép kiểm tra ở mỗi lần gọi, kể cả service-to-service.
7. Không tự viết crypto/hash; dùng thư viện đã được kiểm chứng và cấu hình đúng.
8. Secure by design: threat model và abuse case trước khi code; bảo mật là yêu cầu phi chức năng.

## Quy tắc chi tiết

- Ánh xạ OWASP Top 10:2025 -> kiểm soát: `Ánh xạ Top 10:2025 -> kiểm soát`.
- Kiểm soát theo tầng (frontend, backend Rust, PostgreSQL, gateway/microservice, TLS/infra): `Theo tầng`.
- CI/CD và kiểm thử: `Quy trình CI/CD & kiểm thử`.
- Checklist thực hành: `Checklist áp dụng`.
- Anti-patterns và mẫu: `Anti-patterns`, `Mẫu nhanh`.

## Chuẩn tham chiếu

- OWASP Top 10:2025: A01 Broken Access Control; A02 Security Misconfiguration; A03 Software Supply Chain Failures; A04 Cryptographic Failures; A05 Injection; A06 Insecure Design; A07 Authentication Failures; A08 Software or Data Integrity Failures; A09 Security Logging and Alerting Failures; A10 Mishandling of Exceptional Conditions.
- OWASP ASVS 5.0.0 (stable, 30/05/2025): 17 chương, 345 requirement, 3 level: L1 70, L2 183, L3 92. Dùng ID versioned (`v5.0.0-<chapter>.<section>.<requirement>`) và CSV/JSON chính thức để đối chiếu. Chọn: L1 baseline; L2 mặc định cho app có đăng nhập/dữ liệu cá nhân/ghi dịch vụ; L3 cho hệ thống high-assurance (tài chính, y tế, điều khiển).
- Bổ sung: OWASP Cheat Sheet Series, OAuth 2.1/OIDC, NIST SP 800-63B (authentication), RustSec/RustCrypto, CIS Benchmarks cho hạ tầng, TLS 1.2+ (1.3 ưu tiên).
- Top 10 là danh sách nhận thức rủi ro; ASVS là yêu cầu kiểm chứng. Không dùng Top 10 thay ASVS khi cần acceptance criteria.

## Ánh xạ Top 10:2025 -> kiểm soát

| Rủi ro | Kiểm soát bắt buộc | Nơi áp dụng |
|--------|-------------------|------------|
| A01 Broken Access Control | Authorization server-side theo resource + action, default deny; kiểm tra tenant/IDOR; không dùng header/role từ client làm sự thật; CORS không phải authz; SSRF allowlist và chặn private/metadata; chặn internal admin endpoint; test negative | Gateway + mọi service |
| A02 Security Misconfiguration | Hardening baseline, tắt debug/defaults/directory listing, security headers, CORS explicit allowlist, TLS, cloud IAM least privilege, admin bảo vệ (VPN/MFA), config as code, scan image/config | Gateway, nginx, infra, CI |
| A03 Software Supply Chain Failures | Lockfile/pin, dependency minimal và vetted, private registry/proxy, checksum/provenance, SBOM, SCA/secret/image scan, chính sách update, CI least privilege, signed artifact, build isolation | Repository, CI/CD, build |
| A04 Cryptographic Failures | TLS 1.2+/1.3, HSTS, Argon2id, AEAD (AES-GCM/ChaCha20-Poly1305), KMS/secret manager, rotation, không ECB/hash yếu, encrypt PII at rest/backups, constant-time compare, không crypto trong client | Gateway, services, DB, secret manager |
| A05 Injection | Parameterized queries/ORM, không SQL động từ input; output encoding theo context; CSP; tránh `dangerouslySetInnerHTML`; DOMPurify allowlist nếu cần HTML; escape shell/header; tắt XXE/external entity; không deserialize dữ liệu untrusted theo native format | Persistence, frontend, gateway |
| A06 Insecure Design | Threat model/STRIDE, abuse cases, anti-automation/rate limit, MFA, thiết kế reset/registration, authz model, idempotency, upload limit, business logic abuse, privacy/minimization | Design + toàn hệ thống |
| A07 Authentication Failures | Argon2id, password policy + breached list, MFA (WebAuthn/TOTP), session rotation, brute force backoff/lockout có đạo đức (tránh DoS), reset token single-use/hashed/short TTL, OAuth2 PKCE, credential stuffing detection, không custom auth crypto | auth-service |
| A08 Software or Data Integrity Failures | CI/CD integrity, signed artifact/dependency, immutable infra, trusted build, không load code không tin, signed/encrypted event nếu cần, verify update | CI/CD, message/event |
| A09 Security Logging and Alerting Failures | Structured logs, security events (auth success/fail, admin, authz denial), không secret/PII/token, redaction, audit trail (who/what/when/where/why), retention, tamper-evident, alert/responder, correlation ID | Mọi service + log pipeline |
| A10 Mishandling of Exceptional Conditions | Generic error cho client, không stack/path/internal, fail closed, timeout/circuit breaker/retry backoff+jitter, giới hạn tài nguyên (body, connection, CPU), graceful shutdown, handle panic, idempotency, test failure path, không fail open | Mọi service |

## Theo tầng

### Frontend React/Vite/TS

- Không secret nào ở client: `VITE_*` được bundle công khai; API key/DB/JWT signing key luôn server-side.
- Ưu tiên BFF + HttpOnly/Secure/SameSite cookie (dùng prefix `__Host-` khi domain/path cho phép). Nếu SPA giữ token: XSS là token theft; tránh localStorage cho refresh token; refresh token rotation + reuse detection; access token ngắn.
- CSP nonce/hash, `script-src 'self'` (không `unsafe-inline` nếu có thể), `object-src 'none'`, `base-uri 'self'`, `frame-ancestors 'none'`; Trusted Types; không `eval`/`new Function`; sanitization theo allowlist; rich text dùng DOMPurify.
- Form: zod/react-hook-form validate client, nhưng server luôn validate lại; không tin role/ownership do client gửi.
- CSRF nếu cookie auth: SameSite (Lax/Strict) + CSRF token/double-submit + custom header; CORS không thay thế CSRF.
- Dependency: package-lock, `npm ci`, `npm audit`/OSV, pin, review dependency mới, SRI/self-host script third-party, hạn chế analytics capture dữ liệu nhạy cảm.
- Lỗi: message chung cho user, chi tiết chỉ log server; không lộ stack/path; có timeout.

### Backend Rust/Axum

- Password: Argon2id (m≥19 MiB, t≥2, p≥1 làm điểm khởi đầu, tuning theo hardware); không MD5/SHA1; không reversible encrypt; verify constant-time.
- JWT (dùng `jsonwebtoken`):
  - Allowlist alg; không accept `none`/HS khi dùng RS/ES; verify signature; kiểm `exp`/`nbf`/`iss`/`aud`/`sub`; key rotation bằng `kid`.
  - Access token 5-15 phút; refresh token opaque, hash at rest, rotation + reuse detection, revocation server-side (Redis/DB).
  - Không đưa secret/PII vào JWT (JWT readable); nếu cần revocation chắc chắn ưu tiên opaque session/token server-side; không tự implement crypto/JWT.
- HTTP: `tower-http`/CORS explicit origin (không `*` với credentials), `Vary: Origin`, giới hạn method/header; body size limit; request timeout; concurrency limit; rate limit theo IP/route/tenant; chỉ tin `X-Forwarded-*` từ proxy tin cậy; cấu hình trusted proxy đúng.
- Validation: serde + validator, giới hạn độ dài/cấu trúc, deny unknown fields nếu phù hợp, parse sớm; không dùng input để dựng SQL/shell/path/HTML/redirect open.
- Persistence: sqlx bind/prepared statement, không string concat SQL; migration versioned; DB role least privilege (không superuser), schema riêng theo service; TLS tới DB; RLS/tenant isolation nếu multi-tenant; backup/restore.
- Error: `AppError` -> response generic + correlation id; log cause server-side; không panic vì input; timeout/circuit breaker/retry có backoff+jitter; mutation idempotent; graceful shutdown; không fail open khi lỗi authz.
- Logging: `tracing` + redaction; không log `Authorization`/Cookie/token/full PII/query nhạy cảm; audit event cho admin/authz/thay đổi cấu hình; retention.
- Dependency/supply: `Cargo.lock` commit, `cargo-audit` + `cargo-deny` (advisory/ban/source/license), pin toolchain/MSRV, minimal dependency, review `unsafe`, rustls verify cert bật, image non-root/read-only/drop caps/scan (Trivy), SBOM (`cargo-cyclonedx`).

### PostgreSQL

- Tạo DB/role riêng theo service; app không dùng superuser; GRANT chỉ schema/operation cần; RLS nếu multi-tenant; parameterized; index theo truy vấn thật; không PII trong log; encryption at rest (disk/KMS) và TLS; backup mã hóa + test restore định kỳ; pgaudit/audit cho hành động nhạy cảm; timeout/connection limit; patch.

### Gateway & Microservice

- Gateway là điểm vào duy nhất: TLS, WAF/DDoS, authn, rate limit, headers, request size, routing; service nội bộ không lộ trực tiếp.
- Service-to-service: mTLS/service mesh hoặc token có scope/audience; authz theo service/hành động; không tin header identity do client gửi trừ khi gateway inject qua mTLS; network policy/private subnet; least privilege giữa services.
- Timeout/retry/circuit breaker, idempotency key cho mutation, outbox/event có độ tin cậy, ký/encrypt event nếu cần; API versioning/deprecation; per-service secret + rotation; không dùng shared secret toàn hệ thống nếu tránh được.
- SSRF/outbound: allowlist destination, chặn RFC1918/link-local/metadata, xử lý redirect/DNS rebinding, egress filter; file upload: giới hạn size, validate content/MIME, lưu ngoài webroot, tên ngẫu nhiên, không execute, AV/scan, phục vụ qua domain/controller riêng.

### TLS/headers/infra

- TLS 1.2 min (1.3 preferred), cipher mạnh, cert hợp lệ + tự động renew; HSTS chỉ sau khi chắc chắn (`max-age`, `includeSubDomains`, preload cân nhắc).
- Headers: CSP, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`, `frame-ancestors`/`X-Frame-Options`, COOP/CORP/Cross-Origin-Resource-Policy theo nhu cầu.
- Container/VM: non-root, read-only rootfs, drop capabilities, không secret trong image, minimal base/distroless, scan image, admin internal/VPN/MFA, private subnets, least-privilege IAM, WAF, backup/DR, secrets manager (Vault/KMS/cloud secret) + rotation, không commit secret.
- `.env.example` không có giá trị thật; `.gitignore`; secret scan (gitleaks); rotate nếu nghi ngờ.

## Quy trình CI/CD & kiểm thử

- Design: threat model (STRIDE) theo feature/user journey, xác định data classification, ASVS level, abuse cases, authz model (RBAC/ABAC), trust boundaries.
- CI gates (fail build): secret scan, SCA/advisory, SAST, container/image scan, license nếu policy; dependency review; SBOM; signed artifacts; CI least privilege, short-lived credentials, không log secret; lockfile change review.
- Tests: negative authz (không phải user, không phải tenant, IDOR, role), JWT (`none`, `exp`, `aud`, `iss`, `kid`), rate limit/brute force, CSRF/cookie flags, injection payloads, upload, SSRF, error leakage, TLS/headers (`testssl.sh`/`sslscan`, header scanner), DAST (ZAP) cho luồng auth.
- DAST/pen test: L2+ hoặc khi thay đổi lớn; pen test ngoài cho authz/credential/login.
- SLA patch: critical 24-72h, high 7-14 ngày, medium 30 ngày (hoặc policy tổ chức); theo dõi trễ và compensating control.
- Vận hành: monitoring/alerting (auth fail spike, admin action, anomaly), audit log kiểm tra, backup test, incident response (detect/contain/rotate/notify/postmortem), review bảo mật định kỳ + sau thay đổi lớn.

## Checklist áp dụng

### Thiết kế

- [ ] Threat model + data classification + ASVS level đã chốt.
- [ ] Authn/authz model (ai, gì, điều kiện, tenant) và trust boundary rõ.
- [ ] Secret/key management + rotation + nơi lưu.
- [ ] Data minimization/retention/encryption at rest/in transit.
- [ ] Abuse cases: brute force, enumeration, IDOR, CSRF, upload, SSRF, business logic.

### Implement

- [ ] Password Argon2id + MFA + session/refresh policy; JWT claims/alg/revocation đúng.
- [ ] Authorization server-side mọi endpoint/resource; default deny; test negative.
- [ ] Input validation/output encoding/parameterized queries; CSP/headers; CSRF nếu cookie.
- [ ] Secrets không trong repo/client; config least privilege; TLS; log redaction/audit.
- [ ] Dependency pin/lockfile, minimal, scanning; image/container hardening; SBOM.

### Verify

- [ ] CI gates chạy và fail đúng; SAST/SCA/secret/image scan có kết quả.
- [ ] Test authz/rate/CSRF/JWT/upload/SSRF/error; DAST/pen test nếu mức rủi ro yêu cầu.
- [ ] TLS/headers/config review; backup restore test; phụ thuộc cập nhật.

### Operate

- [ ] Monitoring/alerting, audit log, incident runbook; patching SLA.
- [ ] Backup/DR test; secret/key rotation; dependency update cadence.
- [ ] Review bảo mật định kỳ; ghi nhận N/A + compensating control khi không áp dụng.

## Anti-patterns

- JWT long-lived trong localStorage, không revocation, không validate `aud`/`iss`, không chặn `none`.
- CORS `*` với credentials, phản ánh Origin arbitrary, thiếu security headers.
- SQL string concat, input chạy vào shell/path/HTML/redirect không kiểm soát.
- MD5/SHA1 cho password, ECB/CBC không AEAD, tự viết crypto/hash, TLS verify off.
- Secret commit/git/frontend/log, env mặc định, debug mode trong prod.
- Log token/PII/Authorization, không audit hành động nhạy cảm.
- Tin role/ownership từ client, chỉ check ở UI, fail open khi lỗi.
- Dependency tự động update không review/scan, image root/secret/large, không SBOM.
- File upload execute/serve trực tiếp, SSRF fetch URL do user chỉ định không allowlist.

## Mẫu nhanh

- Cookie auth: `Set-Cookie: __Host-session=...; Path=/; Secure; HttpOnly; SameSite=Lax` (dùng `Strict` theo khả năng; `__Host-` yêu cầu `Secure`, `Path=/`, không `Domain`).
- Nginx headers: `add_header Content-Security-Policy "default-src 'self'; script-src 'self'; object-src 'none'; base-uri 'self'; frame-ancestors 'none'" always; add_header X-Content-Type-Options nosniff always; add_header Referrer-Policy strict-origin-when-cross-origin always; add_header Permissions-Policy "geolocation=(), camera=(), microphone=()" always;` (CSP có thể cần nonce/hash và `style-src` theo UI; test trước khi deploy).
- CI: `cargo audit`, `cargo deny check`, `npm audit --audit-level=high`, `gitleaks detect`, `trivy image ...`, `syft ...` (chọn tool theo stack; gate theo severity policy).
- Rate limit/brute force: giới hạn theo IP + account + device, backoff tăng dần, không lock vĩnh viễn (tránh DoS), CAPTCHA/MFA khi bất thường.

## Lưu ý / Ghi chú

- Ánh xạ yêu cầu ASVS 5.0.0 bằng ID chính thức từ CSV/JSON; không chép báo cáo cũ khi lên 5.0.
- Đánh giá N/A phải lý do + compensating control; không im lặng bỏ qua.
- Cloud/serverless/managed DB thay đổi ranh giới trách nhiệm; xác định rõ ai chịu lớp nào.
- Không copy config từ tutorial khi môi trường khác; test CSP/headers/upload/TLS trong staging.
- Rà soát lại khi framework/dependency/hạ tầng thay đổi; bảo mật là vòng lặp, không là milestone.

## Tham chiếu

- Skill liên quan: `microservice-react-rust-postgres`, `microservice-java-spring-boot`, `cicd-devops`, `monitoring-observability`, `data-migration-postgres`, `api-contract-design`, `testing-qa`, `git-workflow`.
- Tiêu chuẩn ngoại bộ: OWASP Top 10:2025, OWASP ASVS 5.0.0, OWASP Cheat Sheet Series, OAuth 2.1/OIDC, NIST SP 800-63B, RustSec/RustCrypto, CIS Benchmarks, TLS 1.2+/1.3 (xem `Chuẩn tham chiếu` chi tiết).
