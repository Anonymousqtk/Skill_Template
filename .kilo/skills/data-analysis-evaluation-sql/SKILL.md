# Skill: Phân tích, Đánh giá Dữ liệu & Truy vấn SQL

## Thông tin skill

| Trường | Giá trị |
|--------|---------|
| ID | `data-analysis-evaluation-sql` |
| Phiên bản | `1.0.0` |
| Trạng thái | `stable` |
| Danh mục | `devops` |
| Áp dụng cho | `backend`, `fullstack`, `infra` |
| Lần review cuối | `2026-12-19` |
| Chủ sở hữu | `—` |

## Khi nào dùng

- Cần trả lời câu hỏi về dữ liệu: KPI, báo cáo, auditing, hiệu suất nghiệp vụ, chất lượng dữ liệu.
- Phân tích/đánh giá một nghiệp vụ hoặc một kết quả truy vấn bằng dữ liệu thật.
- Cần viết, kiểm chứng, đánh giá hoặc tối ưu câu lệnh SQL (PostgreSQL là ví dụ chính; ghi chú khác DB).
- Cần đánh giá chất lượng truy vấn (số dòng, thời gian, plan) trước khi đưa vào production.

## Khi KHÔNG dùng

- Chỉ cần sửa logic trong code application mà không cần dữ liệu quan hệ.
- Không có quyền truy cập database: phải xin permission read-only trước; không tự suy luận dữ liệu.
- Dữ liệu đơn giản (file nhỏ/CSV một cột): dùng công cụ phù hợp thay vì kéo về SQL.

## Mục tiêu

Trả lời câu hỏi dữ liệu **chính xác, tái lập, có kiểm chứng**; tối ưu truy vấn **có đo lường** và không làm hại hệ thống/người dùng.

## Nguyên tắc cốt lõi

1. **Câu hỏi trước, schema sau:** viết rõ metric (tử số/mẫu số), khoảng thời gian, bộ lọc và grain (mỗi dòng là gì).
2. **Mặc định read-only:** phân tích dùng role/connection chỉ đọc; không `UPDATE`/`DELETE`/`DROP` trong lúc phân tích.
3. **Xác nhận grain và join:** kiểm tra số dòng trước/sau join để tránh fan-out làm sai tổng.
4. **Đo lường trước khi tối ưu:** không tối ưu theo cảm tính; dùng `EXPLAIN (ANALYZE, BUFFERS)` và thời gian thực.
5. **NULL, timezone, ngày tháng phải xử lý tường minh:** không giả định DB múi giờ hay cách `NULL` được tính.
6. **Truy vấn tái lập:** dùng tham số, ghi rõ version dữ liệu/thời điểm chạy; không hard-code secret.
7. **Tách exploration khỏi production query:** exploration dùng `LIMIT`/sample; query production cần review và kiểm tra cost.
8. **Kết quả phải được sanity check:** tổng chi tiết khớp tổng header, đối chiếu nguồn độc lập, kiểm tra outlier.

## Quy tắc chi tiết

### Xác định vấn đề và phạm vi

- Viết 1-3 câu: câu hỏi, metric định nghĩa (công thức), thời gian, phạm vi (database/schema/bảng), điều kiện loại trừ.
- Xác định "source of truth" và grain: ví dụ 1 dòng `orders` = 1 đơn, không phải 1 dòng trên bảng chi tiết.
- Phân biệt metric đã có định nghĩa với metric cần hỏi lại; không tự đổi định nghĩa giữa các lần chạy.
- Ghi rõ assumption và limitation ngay trong báo cáo.

### Khám phá schema và dữ liệu

- Dùng `information_schema`/`pg_catalog` để liệt kê cột, kiểu, `NULL`, PK/FK, comment.
- Kiểm tra số dòng và phân bố trước khi truy vấn toàn bảng; dùng `LIMIT`/sample cho exploration.
- Không dùng `SELECT *` trên bảng lớn/lưới wide; chỉ chọn cột cần.
- Xác định index/PK để hiểu khả năng duy nhất và join key.

Ví dụ:

```sql
SELECT table_schema, table_name, column_name, data_type, is_nullable
FROM information_schema.columns
WHERE table_schema = 'public'
ORDER BY table_name, ordinal_position;
```

```sql
SELECT relname, n_live_tup
FROM pg_stat_user_tables
ORDER BY n_live_tup DESC;
```

`n_live_tup` là ước lượng; nếu cần chính xác dùng `COUNT(*)` trên bảng nhỏ hoặc `pg_class.reltuples` như chỉ báo.

### Kiểm tra chất lượng dữ liệu (data quality)

Chạy các kiểm tra trước khi tin kết quả phân tích:

- `NULL`: đếm cột bắt buộc, cột dùng để join/group.
- Trùng khóa: group theo khóa và `HAVING COUNT(*) > 1`.
- Orphan: left join để bảng con không khớp bảng cha.
- Giá trị rơi khỏi khoảng/domain: date ngoài kỳ, âm/số âm, status lạ.
- Nhất quán giữa các bảng: tổng chi tiết vs tổng header, timestamp `updated_at >= created_at`.
- Ngoại lệ/outlier: phân bố, percentile, so sánh với kỳ trước; không tự xóa mà phải ghi nhận.

Ví dụ:

```sql
SELECT
    COUNT(*) AS total_rows,
    COUNT(*) FILTER (WHERE user_id IS NULL) AS null_user_id,
    COUNT(*) FILTER (WHERE created_at IS NULL) AS null_created_at
FROM orders;
```

```sql
SELECT user_id, created_at, COUNT(*) AS n
FROM orders
GROUP BY user_id, created_at
HAVING COUNT(*) > 1
ORDER BY n DESC
LIMIT 100;
```

```sql
SELECT o.id
FROM orders o
LEFT JOIN users u ON u.id = o.user_id
WHERE u.id IS NULL
LIMIT 100;
```

### Truy vấn phân tích đúng

- **Aggregation:** dùng `GROUP BY` đúng grain; `COUNT(*)` đếm dòng, `COUNT(col)` đếm non-null; `COUNT(DISTINCT col)` cho số giá trị khác nhau (cẩn thận hiệu năng).
- **NULL:** `SUM` bỏ qua NULL, `AVG` bỏ qua NULL; nếu cần coi NULL là 0 dùng `COALESCE` và nói rõ ý nghĩa.
- **Join:** chọn `INNER`/`LEFT` theo nghiệp vụ; với `LEFT JOIN`, điều kiện lọc bảng right thường phải đặt trong `ON` nếu muốn giữ dòng trái.
- **Fan-out:** join nhiều bảng 1-n có thể nhân dòng; so sánh `COUNT` trước/sau hoặc pre-aggregate rồi mới join.
- **Lần mới nhất theo mỗi entity:** dùng `DISTINCT ON` (PostgreSQL) hoặc `ROW_NUMBER()` (chuẩn, portable).
- **Window function:** `ROW_NUMBER`, `LAG/LEAD`, `SUM() OVER` cho chạy tích lũy/tăng giảm; đặt `ORDER BY` và frame rõ ràng.
- **Ngày/thời gian:** dùng múi giờ tường minh; `date_trunc` với timezone; tránh so sánh timestamp naive với kỳ UTC.
- **Conditional aggregation:** pivot nhanh bằng `FILTER`/case khi cần nhiều cột metric.
- **Pagination:** với bảng lớn dùng keyset (`WHERE (created_at, id) > ($1, $2)`) thay vì `OFFSET` lớn.
- **CTE:** dùng để đọc hiểu/tách bước; CTE không tự động in-memory; đừng giả định nó luôn nhanh hơn subquery.

Ví dụ tổng hợp theo ngày (PostgreSQL):

```sql
SELECT
    date_trunc('day', created_at AT TIME ZONE 'UTC') AS day,
    COUNT(*) AS orders,
    SUM(total_cents) / 100.0 AS revenue
FROM orders
WHERE created_at >= TIMESTAMPTZ '2026-12-01 00:00:00+00'
  AND created_at <  TIMESTAMPTZ '2027-01-01 00:00:00+00'
GROUP BY 1
ORDER BY 1;
```

Ví dụ lấy bản mới nhất mỗi user:

```sql
SELECT DISTINCT ON (user_id)
    user_id, id, status, created_at
FROM orders
ORDER BY user_id, created_at DESC, id DESC;
```

Ví dụ tăng giảm so với ngày trước (dùng CTE để dễ đọc):

```sql
WITH daily AS (
    SELECT date_trunc('day', created_at AT TIME ZONE 'UTC') AS day,
           COUNT(*) AS orders
    FROM orders
    WHERE created_at >= TIMESTAMPTZ '2026-12-01 00:00:00+00'
      AND created_at <  TIMESTAMPTZ '2027-01-01 00:00:00+00'
    GROUP BY 1
)
SELECT day,
       orders,
       SUM(orders) OVER (ORDER BY day) AS cumulative_orders,
       orders - LAG(orders) OVER (ORDER BY day) AS diff_prev_day
FROM daily
ORDER BY day;
```

### Đánh giá kết quả (evaluation)

- **Sanity check:** tổng theo cột = tổng theo dòng; count khớp kỳ vọng; không có metric âm/dương bất thường.
- **Đối chiếu:** chạy lại bằng query độc lập hoặc nguồn khác; so sánh mẫu nhỏ với công cụ/BI.
- **Chất lượng mẫu:** đủ lớn để kết luận? Có bias chọn mẫu? Có missing không ngẫu nhiên?
- **Diễn giải:** tương quan không phải nhân quả; kiểm tra seasonality, thay đổi chính sách/định nghĩa, outlier.
- **Simpson's paradox:** tách theo nhóm để xem xu hướng có đảo ngược không.
- **Báo cáo:** nêu câu hỏi, định nghĩa metric, query (hoặc hash/phiên bản), khoảng thời gian, bộ lọc, số dòng, assumption, hạn chế, nguồn dữ liệu.
- **Không gán ý nhân quả** từ dữ liệu quan sát; đề xuất thử nghiệm/cân bằng nếu cần.

### Tối ưu truy vấn

- Đo: thời gian chạy, rows, buffers, plan; dùng `EXPLAIN (ANALYZE, BUFFERS)` cho query đọc; `EXPLAIN` (không ANALYZE) khi query có thể ghi.
- Đọc plan: `Seq Scan` vs `Index Scan`/`Bitmap`, `rows` ước lượng vs `actual rows`, `loops`, `Sort`/`Hash`, join method.
- Sửa truy vấn: chọn cột cần, lọc sớm (predicate trên cột index), tránh hàm trên cột index (sargable), `EXISTS` thay `IN` khi phù hợp, pre-aggregate trước join.
- Index: composite theo thứ tự cột dùng filter/order; partial index cho điều kiện lặp; covering index khi cần; đừng tạo quá nhiều index (tăng write cost/vacuum).
- Gặp chi phí: `ANALYZE`/stat mới, bloat, parameter sensitivity; test với dữ liệu thực/giả lập đủ lớn.
- Chỉ tối ưu khi có bằng chứng: slow query log/`pg_stat_statements`, SLA, tần suất chạy.

Ví dụ kiểm tra plan:

```sql
EXPLAIN (ANALYZE, BUFFERS, VERBOSE)
SELECT id, user_id, total_cents
FROM orders
WHERE created_at >= TIMESTAMPTZ '2026-12-01 00:00:00+00'
  AND created_at <  TIMESTAMPTZ '2027-01-01 00:00:00+00';
```

Ví dụ lọc sargable (không bọc hàm quanh cột index):

```sql
-- Tệ: không dùng được index trên created_at
WHERE date_trunc('day', created_at) = DATE '2026-12-19'

-- Tốt: dải giá trị cụ thể
WHERE created_at >= TIMESTAMPTZ '2026-12-19 00:00:00+00'
  AND created_at <  TIMESTAMPTZ '2026-12-20 00:00:00+00';
```

Ví dụ index (thử trên staging; `CONCURRENTLY` không được chạy trong transaction):

```sql
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_orders_created_at_desc
ON orders (created_at DESC, id DESC);
```

### An toàn, quyền và dữ liệu nhạy cảm

- Dùng role/connection **read-only** cho analytics; nếu phải ghi, tách transaction riêng và có approval.
- Truy vấn động: dùng prepared statement/parameter; không nối chuỗi với input người dùng (SQL injection).
- PII/mã hóa: chỉ chọn cột cần, ẩn/hash khi báo cáo, không log dữ liệu nhạy cảm; tuân thủ chính sách truy cập.
- Ghi/DDL lớn: backup/snapshot, `LIMIT`/batch, kiểm tra lock/transaction dài, rollback plan; không chạy trong giờ cao điểm nếu không cần.
- Không hard-code password/connection string trong file SQL hay log; dùng secret manager/env.

### Khác hệ quản trị CSDL

- PostgreSQL là ví dụ chính. MySQL: `DATE_FORMAT`, `NOW()`, `LIMIT/OFFSET`, `IFNULL`; SQLite: `date()`, `strftime`, không có `TIMESTAMPTZ`, `DISTINCT ON` không có.
- Kiểm tra kiểu boolean/date/time, cách sắp xếp `NULL`, chuỗi so sánh và hàm date mỗi DB.
- Truy vấn chuẩn SQL có thể cần điều chỉnh; không giả định PostgreSQL syntax chạy trên mọi DB.

## Checklist áp dụng

- [ ] Câu hỏi, metric, khoảng thời gian, grain và phạm vi đã rõ.
- [ ] Schema/PK/FK và kiểu dữ liệu đã kiểm tra; không giả định join key.
- [ ] Đã kiểm tra `NULL`, trùng khóa, orphan, khoảng giá trị/outlier.
- [ ] Số dòng trước/sau join được so sánh; fan-out được xử lý.
- [ ] NULL, timezone và quy tắc ngày tháng được xử lý tường minh.
- [ ] Kết quả đã sanity check và/hoặc đối chiếu nguồn độc lập.
- [ ] Query tái lập: tham số, version, thời gian chạy, assumption/hạn chế được ghi.
- [ ] Query chậm được đo bằng plan/time; tối ưu có cơ sở.
- [ ] Đề xuất index/khung truy vấn có cân nhắc chi phí ghi/vacuum.
- [ ] Phân tích dùng quyền read-only; không DML/DDL nguy hiểm không kiểm duyệt.
- [ ] Không log PII/secret; parameterization đúng.

## Anti-patterns

- `SELECT *`/quét toàn bảng liên tục trên dữ liệu lớn để "xem nhanh".
- Join bảng 1-n mà không kiểm tra fan-out, dẫn đến tổng/số đơn sai.
- Dùng `COUNT(*)` thay `COUNT(DISTINCT ...)` khi cần số giá trị khác nhau.
- Giả định timestamp naive = UTC hoặc bỏ qua múi giờ khi so sánh ngày.
- Tối ưu theo cảm tính, không đo plan/thời gian.
- Bọc hàm quanh cột index rồi vẫn kỳ vọng index được dùng.
- Chạy `UPDATE`/`DELETE`/`DROP` production khi chưa backup/kiểm duyệt/thoát transaction.
- Xử lý input bằng nối chuỗi SQL thay vì parameter.
- Diễn giải tương quan là nhân quả, bỏ qua missing data/seasonality.
- Lưu secret/connection string trong SQL file hoặc log.

## Mẫu nhanh

Quy trình phân tích an toàn:

```text
1) Viết câu hỏi + metric + thời gian + grain
2) Kiểm tra schema, số dòng, NULL/trùng/orphan
3) Viết query đọc-only, chọn cột cần, có LIMIT khi exploration
4) Chạy và sanity check (tổng/detail, count, outlier)
5) Đối chiếu nguồn độc lập; ghi assumption/hạn chế
6) Nếu query chậm: EXPLAIN ANALYZE -> tối ưu -> đo lại
7) Báo cáo: định nghĩa, query/phiên bản, số dòng, kết luận, hạn chế
```

Keyset pagination (PostgreSQL):

```sql
SELECT id, created_at, total_cents
FROM orders
WHERE (created_at, id) > ($1, $2)
ORDER BY created_at, id
LIMIT 50;
```

Kiểm tra tổng chi tiết khớp header:

```sql
WITH header AS (
    SELECT order_id, SUM(amount_cents) AS total
    FROM order_items
    GROUP BY order_id
)
SELECT h.order_id, h.total
FROM header h
JOIN orders o ON o.id = h.order_id
WHERE h.total <> o.total_cents
LIMIT 100;
```

## Lưu ý / Ghi chú

- Thời gian/query cost phụ thuộc dữ liệu, index, thống kê và load server; test trên staging/snapshot đại diện.
- `EXPLAIN ANALYZE` thực thi query; dùng cẩn thận với query ghi hoặc query nặng.
- `CREATE INDEX CONCURRENTLY` có thể kéo dài và không nằm trong transaction; theo dõi lỗi/invalid index.
- Ưu tiên đo trên dữ liệu thực tế; tối ưu trên bảng nhỏ có thể cho kết quả sai lệch.
- Cập nhật version/lastReviewed khi tiêu chuẩn SQL/DB hoặc yêu cầu bảo mật thay đổi.

## Tham chiếu

- Skill liên quan: `data-migration-postgres`, `microservice-react-rust-postgres`, `security-best-practices`, `monitoring-observability`
- Tiêu chuẩn: PostgreSQL documentation (EXPLAIN, indexes, window functions), SQL standard, OWASP ASVS 5.0.0 (dữ liệu/xác thực)