# Skill: Messaging & Event-Driven Architecture

## Thông tin skill

| Trường | Giá trị |
|--------|---------|
| ID | `messaging-event-driven` |
| Phiên bản | `1.0.0` |
| Trạng thái | `stable` |
| Danh mục | `architecture` |
| Áp dụng cho | `backend`, `fullstack`, `infra` |
| Lần review cuối | `2026-12-21` |
| Chủ sở hữu | `—` |

## Khi nào dùng

- Cần luồng dữ liệu bất đồng giữa service/modules: order -> payment/inventory/notification, event-driven integration, pub/sub, workflow dài.
- Cần decoupling deploy/scaling, chịu tải đột biến, hoặc tích hợp hệ thống ngoài/retry/async.
- Cần đảm bảo không mất event, xử lý duplicate/out-of-order, và có khả năng tái xử lý/replay.

## Khi KHÔNG dùng

- Thao tác cần tính toán/transaction nguyên nhất và kết quả ngay lập tức; dùng synchronous API/DB transaction trong một service.
- Chỉ cần gọi HTTP nội bộ đơn giản, khối lượng nhỏ, không cần decoupling/event: sync API đủ, tránh thêm broker.
- Broker/event chưa cần vận hành (no HA/backup/schema evolution) và team chưa có khả năng xử lý DLQ/idempotency: chưa tối ưu để dùng event-driven.

## Mục tiêu

Thiết kế và vận hành luồng message/event đủ tin cậy (at-least-once hoặc mạnh hơn), có idempotency, ordering đúng phạm vi, retry/DLQ, schema evolution an toàn, observability và test tích hợp; không dùng message bus để che giấu thiếu transaction/business rule.

## Nguyên tắc cốt lõi

1. **Event là fact, không lệnh:** event nói gì đã xảy ra (past tense); command/request dùng API/message rõ ràng. Tránh event làm secondary source of truth cho state mà không có saga/compensation.
2. **At-least-once là mặc định:** thiết kế consumer idempotent (eventId/inbox/dedup) và xử lý duplicate/out-of-order; không giả định exactly-once end-to-end nếu chưa có cơ chế chứng minh.
3. **Transaction + outbox:** ghi DB và event trong cùng transaction (transactional outbox); relay/publish riêng, đảm bảo không mất event khi crash. Tránh dual-write trực tiếp DB + broker.
4. **Ordering theo phạm vi:** chỉ đảm bảo ordering theo key/aggregate/partition cần; không trông chờ ordering toàn hệ thống. Partition key phải ổn định cho aggregate.
5. **Retry có kiểm soát:** exponential backoff + jitter, max attempts, timeout; poison message -> DLQ + alert/playbook; không retry vô hạn hoặc retry ngay.
6. **Schema evolution:** version event, giữ compatibility (backward/forward theo nhu cầu), dùng schema registry/contract test; không đổi nghĩa field, không xóa field ngay.
7. **Bảo mật/quyền:** TLS/mTLS, authn/authz producer/consumer, không PII/secret trong event nếu không cần; phân quyền theo topic/aggregate; log không chứa sensitive data.
8. **Observability:** correlation/causation ID xuyên service; metrics publish/consume/lag/retry/DLQ; trace; log có eventId/topic/partition; alert trên lag/error/DLQ.

## Quy tắc chi tiết

### Chọn kênh và broker
- Chọn theo nhu cầu: ordering/log/replay (Kafka), flexible routing/queues (RabbitMQ), lightweight/pub-sub (NATS), managed simple (SQS/SNS). Đừng chọn chỉ vì hot trend; xem vận hành, cost, delivery semantics, ecosystem.
- Phân biệt queue (point-to-point, consumer lấy) vs topic/pub-sub (nhiều consumer). Một business event thường dùng topic/stream; command dùng queue/command nếu cần xử lý chính xác bởi một consumer.
- Giữ message nhỏ: event gợi ý sự kiện + ID/aggregate/version; payload lớn để DB/object store, tham chiếu bằng ID. Tránh nhồi file/blob vào message.

### Transactional outbox/inbox
- Outbox: trong transaction ghi bảng `outbox` (eventId, aggregateType/Id, eventType, version, payload, headers, occurredAt, status attempts); relay đọc pending -> publish -> mark sent (hoặc publish then mark with idempotency). Cần đảm bảo at-least-once và consumer dedup.
- Relay: dùng polling/CDC (Debezium) tùy hạ tầng; xử lý crash giữa publish/mark bằng idempotent producer/unique eventId; không xoá outbox ngay nếu chưa chắc publish; retention/cleanup có kiểm soát.
- Inbox/dedup consumer: ghi `processed(eventId, consumer)` trong transaction cùng xử lý business; unique constraint; nếu duplicate, trả success/ack mà không lặp side effect.
- Tránh dual-write: không ghi DB rồi publish riêng nếu có thể dùng outbox; nếu buộc phải dual-write, có reconciliation/repair.

### Idempotency, ordering, duplicate/out-of-order
- Idempotency key cho command/mutation; consumer key theo `eventId` (hoặc business key + eventType + version). Xác định hành vi khi cùng event nhận nhiều lần.
- Ordering: đặt partition/aggregate key ổn định; consumer xử lý tuần tự trong partition; nếu nhiều consumer/partition, không mong ordering chéo. Xử lý out-of-order bằng version/sequence/state machine hoặc chờ/tạo buffer theo thiết kế; không im lặng áp dụng event cũ hơn.
- Retry: phân biệt transient (timeout/connection/5xx) và permanent (validation/auth/not found); permanent không retry vô hạn, có hạn rồi DLQ. Backoff/jitter, max attempts, respect retry-after. Dead-letter topic/queue với metadata (original, error, timestamp, attempt) và công cụ replay an toàn.
- Schedule/delay: dùng delayed retry/topic nếu broker hỗ trợ; không tự implement timer phức tạp nếu không cần.

### Schema evolution & compatibility
- Mọi event có `eventId`, `eventType`, `version` (schema/event), `occurredAt`, producer, correlation/causation ID, payload.
- Tuân thủ compatibility: thêm field optional/default; không đổi type/meaning; xóa/rename cần version + migration/dual-read/write; dùng schema registry/contract test nếu có.
- Consumer phải đọc được version cũ/mới trong cửa sổ hợp lệ; rollback/replay cần kế hoạch dữ liệu.
- Event payload không chứa object graph lồng sâu/phi chuẩn; dùng DTO/contract rõ ràng, validate khi consume.

### Consistency/saga
- Transaction phân tán: saga orchestration (rõ trạng thái/compensation) hoặc choreography (event, khó debug); chọn theo complexity/team. Tránh 2PC mặc định.
- Mỗi bước có idempotency, timeout, retry, compensation/compensating event; định nghĩa trạng thái kết thúc (success/failure/partial) và cách reconcile.
- Tránh event loop vòng lặp/không terminates; có guard/maximum steps. Nguyên tắc business rule ở service/domain, không tập trung trong broker.

### Bảo mật/privacy
- Authn/authz cho producer/consumer/topic; mTLS/TLS; secret manager; không secret trong message.
- Giới hạn dữ liệu: chỉ gửi dữ liệu cần; ẩn/hash PII; tuân thủ retention/access; log/metrics không chứa PII/secret.
- Phân quyền theo topic/aggregate và consumer; không để consumer đọc toàn bộ topic nếu không cần.

### Observability/testing
- Trace ID/correlation ID xuyên producer/consumer; metrics: publish/consume latency, rate, lag, retry, DLQ, partition skew; log có eventId/topic/partition/attempt.
- Test: integration với broker/testcontainer (hoặc broker in-memory phù hợp), outbox/inbox, duplicate/out-of-order, retry/DLQ, schema compat, replay; contract event; load/soak cho throughput/lag; chaos crash/relay/duplicate.
- Giữ replay/repair plan; backup/DR cho broker/topic/offset nếu cần; monitor lag/retention.

## Checklist áp dụng

- [ ] Đã chọn delivery semantics/ordering/partition key và ghi rõ giả định.
- [ ] Có outbox (hoặc cơ chế tương đương) cho transaction + event; không dual-write không an toàn.
- [ ] Consumer idempotent (eventId/inbox/dedup) và có test duplicate.
- [ ] Retry/backoff/max attempts/DLQ + alert/playbook; test poison message.
- [ ] Event version/envelope/contract và schema compatibility rõ; test cũ/mới.
- [ ] Saga/compensation/state machine và reconcile đã định nghĩa; không 2PC mặc định.
- [ ] Auth/TLS/secret/PII/retention đã xem xét; log/metrics không nhạy cảm.
- [ ] Trace/metrics/lag/DLQ có và alert; test crash/relay/replay/load/soak.

## Anti-patterns

- Dual-write DB + broker không có outbox/reconciliation; mất event khi một phía lỗi.
- Consumer không idempotent, xử lý duplicate tạo side effect trùng.
- Retry vô hạn/retry ngay, không backoff/jitter, không DLQ; poison block partition/queue.
- Mong ordering toàn hệ thống hoặc partition key không ổn định; xử lý out-of-order mà không kiểm tra version.
- Event payload lớn/blob/PII/secret; nhồi business logic/state chi tiết vào event.
- Đổi schema/field không version, consumer không đọc được version cũ; bỏ compatibility.
- Dùng event bus cho transaction cần nguyên nhất/nhấn mạnh sync; thiếu saga/compensation.
- Không observability/alert trên lag/DLQ; khó debug/replay.

## Mẫu nhanh

```text
event envelope:
{
  "eventId": "0f1e2d3c-...",
  "eventType": "order.created",
  "version": 1,
  "occurredAt": "2026-12-21T10:00:00Z",
  "producer": "order-service",
  "correlationId": "...",
  "causationId": "...",
  "data": { "orderId": "...", "customerId": "...", "total": "125000.00", "currency": "VND" }
}
```

Outbox (rút gọn):
```sql
CREATE TABLE outbox (
  event_id UUID PRIMARY KEY,
  aggregate_type TEXT NOT NULL,
  aggregate_id TEXT NOT NULL,
  event_type TEXT NOT NULL,
  version BIGINT NOT NULL,
  payload JSONB NOT NULL,
  occurred_at TIMESTAMPTZ NOT NULL,
  sent_at TIMESTAMPTZ
);
```
Relay đọc `sent_at IS NULL` theo `event_id`, publish, sau đó mark `sent_at`; consumer dùng `event_id` unique/inbox để dedup. Cơ chế exact phụ thuộc broker/DB; cần test crash giữa publish/mark.

## Lưu ý / Ghi chú

- Chọn broker/stack theo team/hạ tầng hiện có; không thêm broker nếu sync API/DB transaction đủ.
- Event naming/ownership/version cần thống nhất trong organization; tránh event "generic" khó hiểu.
- Replay/DLQ phải có kiểm soát quyền và idempotent consumer; không replay toàn bộ một cách mù quáng.
- Rà lại khi broker/driver/schema/nguồn event thay đổi; cập nhật `version`/`lastReviewed`.

## Tham chiếu

- Skill liên quan: `microservice-react-rust-postgres`, `microservice-java-spring-boot`, `migration-react-rust-to-angular-spring`, `api-contract-design`, `data-migration-postgres`, `data-analysis-evaluation-sql`, `monitoring-observability`, `security-best-practices`, `testing-qa`, `cicd-devops`.
- Tiêu chuẩn ngoại bộ: Kafka/RabbitMQ/NATS/SQS documentation, schema registry/compatibility, Transactional Outbox/Inbox patterns, Saga/Compensation, OWASP ASVS 5.0.0 (xem `security-best-practices`).