# Skill: Backend — File const dùng chung và migration VIEW cho danh mục cố định

## Thông tin skill

| Trường | Giá trị |
|--------|---------|
| ID | `backend` |
| Phiên bản | `1.1.1` |
| Trạng thái | `stable` |
| Danh mục | `backend` |
| Áp dụng cho | `backend`, `fullstack`, `infra` |
| Lần review cuối | `2026-12-21` |
| Chủ sở hữu | `—` |

## Khi nào dùng

Khi phát triển backend (Node.js, Python, Go, Rust, Java, PHP…) và cần: (1) các giá trị cố định được khai báo trong file const dùng chung cho toàn project, (2) danh mục dữ liệu cố định không có trong database được tạo thành VIEW qua migration, (3) truy vấn database tuân thủ cấu trúc code thống nhất.

## Khi KHÔNG dùng

Dự án chỉ có một service đơn thuần, không cần chia sẻ const giữa các module, và không có danh mục cố định nào.

## Mục tiêu

Tập trung tất cả giá trị cố định (enum, trạng thái, loại, hằng số…) vào file const dùng chung, tránh hard-code; đối với danh mục cố định không có bảng dữ liệu, tạo migration VIEW để truy vấn như bảng thường.

## Nguyên tắc cốt lõi

1. **Const tập trung:** mọi giá trị cố định dùng chung phải nằm trong file const, không hard-code trong service/controller/repository.
2. **Một file const cho toàn project:** không chia nhỏ const theo từng module gây trùng lặp.
3. **Danh mục cố định không có bảng:** tạo migration `CREATE VIEW`, truy vấn qua ORM/query builder như bảng thường.
4. **Truy vấn có cấu trúc:** repository/query layer thống nhất, không viết SQL thô phân tán ở nhiều chỗ.

## Quy tắc chi tiết

### 1. Cấu trúc file const dùng chung

Tất cả giá trị cố định được đặt trong thư mục `src/constants/` (hoặc `app/constants/`, `pkg/constants/` tùy ngôn ngữ):

```
src/constants/
  index.ts            # xuất tất cả const dùng chung
  status.ts           # trạng thái đơn hàng, người dùng, tác vụ…
  type.ts             # loại sản phẩm, loại giao dịch, loại tài khoản…
  role.ts             # vai trò hệ thống
  error.ts            # mã lỗi, thông báo lỗi chuẩn
  pagination.ts       # giới hạn phân trang, default page size
  currency.ts         # mã tiền tệ, tỷ giá cố định (nếu không lấy API)
  view.ts             # tên VIEW và câu lệnh tạo view (liên quan migration)
```

**Ví dụ (TypeScript/Node.js):**

```ts
// src/constants/status.ts
export const ORDER_STATUS = {
  PENDING: "PENDING",
  CONFIRMED: "CONFIRMED",
  SHIPPING: "SHIPPING",
  DELIVERED: "DELIVERED",
  CANCELLED: "CANCELLED",
  REFUNDED: "REFUNDED",
} as const;

export type OrderStatus = (typeof ORDER_STATUS)[keyof typeof ORDER_STATUS];

export const USER_STATUS = {
  ACTIVE: "ACTIVE",
  INACTIVE: "INACTIVE",
  BANNED: "BANNED",
  PENDING_VERIFICATION: "PENDING_VERIFICATION",
} as const;

export const PAYMENT_STATUS = {
  UNPAID: "UNPAID",
  PAID: "PAID",
  FAILED: "FAILED",
  REFUNDED: "REFUNDED",
} as const;
```

```ts
// src/constants/type.ts
export const PRODUCT_TYPE = {
  PHYSICAL: "PHYSICAL",
  DIGITAL: "DIGITAL",
  SERVICE: "SERVICE",
} as const;

export const TRANSACTION_TYPE = {
  DEBIT: "DEBIT",
  CREDIT: "CREDIT",
} as const;

export const ACCOUNT_TYPE = {
  SAVINGS: "SAVINGS",
  CHECKING: "CHECKING",
  CREDIT: "CREDIT",
} as const;
```

```ts
// src/constants/role.ts
export const ROLE = {
  ADMIN: "ADMIN",
  MANAGER: "MANAGER",
  STAFF: "STAFF",
  CUSTOMER: "CUSTOMER",
  GUEST: "GUEST",
} as const;

export type Role = (typeof ROLE)[keyof typeof ROLE];
```

```ts
// src/constants/error.ts
export const ERROR_CODE = {
  NOT_FOUND: "NOT_FOUND",
  VALIDATION_ERROR: "VALIDATION_ERROR",
  UNAUTHORIZED: "UNAUTHORIZED",
  FORBIDDEN: "FORBIDDEN",
  CONFLICT: "CONFLICT",
  INTERNAL_SERVER_ERROR: "INTERNAL_SERVER_ERROR",
} as const;

export const ERROR_MESSAGE = {
  [ERROR_CODE.NOT_FOUND]: "Không tìm thấy tài nguyên yêu cầu",
  [ERROR_CODE.VALIDATION_ERROR]: "Dữ liệu đầu vào không hợp lệ",
  [ERROR_CODE.UNAUTHORIZED]: "Bạn chưa đăng nhập hoặc phiên đã hết hạn",
  [ERROR_CODE.FORBIDDEN]: "Bạn không có quyền thực hiện hành động này",
  [ERROR_CODE.CONFLICT]: "Dữ liệu bị trùng hoặc xung đột",
  [ERROR_CODE.INTERNAL_SERVER_ERROR]: "Có lỗi từ hệ thống, vui lòng thử lại sau",
} as const;
```

```ts
// src/constants/pagination.ts
export const PAGINATION = {
  DEFAULT_PAGE: 1,
  DEFAULT_PAGE_SIZE: 20,
  MAX_PAGE_SIZE: 100,
} as const;
```

```ts
// src/constants/index.ts
export * from "./status";
export * from "./type";
export * from "./role";
export * from "./error";
export * from "./pagination";
export * from "./currency";
export * from "./view";
```

### 2. Sử dụng const trong service/controller/repository

**Không được làm (hard-code):**

```ts
// SAI: hard-code status trong service
if (order.status === "PENDING") {
  // ...
}
if (user.role === "ADMIN") {
  // ...
}
```

**Đúng (dùng const dùng chung):**

```ts
// src/services/order.service.ts
import { ORDER_STATUS, ROLE, ERROR_CODE, ERROR_MESSAGE } from "@/constants";

export class OrderService {
  async confirmOrder(orderId: string, userRole: string) {
    if (userRole !== ROLE.ADMIN && userRole !== ROLE.MANAGER) {
      throw new Error(ERROR_MESSAGE[ERROR_CODE.FORBIDDEN]);
    }

    const order = await this.orderRepository.findById(orderId);
    if (!order) {
      throw new Error(ERROR_MESSAGE[ERROR_CODE.NOT_FOUND]);
    }

    if (order.status !== ORDER_STATUS.PENDING) {
      throw new Error("Đơn hàng không ở trạng thái chờ xác nhận");
    }

    return this.orderRepository.update(orderId, { status: ORDER_STATUS.CONFIRMED });
  }
}
```

### 3. Danh mục cố định không có trong database → tạo VIEW qua migration

Khi có danh mục dữ liệu cố định (ví dụ: danh sách tỉnh thành, loại hình kinh doanh, mã bưu điện, danh mục sản phẩm chuẩn…) nhưng **không có bảng tương ứng trong database**, ta tạo migration `CREATE VIEW` để truy vấn như bảng thường.

#### 3.1 Tạo VIEW qua migration (tham chiếu)

Khi có danh mục dữ liệu cố định (ví dụ: danh sách tỉnh thành, loại hình kinh doanh, mã bưu điện, danh mục sản phẩm chuẩn…) nhưng **không có bảng tương ứng trong database**, ta tạo migration `CREATE VIEW` để truy vấn như bảng thường.

- Quản lý migration (versioning, file up/down, chạy migration, rollback) xem chi tiết tại skill `data-migration-postgres`.
- Backend chỉ tập trung vào: định nghĩa VIEW cho danh mục cố định, truy vấn VIEW qua repository, và không viết SQL thô trong service/controller.

#### 3.2 Ví dụ migration tạo VIEW (PostgreSQL)

```sql
-- migrations/003_create_view_province.sql
-- Danh mục tỉnh thành phố cố định, không có bảng dữ liệu
CREATE OR REPLACE VIEW v_provinces AS
SELECT * FROM (VALUES
  (1, 'Hà Nội', 'HN', 'Miền Bắc'),
  (2, 'TP. Hồ Chí Minh', 'HCM', 'Miền Nam'),
  (3, 'Đà Nẵng', 'DN', 'Miền Trung'),
  (4, 'Hải Phòng', 'HP', 'Miền Bắc'),
  (5, 'Cần Thơ', 'CT', 'Miền Nam')
) AS t(id, name, code, region);
```

```sql
-- migrations/004_create_view_product_category.sql
-- Danh mục sản phẩm chuẩn cố định
CREATE OR REPLACE VIEW v_product_categories AS
SELECT * FROM (VALUES
  (1, 'Điện thoại', 'ELECTRONICS', 1),
  (2, 'Laptop', 'ELECTRONICS', 2),
  (3, 'Áo thun', 'FASHION', 1),
  (4, 'Quần jeans', 'FASHION', 2),
  (5, 'Gạo', 'FOOD', 1),
  (6, 'Nước ngọt', 'FOOD', 2)
) AS t(id, name, category_group, sort_order);
```

Rollback từng VIEW:

```sql
-- down: migrations/003_create_view_province.sql
DROP VIEW IF EXISTS v_provinces;

-- down: migrations/004_create_view_product_category.sql
DROP VIEW IF EXISTS v_product_categories;
```

### 4. Truy vấn database theo cấu trúc code (Repository pattern)

Tất cả truy vấn phải được tập trung trong repository layer, không viết SQL thô trong service/controller.

**Cấu trúc thư mục:**

```
src/
  repositories/
    base.repository.ts          # lớp cơ sở CRUD
    order.repository.ts
    user.repository.ts
    province.repository.ts      # truy vấn VIEW v_provinces
    product_category.repository.ts # truy vấn VIEW v_product_categories
  services/
    order.service.ts
    province.service.ts
  controllers/
    order.controller.ts
    province.controller.ts
```

**Ví dụ repository truy vấn VIEW (TypeScript + Prisma/Raw SQL):**

```ts
// src/repositories/province.repository.ts
import { Pool } from "pg";
import { Province } from "@/types/province";

export class ProvinceRepository {
  constructor(private readonly db: Pool) {}

  async findAll(): Promise<Province[]> {
    const result = await this.db.query(
      `SELECT id, name, code, region FROM v_provinces ORDER BY sort_order ASC, name ASC`
    );
    return result.rows.map((row) => ({
      id: row.id,
      name: row.name,
      code: row.code,
      region: row.region,
    }));
  }

  async findById(id: number): Promise<Province | null> {
    const result = await this.db.query(
      `SELECT id, name, code, region FROM v_provinces WHERE id = $1`,
      [id]
    );
    return result.rows[0] ?? null;
  }

  async findByRegion(region: string): Promise<Province[]> {
    const result = await this.db.query(
      `SELECT id, name, code, region FROM v_provinces WHERE region = $1 ORDER BY name ASC`,
      [region]
    );
    return result.rows.map((row) => ({
      id: row.id,
      name: row.name,
      code: row.code,
      region: row.region,
    }));
  }
}
```

**Ví dụ service sử dụng repository:**

```ts
// src/services/province.service.ts
import { ProvinceRepository } from "@/repositories/province.repository";

export class ProvinceService {
  constructor(private readonly provinceRepository: ProvinceRepository) {}

  async getAllProvinces() {
    return this.provinceRepository.findAll();
  }

  async getProvinceById(id: number) {
    const province = await this.provinceRepository.findById(id);
    if (!province) {
      throw new Error("Không tìm thấy tỉnh/thành phố");
    }
    return province;
  }
}
```

**Ví dụ controller:**

```ts
// src/controllers/province.controller.ts
import { ProvinceService } from "@/services/province.service";

export class ProvinceController {
  constructor(private readonly provinceService: ProvinceService) {}

  async getProvinces(req, res) {
    const provinces = await this.provinceService.getAllProvinces();
    return res.json({ success: true, data: provinces });
  }

  async getProvince(req, res) {
    const id = Number(req.params.id);
    const province = await this.provinceService.getProvinceById(id);
    return res.json({ success: true, data: province });
  }
}
```

### 5. Ví dụ migration cho danh mục phức tạp (joined view)

Nếu danh mục cố định cần kết hợp với dữ liệu thực trong database:

```sql
-- migrations/005_create_view_order_status_summary.sql
CREATE OR REPLACE VIEW v_order_status_summary AS
SELECT
  o.status,
  COUNT(*) AS total_orders,
  SUM(o.total_amount) AS total_revenue
FROM orders o
GROUP BY o.status;
```

### 6. Quy tắc đặt tên const và view

| Thành phần | Quy tắc | Ví dụ |
|------------|---------|-------|
| File const | `kebab-case`, đơn số | `status.ts`, `role.ts`, `error.ts` |
| Tên const | `UPPER_SNAKE_CASE` | `ORDER_STATUS`, `USER_ROLE` |
| Kiểu TypeScript | `PascalCase` | `OrderStatus`, `UserRole` |
| VIEW | `v_<tên_danh_mục>` | `v_provinces`, `v_product_categories` |
| Materialized VIEW | `mv_<tên_danh_mục>` | `mv_provinces` |
| Migration file | `<số>_<mô_tạo>.sql` | `003_create_view_province.sql` |

### 7. API endpoint trả về kiểu generic object (generic response wrapper)

Mọi API endpoint nên trả về đối tượng phản hồi có kiểu generic `ApiResponse<T>` để sau này dễ customize mã trạng thái, thông điệp, metadata và kiểu dữ liệu trả về theo từng endpoint, không bị khóa vào một cấu trúc cứng.

#### 7.1 Định nghĩa kiểu generic phản hồi

```ts
// src/types/api-response.ts
export interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data?: T;
  error?: {
    code: string;
    message: string;
    details?: unknown;
  };
  meta?: {
    page?: number;
    pageSize?: number;
    total?: number;
    totalPages?: number;
  };
}

export type PaginatedApiResponse<T> = ApiResponse<T[]> & {
  meta: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
  };
};
```

#### 7.2 Helper tạo phản hồi tập trung

```ts
// src/utils/response.ts
import { ApiResponse } from "@/types/api-response";

export function createResponse<T>(
  data: T,
  options?: { message?: string; meta?: ApiResponse<T>["meta"] }
): ApiResponse<T> {
  return {
    success: true,
    message: options?.message,
    data,
    meta: options?.meta,
  };
}

export function createErrorResponse(
  code: string,
  message: string,
  options?: { details?: unknown; statusCode?: number }
) {
  return {
    success: false,
    error: { code, message, details: options?.details },
    statusCode: options?.statusCode ?? 500,
  };
}
```

#### 7.3 Sử dụng trong controller

```ts
// src/controllers/province.controller.ts
import { createResponse, createErrorResponse } from "@/utils/response";
import { ProvinceService } from "@/services/province.service";
import { Province } from "@/types/province";
import { ApiResponse } from "@/types/api-response";

export class ProvinceController {
  constructor(private readonly provinceService: ProvinceService) {}

  async getProvinces(req, res) {
    const provinces = await this.provinceService.getAllProvinces();
    const response: ApiResponse<Province[]> = createResponse(provinces, {
      message: "Lấy danh sách tỉnh thành công",
    });
    return res.status(200).json(response);
  }

  async getProvince(req, res) {
    const id = Number(req.params.id);
    const province = await this.provinceService.getProvinceById(id);
    if (!province) {
      const error = createErrorResponse("NOT_FOUND", "Không tìm thấy tỉnh/thành phố", {
        statusCode: 404,
      });
      return res.status(error.statusCode).json(error);
    }
    const response: ApiResponse<Province> = createResponse(province, {
      message: "Lấy chi tiết tỉnh thành công",
    });
    return res.status(200).json(response);
  }
}
```

#### 7.4 Lợi ích

- Kiểu dữ liệu `data` được suy luận riêng cho từng endpoint qua generic `T`, không phải kiểu chung chung.
- Dễ bổ sung `meta` (phân trang), `error` chuẩn và thông điệp tùy chỉnh sau này mà không ảnh hưởng các endpoint khác.
- Đáp ứng yêu cầu customize phản hồi và loại dữ liệu trả về theo từng API.

### 8. Mỗi endpoint có schema request và response rõ ràng

Mọi endpoint phải định nghĩa rõ schema cho cả body đầu vào (request) và đối tượng trả về (response) để tự tài liệu hóa, kiểm tra kiểu và kiểm thử hợp đồng API.

#### 8.1 Định nghĩa schema kèm kiểu TypeScript

```ts
// src/types/province.ts
export interface Province {
  id: number;
  name: string;
  code: string;
  region: string;
}

// Request schema: query params cho danh sách tỉnh
export interface ListProvincesRequest {
  page?: number;
  pageSize?: number;
  region?: string;
}

// Response schema: riêng cho từng endpoint, dùng generic ApiResponse<T>
export type ListProvincesResponse = ApiResponse<Province[]>;
export type GetProvinceResponse = ApiResponse<Province>;
```

#### 8.2 Áp dụng schema trong controller

```ts
// src/controllers/province.controller.ts
import { Request, Response } from "express";
import { createResponse, createErrorResponse } from "@/utils/response";
import { ProvinceService } from "@/services/province.service";
import { Province, ListProvincesRequest, ListProvincesResponse, GetProvinceResponse } from "@/types/province";
import { ApiResponse } from "@/types/api-response";

export class ProvinceController {
  constructor(private readonly provinceService: ProvinceService) {}

  async getProvinces(req: Request<{}, {}, {}, ListProvincesRequest>, res: Response<ListProvincesResponse>) {
    const { page = 1, pageSize = 20, region } = req.query;
    const provinces = await this.provinceService.getAllProvinces({ page, pageSize, region });
    const response: ListProvincesResponse = createResponse(provinces.data, {
      message: "Lấy danh sách tỉnh thành công",
      meta: provinces.meta,
    });
    return res.status(200).json(response);
  }

  async getProvince(req: Request<{ id: string }>, res: Response<GetProvinceResponse>) {
    const id = Number(req.params.id);
    const province = await this.provinceService.getProvinceById(id);
    if (!province) {
      const error = createErrorResponse("NOT_FOUND", "Không tìm thấy tỉnh/thành phố", { statusCode: 404 });
      return res.status(error.statusCode).json(error);
    }
    const response: GetProvinceResponse = createResponse(province, { message: "Lấy chi tiết tỉnh thành công" });
    return res.status(200).json(response);
  }
}
```

#### 8.3 Quy tắc

- Mỗi endpoint có riêng schema request (query/params/body) và response (kiểu `data` trong `ApiResponse<T>`).
- Không dùng `any` hoặc `object` chung chung cho request/response schema.
- Schema response được suy luận từ generic `T`, không hard-code kiểu chung.
- Validation body request phải tuân theo schema đã định nghĩa (ví dụ: Zod, Joi, class-validator tùy framework).

## Checklist áp dụng

Checklist trước khi coi là hoàn thành:

- [ ] Mọi giá trị cố định (enum, trạng thái, loại, vai trò, mã lỗi…) nằm trong file const dùng chung, không hard-code.
- [ ] Có file `index.ts` xuất tất cả const, import từ một nơi duy nhất.
- [ ] Danh mục cố định không có bảng đã có migration `CREATE VIEW`.
- [ ] Migration có file rollback (`DROP VIEW`).
- [ ] Truy vấn VIEW được viết trong repository, không phân tán trong service/controller.
- [ ] Tên VIEW tuân thủ quy ước `v_<tên>`.
- [ ] Kiểu TypeScript từ const được định nghĩa (`as const` + `typeof`).
- [ ] Không viết SQL thô trực tiếp trong service/controller.
- [ ] Mọi API endpoint trả về đối tượng generic `ApiResponse<T>` thay vì trả về thô dữ liệu.
- [ ] Kiểu `data` trong phản hồi được suy luận riêng theo từng endpoint (generic `T`).
- [ ] Có hàm helper tạo response thành công và response lỗi tập trung ở một nơi (`src/utils/response.ts`).
- [ ] Phản hồi lỗi có mã lỗi (`code`), thông điệp và status code HTTP phù hợp.
- [ ] Mỗi endpoint có schema request (query/params/body) và response (`ApiResponse<T>`) rõ ràng, riêng biệt.
- [ ] Không dùng `any` hoặc `object` chung chung cho request/response schema.
- [ ] Validation body request tuân theo schema đã định nghĩa.

## Anti-patterns

- Hard-code status/role/type trong service: `if (status === "PENDING")`.
- Định nghĩa const riêng lẻ trong mỗi module/file service.
- Viết SQL thô trong controller hoặc service thay vì repository.
- Tạo bảng tạm thời cho dữ liệu cố định thay vì dùng VIEW/migration.
- Thiếu migration rollback cho VIEW.
- Đặt tên const không nhất quán (kể cả `UPPER_SNAKE_CASE` và `camelCase` lẫn lộn).
- Trả về thô dữ liệu từ controller (`res.json(rows)`) không bao bọc trong đối tượng phản hồi chuẩn.
- Dùng kiểu `any` hoặc `object` chung chung cho `data` thay vì generic `T`.
- Viết lại cấu trúc phản hồi (success/message/data) ở mỗi controller thay dùng helper tập trung.
- Không định nghĩa schema request/response cho endpoint, dẫn đến kiểu dữ liệu không ràng buộc và khó kiểm thử.

## Mẫu nhanh

```ts
// src/constants/status.ts
export const ORDER_STATUS = {
  PENDING: "PENDING",
  CONFIRMED: "CONFIRMED",
  SHIPPED: "SHIPPED",
  DELIVERED: "DELIVERED",
  CANCELLED: "CANCELLED",
} as const;

export type OrderStatus = typeof ORDER_STATUS[keyof typeof ORDER_STATUS];
```

```sql
-- migrations/003_create_view_province.sql
CREATE OR REPLACE VIEW v_provinces AS
SELECT * FROM (VALUES
  (1, 'Hà Nội', 'HN', 'Miền Bắc'),
  (2, 'TP. Hồ Chí Minh', 'HCM', 'Miền Nam')
) AS t(id, name, code, region);
```

```ts
// src/repositories/province.repository.ts
const result = await db.query(`SELECT * FROM v_provinces ORDER BY name ASC`);
```

## Lưu ý / Ghi chú

- VIEW thường dùng cho dữ liệu chỉ đọc; nếu cần ghi dữ liệu vào danh mục cố định, cân nhắc tạo bảng thực và seed data qua migration.
- Materialized VIEW cần `REFRESH MATERIALIZED VIEW` định kỳ nếu dữ liệu dưới lying thay đổi.
- Khi đổi giá trị const, cần kiểm tra tất cả chỗ sử dụng và cập nhật migration nếu const liên quan đến VIEW.

## Tham chiếu

- Skill liên quan: `data-migration-postgres` (quản lý migration PostgreSQL), `api-contract-design`
- Tiêu chuẩn ngoại bộ: PostgreSQL CREATE VIEW, Repository pattern, SOLID