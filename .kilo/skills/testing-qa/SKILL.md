# Skill: Testing & QA

## Thông tin skill

| Trường | Giá trị |
|--------|---------|
| ID | `testing-qa` |
| Phiên bản | `1.0.0` |
| Trạng thái | `stable` |
| Danh mục | `testing` |
| Áp dụng cho | `fullstack`, `backend`, `frontend` |
| Lần review cuối | `2026-12-19` |
| Chủ sở hữu | `—` |

## Khi nào dùng

Thiết lập, viết hoặc đánh giá tự động hóa kiểm thử cho hệ thống React + Rust + PostgreSQL, từ đơn vị đến tổng thể (E2E).

## Khi KHÔNG dùng

Kiểm thử thủ công một lần Cho tính năng prototyping ngắn hạn mà không cần tái sử dụng.

## Mục tiêu

Đảm bảo chất lượng mã, độ tin cậy hệ thống và phát hiện lỗi sớm thông qua tháp kiểm thử (test pyramid) và tiêu chí rõ ràng theo tầng.

## Nguyên tắc cốt lõi

1. **Tháp kiểm thử:** nhiều test đơn vị (unit) > ít test tích hợp (integration) > ít nhất test tổng thể (E2E).
2. **Test hành vi, không test triển khai:** kiểm tra kết quả/hành vi, không phụ thuộc vào chi tiết bên trong.
3. **Độc lập, tính lặp lại:** mỗi test chạy độc lập, không phụ thuộc thứ tự, không phụ thuộc dịch vụ bên ngoài thật nếu không cần.
4. **Test cả đường thất bại:** kiểm tra lỗi, đầu vào không hợp lệ, điều kiện xa lạ, không chỉ đường hài lệch.
5. **Coverage theo rủi ro:** không theo số liệu coverage toàn repo, mà tập trung coverage cho module rủi ro cao (auth, thanh toán, dữ liệu nhạy cảm).

## Quy tắc chi tiết

### Phân loại kiểm thử

| Loại | Mục đích | Công cụ khuyến nghị | Vị trí |
|------|----------|---------------------|--------|
| Unit | Kiểm tra hàm, module đơn vị độc lập | Vitest (FE), `cargo test` + `proptest`/`mockall` (BE) | `*.test.tsx`, `src/**/tests/` |
| Integration | Kiểm tra sự phối hợp giữa module, DB thật/test container | `sqlx::test`, testcontainers, Vitest + MSW | `tests/`, `integration/` |
| Contract | Kiểm tra hợp đồng API giữa FE và BE | OpenAPI validator, MSW, Pact | `tests/contract/` |
| E2E | Kiểm tra luồng người dùng thực qua trình duyệt | Playwright | `e2e/` |
| Performance | Kiểm tra tải, phản hồi | k6, k6 browser, cargo bench | `perf/` |
| Accessibility | Kiểm tra WCAG | axe-core, playwright-axe | kèm test FE |

### Quy tắc viết test

- Mỗi test có tên mô tả hành vi: `rejects_expired_token`, `returns_404_when_user_not_found`.
- Sử dụng fixture/dữ liệu xác định (deterministic fixture), không dùng dữ liệu ngẫu nhiên không kiểm soát.
- Mock dịch vụ bên ngoài (email, SMS, payment gateway) trong unit/integration test.
- Test database dùng container riêng hoặc schema tách biệt, không dùng database production.
- Test authz negative: không phải owner, không phải tenant, IDOR, role không đủ quyền.
- Test JWT: `none` alg, `exp` hết hạn, `aud`/`iss` không khớp, `kid` không hợp lệ.
- Không nuốt lỗi im lặng; test phải kiểm tra cả đường lỗi và thông báo lỗi.

### Coverage & ngưỡng

- Coverage không thay thế chất lượng test; đặt ngưỡng theo rủi ro module, không theo toàn repo.
- Module auth, thanh toán, dữ liệu PII: coverage cao (≥ 80% nhánh).
- Module boilerplate, UI display thuần: coverage thấp hơn được chấp nhận.
- Báo cáo coverage lưu làm artifact của CI.

### Testing theo tầng

#### Backend Rust

- Unit: hàm xử lý logic, validation, mã hóa.
- Integration: endpoint Axum với DB test container, repository với SQL thật.
- Test failure path: timeout, DB lỗi, service bên ngoài không phản hồi.
- Idempotency test: gọi mutation hai lần, kết quả giống nhau.

#### Frontend React

- Unit: hook, utility, reducer.
- Component: React Testing Library, kiểm tra render, sự kiện, trạng thái loading/error/empty.
- MSW: mock API response, không gọi API thật trong test unit/component.
- E2E: Playwright kiểm tra luồng đăng nhập, tạo đơn hàng, thanh toán (dùng môi trường staging/test).
- A11y: axe-core kiểm tra contrast, label, keyboard navigation trong component test.

## Checklist áp dụng

- [ ] Có test đơn vị cho logic nghiệp vụ quan trọng.
- [ ] Có test tích hợp cho endpoint và persistence (DB test container).
- [ ] Có test hợp đồng (contract) giữa frontend và backend.
- [ ] Có test E2E cho luồng quan trọng (đăng nhập, giao dịch chính).
- [ ] Test authz negative (IDOR, tenant, role) đã được viết.
- [ ] Test đường thất bại (lỗi DB, timeout, đầu vào không hợp lệ) đã được viết.
- [ ] Coverage báo cáo được sinh ra và lưu làm artifact CI.
- [ ] Kiểm tra accessibility (axe) đã được tích hợp vào test frontend.
- [ ] Dữ liệu test xác định, không phụ thuộc dữ liệu production.
- [ ] Test không phụ thuộc thứ tự chạy, có thể chạy song song.

## Anti-patterns

- Chỉ test đường hài lệch, không kiểm tra lỗi và trường hợp xa lạ.
- Dùng database production trong test tự động.
- Test phụ thuộc thứ tự chạy hoặc trạng thái chia sẻ giữa các test.
- Mock quá kỹ dẫn đến không kiểm tra sự tương tác thực.
- Chasing 100% coverage trên mã boilerplate thay vì tập trung rủi ro.
- Bỏ qua test E2E cho luồng chính quy tiền.
- Không kiểm tra authz ở server-side (chỉ test ở frontend).
- Test chạy chậm, làm chậm pipeline CI.

## Mẫu nhanh

Rust integration test:

```rust
#[sqlx::test]
async fn rejects_expired_token(pool: sqlx::PgPool) -> Result<(), sqlx::Error> {
    let repo = UserRepository::new(pool);
    let token = create_expired_token();

    let result = repo.validate_token(&token).await;

    assert!(result.is_err());
    assert_eq!(result.unwrap_err(), AuthError::TokenExpired);
    Ok(())
}
```

React component test:

```tsx
import { render, screen } from '@testing-library/react';
import { LoginForm } from './LoginForm';

test('shows error when login fails', async () => {
  render(<LoginForm />);
  await user.type(screen.getByLabelText(/email/i), 'user@example.com');
  await user.type(screen.getByLabelText(/password/i), 'wrong');
  await user.click(screen.getByRole('button', { name: /sign in/i }));
  await screen.findByText(/invalid credentials/i);
});
```

Playwright E2E:

```typescript
test('user can sign in and view dashboard', async ({ page }) => {
  await page.goto('/login');
  await page.fill('[name="email"]', 'user@example.com');
  await page.fill('[name="password"]', 'password123');
  await page.click('button:has-text("Sign in")');
  await expect(page).toHaveURL('/dashboard');
  await expect(page.getByRole('heading', { name: /dashboard/i })).toBeVisible();
});
```

## Lưu ý / Ghi chú

- Test performance chỉ chạy trong môi trường staging, không làm chậm CI quá mức.
- Kết quả test phải được lưu làm artifact và có thể truy xuất lại sau mỗi build.
- Khi thêm tính năng mới, phải có test tương ứng trước khi merge (DoD).

## Tham chiếu

- Skill liên quan: `microservice-react-rust-postgres`, `cicd-devops`, `api-contract-design`
- Tiêu chuẩn: ISTQB, OWASP ASVS 5.0.0 (kiểm thử bảo mật), WCAG 2.2 AA
