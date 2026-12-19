# Skill: Dữ liệu & Migration (PostgreSQL)

## Thông tin skill

| Trường | Giá trị |
|--------|---------|
| ID | `data-migration-postgres` |
| Phiên bản | `1.0.0` |
| Trạng thái | `stable` |
| Danh mục | `devops` |
| Áp dụng cho | `backend`, `fullstack`, `infra` |
| Lần review cuối | `2026-12-19` |
| Chủ sở hữu | `—` |

## Khi nào dùng

Thiết kế, vận hành và bảo trì PostgreSQL trong dự án Rust/Axum + React. Áp dụng khi cần migration schema, sao lưu phúc hồi, PITR (point-in-time recovery), tối ưu truy vấn và quản lý kết nối database.

## Khi KHÔNG dùng

Chỉ sử dụng SQLite/file-local, không có PostgreSQL, hoặc chưa có môi trường staging để kiểm thử migration trước production.

## Mục tiêu

Đảm bảo dữ liệu an toàn, nhất quán, có thể khôi phục khi sự cố; migration schema được versioned, kiểm thử và không làm gián đoạn dịch vụ.

## Nguyên tắc cốt lõi

1. **Migration versioned:** mọi thay đổi schema được ghi thành file migration, chạy theo thứ tự, có thể rollback (up/down).
2. **Không migrate tự động khi boot:** migration chạy dưới dạng job riêng, kiểm tra tính tương thích trước khi áp dụng production.
3. **Sao lưu định kỳ:** backup toàn bộ database định kỳ, kiểm tra phúc hồi định kỳ.
4. **PITR:** hỗ trợ khôi phục đến một thời điểm trước sự cố (WAL archiving).
5. **Tối ưu truy vấn:** index phù hợp, tránh N+1, EXPLAIN ANALYZE truy vấn chậm.
6. **Quản lý kết nối:** dùng connection pool (Pool trong Rust), giới hạn số kết nối tránh oversubscription PostgreSQL.

## Quy tắc chi tiết

### Migration schema

- Mỗi migration là file SQL độc lập, đặt tên theo timestamp (`YYYYMMDDHHMMSS_mo_ta.sql`).
- Mỗi file migration phải khai báo đầy đủ thông tin trong header comment:
  - `version`: tên phiên bản migration (ví dụ: `003`, `20261219080000`).
  - `mô tả`: mô tả ngắn gọn mục đích migration (ví dụ: `tạo view v_provinces`).
  - `hành động`: `up` (áp dụng) và `down` (rollback).
- Mỗi migration phải có cặp `up` (áp dụng) và `down` (rollback) trong cùng file hoặc file riêng.
- Kiểm tra migration trên staging trước production; không migration thủ công trên production.
- Migration không phá vỡ dữ liệu (không xóa cột/bảng đang dùng mà chưa chuẩn bị dịch vụ).
- Sử dụng transaction cho migration (PostgreSQL hỗ trợ DDL trong transaction).
- Dùng `IF NOT EXISTS` / `IF EXISTS` khi thích hợp để migration idempotent.
- Lưu bản snapshot schema trước khi migration production lớn.

### Backup

- Backup full định kỳ (hàng ngày, hàng tuần) với pg_dump hoặc pg_basebackup.
- Lưu backup ở nơi khác với database server (offsite/object storage).
- Mã hóa backup nếu chứa dữ liệu nhạy cảm.
- Giữ lịch sử backup đủ lâu theo chính sách bảo lưu (retention).
- Kiểm tra file backup không bị hỏng (checksum, restore test).

### PITR (Point-in-Time Recovery)

- Bật `archive_mode = on` và `archive_command` để lưu WAL segment đến archive storage.
- Thiết lập `wal_level = replica` (tối thiểu) để hỗ trợ replication và PITR.
- Lưu `base backup` định kỳ làm cơ sở cho PITR.
- Khôi phục PITR: khôi phục base backup + replay WAL đến `recovery_target_time` trước sự cố.
- Kiểm tra PITR định kỳ trên môi trường staging.
- Không dùng PITR thay thế cho backup logical (pg_dump) — hai phương pháp bổ sung nhau.

### PostgreSQL vận hành

- Connection pool: Rust `sqlx`/`tokio-postgres` pool với `max_size` phù hợp, không vượt quá `max_connections` PostgreSQL.
- Partitioning cho bảng lớn (time-based partitioning).
- Monitoring DB: connections, cache hit ratio, dead tuples, replication lag (nếu có replica).
- Xử lý conflict/deadlock: retry transaction, tránh transaction dài.
- Tối ưu truy vấn chi tiết (`EXPLAIN ANALYZE`, index, N+1) xem skill `data-analysis-evaluation-sql`.

### Data migration (dữ liệu, không chỉ schema)

- Migration dữ liệu (backfill) chạy riêng, kiểm tra trên bản sao production.
- Không chạy migration dữ liệu lớn trong giờ cao điểm.
- Có kế hoạch rollback dữ liệu (snapshot trước khi backfill).
- Xác thực dữ liệu sau migration (count, checksum, sample).

## Checklist áp dụng

- [ ] Mỗi thay đổi schema có file migration versioned (up/down).
- [ ] File migration có header comment: `version`, `mô tả`, `hành động` (up/down).
- [ ] Migration được kiểm thử trên staging trước production.
- [ ] Không migrate tự động khi ứng dụng boot.
- [ ] Backup full định kỳ và lưu offsite.
- [ ] Đã kiểm tra phúc hồi backup (restore test).
- [ ] PITR được cấu hình (archive_mode, archive_command, base backup).
- [ ] Đã kiểm tra PITR khôi phục đến thời điểm trước sự cố.
- [ ] Index phù hợp cho cột where/join, tránh N+1.
- [ ] `EXPLAIN ANALYZE` truy vấn chậm, tối ưu theo kết quả.
- [ ] Connection pool cấu hình phù hợp, không vượt quá `max_connections`.
- [ ] Vacuum/analyze định kỳ, theo dõi table bloat.
- [ ] Không ghi secret vào migration SQL hoặc log.

## Anti-patterns

- Chỉ backup file SQL mà không kiểm tra restore.
- Chạy migration tự động khi ứng dụng khởi động production.
- Migration xóa cột/bảng mà dịch vụ còn đang dùng.
- Không dùng index, quét toàn bảng trên bảng lớn.
- Connection pool không giới hạn, gây vượt quá `max_connections`.
- Transaction quá dài, gây deadlock/block.
- Không bật PITR/WAL archive, chỉ khôi phục được đến thời điểm backup cuối.
- Lưu secret/password trực tiếp trong migration SQL.
- Chạy backfill dữ liệu lớn trong giờ cao điểm mà không kiểm tra.
- Migration file thiếu header comment (`version`, `mô tả`, `hành động`).

## Mẫu nhanh

Tên file migration:

```
20261219080000_create_orders_table.sql
```

Nội dung migration (up/down):

```sql
-- version: 001
-- mô tả: tạo bảng orders
-- hành động: up (tạo bảng), down (xóa bảng)

-- up
CREATE TABLE IF NOT EXISTS orders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL,
    status VARCHAR(32) NOT NULL DEFAULT 'pending',
    total_cents BIGINT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_orders_user_id ON orders(user_id);
CREATE INDEX IF NOT EXISTS idx_orders_created_at ON orders(created_at);

-- down
DROP INDEX IF EXISTS idx_orders_created_at;
DROP INDEX IF EXISTS idx_orders_user_id;
DROP TABLE IF EXISTS orders;
```

pg_basebackup + PITR archive_command (postgresql.conf):

```
archive_mode = on
archive_command = 'cp %p /mnt/wal_archive/%f'
wal_level = replica
```

Connection pool (Rust sqlx):

```rust
let pool = sqlx::postgres::PgPoolOptions::new()
    .max_connections(10)
    .connect(&database_url)
    .await?;
```

EXPLAIN ANALYZE:

```sql
EXPLAIN (ANALYZE, BUFFERS) SELECT * FROM orders WHERE user_id = $1 AND created_at > $2;
```

## Lưu ý / Ghi chú

- PITR cần dung lượng lưu WAL archive; theo dõi dung lượng và xóa WAL cũ theo chính sách retention.
- Backup logical (`pg_dump`) và backup physical (`pg_basebackup` + PITR) dùng cùng lúc để an toàn tối đa.
- Migration dữ liệu lớn nên chia nhỏ batch để không khóa bảng lâu.
- Khi dùng replication, đọc từ replica có thể bị stale (replication lag).

## Tham chiếu

- Skill liên quan: `microservice-react-rust-postgres`, `monitoring-observability`, `cicd-devops`, `security-best-practices`
- Tiêu chuẩn: PostgreSQL documentation, pg_dump/pg_basebackup, PITR
