# Skill: CI/CD & DevOps

## Thông tin skill

| Trường | Giá trị |
|--------|---------|
| ID | `cicd-devops` |
| Phiên bản | `1.0.0` |
| Trạng thái | `stable` |
| Danh mục | `devops` |
| Áp dụng cho | `fullstack`, `backend`, `frontend`, `infra` |
| Lần review cuối | `2026-12-19` |
| Chủ sở hữu | `—` |

## Khi nào dùng

Thiết lập, duy trì hoặc đánh giá pipeline CI/CD, đóng gói container, triển khai và rollback ứng dụng React + Rust + PostgreSQL microservice.

## Khi KHÔNG dùng

Dự án chưa có mã nguồn, chưa có repository, hoặc chỉ chạy script cục bộ mà không cần tự động hóa build/test/deploy.

## Mục tiêu

Xây dựng pipeline CI/CD tự động, nhanh, an toàn, có khả năng rollback, không bịott secret và đáp ứng quy tắc bảo mật của `security-best-practices`.

## Nguyên tắc cốt lõi

1. **Pipeline as code:** toàn bộ build/test/deploy được định nghĩa trong mã, lưu trong repository, versioned.
2. **Fail fast:** lint, typecheck, test chạy sớm và chặn build nếu thất bại.
3. **Immutable artifact:** artifact build một lần, sử dụng lại trên mọi môi trường (staging → production), không rebuild lại giữa các môi trường.
4. **Secret không commit:** secret, token, key không được lưu trong repository, logs, artifact hoặc image.
5. **Môi trường tách biệt:** dev/staging/prod có cấu trúc tương đồng, secret và cấu hình riêng biệt.
6. **Rollback có thể:** mọi bản déploi phải có quy trình rollback rõ ràng và kiểm tra được.
7. **Quét bảo mật tự động:** SAST, SCA, secret scan, container image scan là gate bắt buộc trước khi merge và deploy.

## Quy tắc chi tiết

### CI pipeline

- Mỗi push/pull request kích hoạt pipeline: `fmt` → `lint` → `typecheck` → `test` → `security scan`.
- Cargo: `cargo fmt --check`, `cargo clippy --all-targets`, `cargo test`, `cargo audit`, `cargo deny check`.
- Frontend: `npm ci`, `npm run lint`, `tsc --noEmit`, `npm test -- --coverage`, `npm audit --audit-level=high`.
- Secret scan: `gitleaks detect` trên toàn repository, chặn commit chứa secret.
- Container image: `docker build`, `trivy image` hoặc tương đương, ký artifact nếu có thể.
- SBOM: sinh SBOM (`syft` / `cargo-cyclonedx`) và lưu trữ kèm artifact.
- Cache dependency: cache `Cargo.lock`, `target/`, `node_modules`, `.npm` để tăng tốc build.

### Docker & container

- Multi-stage build, không cài dev dependency trong image production.
- Chạy dưới user non-root, rootfs read-only khi có thể, drop capabilities.
- Không chứa secret trong image; secret được truyền qua env hoặc secret manager runtime.
- Healthcheck bắt buộc (`HEALTHCHECK`) cho mọi service.
- Gắn tag image bằng commit SHA, không dùng tag `latest` trong production.
- `.dockerignore` loại trừ `target/`, `node_modules/`, `.git`, secret file.

### Triển khai & môi trường

- Môi trường: `dev`, `staging`, `production` có cấu hình tương đồng, secret riêng biệt.
- Cấu hình không hard-code; dùng env variable hoặc config management, validate khi khởi động.
- Deploy qua pipeline, không deploy thủ công từ máy cá nhân.
- Migration DB chạy job riêng, không migrate tự động khi ứng dụng boot; kiểm tra up/down.
- Blue-green hoặc canary cho production nếu hệ thống yêu cầu sẵn sàng cao.
- Rollback: quay lại image phiên bản trước, chạy migration down nếu cần, ghi log sự kiện.

### Secret & quản lý kết nối

- Secret lưu trong secret manager (Vault, AWS Secrets Manager, cloud secret) hoặc CI secret store.
- `.env.example` không chứa giá trị thật; `.gitignore` chặn `.env`.
- CI sử dụng short-lived credential/OIDC, không lưu long-lived token trong repository.
- Xoay secret định kỳ và khi nghi ngờ rò rỉ.

## Checklist áp dụng

- [ ] Pipeline build/test chạy tự động trên mọi PR và push nhánh chính.
- [ ] Lint, typecheck, test là gate chặn merge.
- [ ] SAST/SCA/secret/image scan được cấu hình và thất bại khi phát hiện vấn đề nghiêm trọng.
- [ ] Artifact build một lần, được dùng lại trên staging và production.
- [ ] Image container multi-stage, non-root, có healthcheck, không chứa secret.
- [ ] Secret không xuất hiện trong repository, logs, artifact.
- [ ] Có quy trình rollback được tài liệu hóa và đã kiểm tra.
- [ ] Migration DB được versioned, chạy riêng, không phá hủy dữ liệu trong cùng deploy.
- [ ] Môi trường staging phản chiếu production đủ gần để kiểm tra trước khi deploy.

## Anti-patterns

- Commit secret, token, private key vào repository.
- Dùng tag `latest` cho image production.
- Rebuild image riêng cho từng môi trường (staging/rebuild lại cho prod).
- Deploy thủ công từ máy phát triển.
- Chạy migration tự động khi ứng dụng khởi động mà không kiểm tra tính tương thích.
- Bỏ qua lỗi test/lint để merge nhanh ("fix sau").
- Không có healthcheck hoặc rollback cho production.
- Lưu secret trong Docker image hoặc biến môi trường cứng trong mã.

## Mẫu nhanh

GitHub Actions (CI):

```yaml
name: CI

on: [push, pull_request]

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - name: Setup Rust
        uses: actions-rust-lang/setup-rust-toolchain@v1
      - name: Setup Node
        uses: actions/setup-node@v4
        with:
          node-version: '20'
          cache: 'npm'
      - name: Rust fmt & clippy
        run: cargo fmt --check && cargo clippy --all-targets
      - name: Rust test
        run: cargo test --all-targets
      - name: Frontend install & lint
        run: |
          cd frontend
          npm ci
          npm run lint
          npx tsc --noEmit
      - name: Frontend test
        run: |
          cd frontend
          npm test -- --coverage
      - name: Secret scan
        uses: gitleaks/gitleaks-action@v2
```

Dockerfile (Rust service, multi-stage):

```dockerfile
FROM rust:1.82-slim AS builder
WORKDIR /app
COPY . .
RUN cargo build --release

FROM debian:bookworm-slim
RUN adduser --disabled-password appuser
WORKDIR /app
COPY --from=builder /app/target/release/auth-service /app/auth-service
USER appuser
HEALTHCHECK --interval=30s --timeout=5s CMD ./auth-service --health || exit 1
ENTRYPOINT ["./auth-service"]
```

## Lưu ý / Ghi chú

- Pipeline phải chạy trên runner riêng hoặc self-hosted runner nếu xử lý mã nhạy cảm.
- Kết quả scan bảo mật phải được lưu trữ làm artifact của build để kiểm tra sau này.
- Khi thay đổi cơ sở hạ terrestre (Terraform, CloudFormation), cũng phải qua pipeline và review.

## Tham chiếu

- Skill liên quan: `security-best-practices`, `microservice-react-rust-postgres`, `testing-qa`, `git-workflow`
- Tiêu chuẩn: OWASP ASVS 5.0.0, OWASP Top 10:2025 (A02, A03, A08)
