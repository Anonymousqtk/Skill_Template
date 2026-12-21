# Skill: API Contract & Design

## Thông tin skill

| Trường | Giá trị |
|--------|---------|
| ID | `api-contract-design` |
| Phiên bản | `1.0.0` |
| Trạng thái | `stable` |
| Danh mục | `api` |
| Áp dụng cho | `backend`, `frontend`, `fullstack` |
| Lần review cuối | `2026-12-19` |
| Chủ sở hữu | `—` |

## Khi nào dùng

Thiết kế, viết lại hoặc đánh giá hợp đồng API (REST/OpenAPI) giữa các service và giữa frontend/backend trong hệ thống React + Rust + PostgreSQL.

## Khi KHÔNG dùng

API nội bộ không cần công khai hợp đồng (ví dụ script nội bộ dùng một lần) hoặc đang dùng GraphQL/gRPC mà team đã thống nhất quy ước riêng.

## Mục tiêu

Xây dựng API nhất quán, tự mô tả, dễ versioning, xử lý lỗi chuẩn, hỗ trợ phân trang và idempotency, giảm ma sát giữa frontend và backend.

## Nguyên tắc cốt lõi

1. **Hợp đồng trước mã:** định nghĩa OpenAPI/Swagger trước khi triển khai, FE và BE cùng dựa vào hợp đồng này.
2. **REST thực thụ:** dùng phương thức HTTP đúng nghĩa, mã trạng thái chuẩn, URI định danh nguồn lực.
3. **Định dạng thống nhất:** key JSON `camelCase`, thời gian ISO 8601 UTC, tiền tệ là string decimal + mã tiền tệ.
4. **Lỗi chuẩn:** dùng RFC 7807 `application/problem+json`, không lộ chi tiết nội bộ, có correlation ID.
5. **Phân trang & idempotency:** có định nghĩa rõ cho phân trang và khóa idempotency cho mutation.
6. **Versioning rõ ràng:** `/v1` trong đường dẫn hoặc header, có thời gian deprecated.

## Quy tắc chi tiết

### Cấu trúc URL & phương thức

- Route dùng `kebab-case`, số ít cho nguồn lực: `/api/v1/users`, `/api/v1/orders/{orderId}`.
- GET: lấy dữ liệu, không có side effect.
- POST: tạo nguồn lực mới, trả về `201 Created` + `Location` header.
- PUT/PATCH: cập nhật nguồn lực, trả về `200 OK` hoặc `204 No Content`.
- DELETE: xóa, trả về `204 No Content` hoặc `202 Accepted` nếu xóa bất đồng bộ.
- Không dùng verb trong URL (tránh `/api/v1/getUsers`, `/api/v1/deleteOrder`).

### Định dạng dữ liệu

- Key JSON: `camelCase`; query parameter cũng `camelCase` (nếu team đã dùng `snake_case` toàn hệ thống thì giữ, không trộn).
- Thời gian: ISO 8601 UTC (`...Z` hoặc offset rõ); không dùng timestamp Unix nếu không bắt buộc.
- ID: UUID hoặc string ổn định.
- Tiền tệ: `string` dạng decimal + mã tiền tệ ISO 4217 (ví dụ: `{ "amount": "125000.00", "currency": "VND" }`).
- Enum: string ổn định, không đổi nghĩa sau khi công bố.
- Null vs omitted: ghi rõ trong schema OpenAPI; không dùng null cho trường có thể thiếu nếu có thể dùng omitted.

### Phân trang, lọc, sắp xếp

- Phân trang dùng envelope hoặc header (chọn một và nhất quán):
  - Envelope: `{ "data": [...], "meta": { "page": 1, "pageSize": 20, "total": 100 } }`
  - Header: `X-Total-Count`, `Link` (RFC 5988).
- Query phân trang: `page`, `pageSize` (hoặc `limit`, `offset`).
- Lọc: `filter[field]=value` hoặc các tham số rõ ràng (`?status=active&from=2026-01-01`).
- Sắp xếp: `sort=field,-createdAt` (dấu `-` cho giảm dần).
- Giới hạn `pageSize` tối đa (ví dụ: 100) để tránh truy vấn quá lớn.

### Xử lý lỗi

- Dùng RFC 7807 `application/problem+json`:
  ```json
  {
    "type": "https://api.example.com/problems/validation-error",
    "title": "Validation failed",
    "status": 400,
    "detail": "Email đã được sử dụng",
    "instance": "/api/v1/users",
    "correlationId": "c4f4a2b1-9d8e-4f3a-8c2e-1f3a4b5c6d7e",
    "errors": [
      { "field": "email", "message": "Email đã tồn tại" }
    ]
  }
  ```
- Không lộ stack trace, đường dẫn hệ thống, chi tiết DB vào response lỗi cho client.
- Có `correlationId` trong mọi phản hồi lỗi để liên kết với log server-side.
- Mã trạng thái HTTP chuẩn: 400, 401, 403, 404, 409, 422, 429, 500, 503.

### Idempotency

- Mutation (POST/PUT/PATCH/DELETE) hỗ trợ khóa idempotency qua header `Idempotency-Key`.
- Khóa có thời gian sống (TTL), ví dụ: 24 giờ.
- Gọi lại cùng khóa idempotency trả về kết quả giống lệnh đầu tiên, không thực hiện lại side effect.

### Versioning & hủy

- Version trong đường dẫn: `/api/v1/...` hoặc qua header `Accept-Version`.
- Khi thay đổi breaking: tạo version mới, giữ version cũ hoạt động trong thời gian Grace.
- Deprecation có thời hạn, thông báo qua header `Deprecation` và `Sunset` (RFC 8594).
- Không thay đổi ý nghĩa của trường đã công bố; thêm trường mới thì optional.

### Bảo mật API

- Không đưa secret, token, PII vào URL query parameter.
- Rate limiting theo IP/route/account/tenant.
- CORS: explicit allowlist, không dùng `*` khi dùng credentials.
- CSP, security headers được cấu hình ở gateway.

## Checklist áp dụng

- [ ] Có hợp đồng OpenAPI/Swagger cho mọi endpoint công khai.
- [ ] Route dùng `kebab-case`, số ít, không có verb trong URL.
- [ ] Phương thức HTTP đúng ý nghĩa (GET/POST/PUT/PATCH/DELETE).
- [ ] Key JSON `camelCase`, thời gian ISO 8601 UTC, tiền tệ string + mã tiền tệ.
- [ ] Lỗi trả về RFC 7807, không lộ nội bộ, có correlation ID.
- [ ] Có phân trang với giới hạn `pageSize` tối đa.
- [ ] Mutation hỗ trợ idempotency key.
- [ ] Có versioning (`/api/v1`) và chính sách deprecated/sunset.
- [ ] Rate limiting và CORS đã cấu hình ở gateway.
- [ ] Contract test giữa frontend và backend đã chạy trong CI.

## Anti-patterns

- Dùng verb trong URL (`/getUsers`, `/deleteOrder`).
- Trả về `200 OK` với lỗi trong body thay vì mã trạng thái HTTP thích hợp.
- Rò rỉ stack trace hoặc chi tiết DB vào phản hồi lỗi cho client.
- Dùng timestamp Unix chứ không phải ISO 8601 mà không lý do.
- Đổi nghĩa của trường enum đã công bố.
- Không có phân trang, trả về toàn bộ danh sách dữ liệu.
- Không hỗ trợ idempotency cho mutation gây side effect.
- Commit secret hoặc API key vào hợp đồng API/OpenAPI.
- Không có versioning, thay đổi breaking mà không thông báo.

## Mẫu nhanh

OpenAPI fragment (users):

```yaml
openapi: 3.0.3
info:
  title: User Service API
  version: 1.0.0
servers:
  - url: /api/v1
paths:
  /users:
    post:
      summary: Tạo người dùng mới
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/CreateUserRequest'
      responses:
        '201':
          description: Tạo thành công
          headers:
            Location:
              schema:
                type: string
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/UserResponse'
        '400':
          $ref: '#/components/responses/ProblemJson'
        '409':
          $ref: '#/components/responses/ProblemJson'
components:
  schemas:
    CreateUserRequest:
      type: object
      required: [email, password]
      properties:
        email:
          type: string
          format: email
        password:
          type: string
          minLength: 8
    UserResponse:
      type: object
      properties:
        id:
          type: string
          format: uuid
        email:
          type: string
        createdAt:
          type: string
          format: date-time
  responses:
    ProblemJson:
      description: Lỗi chuẩn RFC 7807
      content:
        application/problem+json:
          schema:
            $ref: '#/components/schemas/Problem'
```

RFC 7807 lỗi mẫu:

```json
{
  "type": "https://api.example.com/problems/validation-error",
  "title": "Validation failed",
  "status": 400,
  "detail": "Email đã được sử dụng",
  "instance": "/api/v1/users",
  "correlationId": "c4f4a2b1-9d8e-4f3a-8c2e-1f3a4b5c6d7e",
  "errors": [
    { "field": "email", "message": "Email đã tồn tại" }
  ]
}
```

## Lưu ý / Ghi chú

- Nếu team đã dùng `snake_case` cho JSON key và database column, hãy giữ nhất quán `snake_case` toàn hệ thống, không trộn `camelCase` với `snake_case`.
- Hợp đồng OpenAPI nên được lưu trong repository (`api/` hoặc `docs/api/`) và versioned cùng mã.
- Khi có nhiều service, mỗi service có OpenAPI riêng, gateway tổng hợp nếu cần.

## Tham chiếu

- Skill liên quan: `microservice-react-rust-postgres`, `cicd-devops`, `testing-qa`, `git-workflow`
- Tiêu chuẩn: RFC 7807 (Problem Details), RFC 8594 (Deprecation/Sunset), RFC 5988 (Link), OpenAPI 3.0
