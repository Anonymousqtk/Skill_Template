# Skill: Git & Development Workflow

## Thông tin skill

| Trường | Giá trị |
|--------|---------|
| ID | `git-workflow` |
| Phiên bản | `1.0.0` |
| Trạng thái | `stable` |
| Danh mục | `git` |
| Áp dụng cho | `fullstack`, `backend`, `frontend` |
| Lần review cuối | `2026-12-19` |
| Chủ sở hữu | `—` |

## Khi nào dùng

Quản lý mã nguồn, branching, commit, pull request, code review, tài liệu kiến trúc (ADR) và phiên bản phát hành cho dự án React + Rust + PostgreSQL.

## Khi KHÔNG dùng

Dự án cá nhân nhỏ không cần cộng tác, hoặc không sử dụng Git làm hệ thống quản lý phiên bản.

## Mục tiêu

Xây dựng quy trình phát triển minh bạch, dễ theo dõi, kiểm tra chất lượng qua code review và có thểrollback phiên bản khi cần.

## Nguyên tắc cốt lõi

1. **Trunk-based hoặc nhánh ngắn hạn:** giảm thời gian nhánh tồn tại, tránh hợp nhất xung đột lớn.
2. **Commit nguyên tử, ý nghĩa rõ:** mỗi commit giải quyết một vấn đề, có thông điệp chuẩn.
3. **Code review bắt buộc:** mọi thay đổi vào nhánh chính phải qua pull request và review ít nhất một người.
4. **Tài liệu kiến trúc (ADR):** quyết định kiến trúc quan trọng phải được ghi lại.
5. **Phiên bản rõ ràng:** release có tag, changelog, và biết được bản hiện đang chạy là phiên bản nào.

## Quy tắc chi tiết

### Nhánh (Branching)

- Nhánh chính: `main` (hoặc `master`) luôn ở trạng thái có thể triển khai.
- Phát triển tính năng: nhánh tính năng từ `main`, tên theo mẫu `feature/<mô-đun>-<mô-tả-ngắn>`.
- Sửa lỗi khẩn cấp: `hotfix/<mô-tả>` từ `main` hoặc nhánh release.
- Phiên bản: `release/v1.2.0` khi chuẩn bị triển khai.
- Xoá nhánh tính năng sau khi hợp nhất vào `main`.
- Không đẩy trực tiếp lên `main` (trừ lỗi khẩn cấp đã được phê duyệt).

### Thông điệp commit

Dùng Conventional Commits:

```
<type>(<scope>): <mô tả ngắn gọn>
```

- `feat`: tính năng mới
- `fix`: sửa lỗi
- `docs`: tài liệu
- `style`: định dạng mã (không thay đổi logic)
- `refactor`: tái cấu trúc (không thay đổi chức năng)
- `test`: thêm/sửa test
- `chore`: xây dựng, công cụ, cấu hình

Ví dụ:
- `feat(auth): add refresh token rotation`
- `fix(api): handle expired JWT gracefully`
- `docs(api): update OpenAPI for users endpoint`

Thân commit có thể mô tả chi tiết lý do và cách thay đổi nếu cần.

### Pull request & code review

- Mỗi PR liên kết với một issue hoặc tác vụ.
- PR phải có mô tả: mục đích, thay đổi chính, cách kiểm tra, ảnh chụp màn hình nếu thay đổi giao diện.
- Ít nhất một reviewer phê duyệt trước khi merge.
- CI phải pass đầy đủ (lint, typecheck, test, security scan) trước khi merge.
- Merge qua `squash and merge` hoặc `rebase and merge`, giữ lịch sử `main` sạch sẽ.
- Không tự approve PR của chính mình.

### Tài liệu kiến trúc (ADR)

- Quyết định kiến trúc quan trọng (chọn framework, cơ sở dữ liệu, mô hình xác thực, phân chia service) phải ghi sebagai ADR.
- ADR lưu trong `docs/adr/`, tên file: `<timestamp>-<mô-tả>.md`.
- Mỗi ADR có: tiêu đề, trạng thái, ngữ cảnh, quyết định, hậu quả, lựa chọn đã xem xét.

### Phát hành & phiên bản

- Mỗi release có tag theo SemVer: `v1.0.0`, `v1.1.0`, `v2.0.0`.
- Changelog theo Keep a Changelog, nhóm theo `Added`, `Changed`, `Fixed`, `Removed`, `Security`.
- Xác định rõ bản đang chạy trên production (tag, commit SHA).
- Có quy trình rollback: quay lại tag trước, chạy migration down nếu cần.

## Checklist áp dụng

- [ ] Nhánh chính `main` luôn có thể triển khai, không đẩy trực tiếp.
- [ ] Commit tuân theo Conventional Commits, thông điệp rõ nghĩa.
- [ ] Mọi thay đổi vào `main` qua PR và ít nhất một reviewer phê duyệt.
- [ ] CI pass đầy đủ trước khi merge.
- [ ] Quyết định kiến trúc quan trọng có ADR trong `docs/adr/`.
- [ ] Mỗi release có tag SemVer và changelog.
- [ ] Biết được commit SHA đang chạy trên production.
- [ ] Có quy trình rollback được tài liệu hóa.
- [ ] Nhánh tính năng được xoá sau khi hợp nhất.

## Anti-patterns

- Đẩy trực tiếp lên `main` mà không qua PR/review.
- Commit lớn chứa nhiều mục đích không liên quan.
- Thông điệp commit mơ hồ (`fix`, `update`, `changes`).
- PR không có mô tả, không liên kết issue.
- Merge PR khi CI chưa pass hoặc chưa review.
- Quyết định kiến trúc không được ghi lại (không có ADR).
- Release không có tag/changelog, không biết bản đang chạy.
- Giữ nhánh tính năng tồn tại lâu, gây xung đột lớn khi hợp nhất.

## Mẫu nhanh

Commit message:

```
feat(auth): add refresh token rotation

Implement refresh token rotation with reuse detection to prevent
token theft after rotation. Adds revocation store backed by Redis.

Closes #123
```

Tên nhánh:

```
feature/auth-refresh-token-rotation
fix/api-jwt-expiration-handling
release/v1.2.0
hotfix/security-header-csp
```

ADR file (`docs/adr/20261219000001-choose-axum.md`):

```markdown
# ADR 001: Chọn Axum cho backend Rust

## Trạng thái
Chấp nhận

## Ngữ cảnh
Cần framework web Rust cho microservice, hỗ trợ async, middleware mạnh và hệ sinh thái sqlx/tracing.

## Quyết định
Chọn Axum với Tokio và tower-http.

## Hậu quả
- Ưu tiên: tích hợp tốt với Tokio, middleware tower, comunidad active.
- Rủi ro: ít tài liệu tiếng Việt compared to Actix-web.

## Lựa chọn đã xem xét
- Actix-web: mạnh nhưng hệ sinh thái middleware khác, độ phù hợp với sqlx cần kiểm tra thêm.
```

## Lưu ý / Ghi chú

- Trên Windows, giữ đường dẫn repository không chứa khoảng trắng/ký tự đặc biệt nếu toolchain Rust/Cargo cần.
- `.gitignore` phải chặn `target/`, `node_modules/`, `.env`, secret file, artifact build.
- Khi làm việc trong monorepo, nhánh tính năng có thể ảnh hưởng nhiều service; hãy PR từng service hoặc nhóm logic liên quan.

## Tham chiếu

- Skill liên quan: `microservice-react-rust-postgres`, `cicd-devops`, `testing-qa`, `api-contract-design`
- Tiêu chuẩn: Conventional Commits, SemVer, Keep a Changelog, RFC 8594
