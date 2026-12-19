# Skill: Monitoring & Observability

## Thông tin skill

| Trường | Giá trị |
|--------|---------|
| ID | `monitoring-observability` |
| Phiên bản | `1.0.0` |
| Trạng thái | `stable` |
| Danh mục | `devops` |
| Áp dụng cho | `fullstack`, `backend`, `frontend`, `infra` |
| Lần review cuối | `2026-12-19` |
| Chủ sở hữu | `—` |

## Khi nào dùng

Cần theo dõi, cảnh báo và chẩn đoán sự cố hệ thống (metrics, traces, logs) cho dịch vụ Rust/Axum, React frontend, PostgreSQL và infra container. Áp dụng khi triển khai staging/production hoặc muốn giảm MTTR (mean time to recovery).

## Khi KHÔNG dùng

Chỉ chạy local dev mà không có traffic thực, hoặc chưa có infra để đẩy metrics (không có Prometheus/Grafana/OTel collector).

## Mục tiêu

Cung cấp khả năng quan sát hệ thống end-to-end (three pillars: metrics, traces, logs) với cảnh báo chủ động, giúp phát hiện sự cố sớm trước khi ảnh hưởng người dùng.

## Nguyên tắc cốt lõi

1. **Three pillars:** thu thập đồng thời metrics, traces, logs; không chỉ dựa vào một loại tín hiệu.
2. **Instrumentation tự động + thủ công:** dùng OTel SDK auto-instrument cho HTTP/DB, thêm custom spans cho logic nghiệp vụ quan trọng.
3. **Cảnh báo chủ động:** alert dựa trên SLO/SLI (tỷ lệ lỗi, độ trễ, throughput), không chỉ alert khi dịch vụ đã ngừng hoạt động.
4. **Không hard-code secret:** endpoint OTel/Prometheus/Grafana credentials không được lưu trong repository.
5. **Tính nhất quán:** các service dùng cùng tracer ID, span ID để correllation trace qua Rust backend và React frontend.

## Quy tắc chi tiết

### OpenTelemetry (OTel)

- Khởi tạo OTel SDK tại entrypoint ứng dụng (Rust `main`, React `main.tsx`/`index.tsx`).
- Thiết lập `OTEL_SERVICE_NAME`, `OTEL_RESOURCE_ATTRIBUTES` (service.name, service.version, deployment.environment).
- Export traces qua OTLP gRPC/HTTP đến OTel Collector, sau đó route tới Prometheus (metrics) và Jaeger/Tempo (traces).
- Instrument HTTP server/client, PostgreSQL query (tracing crate cho Rust, `otel` instrumentation cho Axum), Redis, message queue nếu có.
- Thêm custom span cho các tác vụ nghiệp vụ (ví dụ: tạo đơn, thanh toán, đăng nhập) với attributes ý nghĩa (order_id, user_id, status).
- Không gửi PII/nhạy cảm vào span attributes hoặc log (email, tên, số thẻ, token).

### Prometheus (metrics)

- Mỗi service expose endpoint `/metrics` (Prometheus format) hoặc đẩy qua OTel Collector → Prometheus.
- Các metric chuẩn: `http_requests_total` (theo method, route, status), `http_request_duration_seconds` (histogram), `process_cpu_seconds_total`, `process_resident_memory_bytes`.
- DB metrics: `pg_connections`, `pg_query_duration_seconds`, `pg_dead_tuples`, `pg_cache_hit_ratio`.
- Custom business metrics: `orders_created_total`, `payments_failed_total`, `active_users`.
- Sử dụng histogram cho độ trễ, counter cho số liệu tăng đơn điệu, gauge cho số liệu biến động hai chiều.
- Không tạo cardinality quá cao (tránh nhãn theo user_id, request_id, timestamp).

### Grafana (visualization & dashboard)

- Tạo dashboard theo service: overview (error rate, latency, throughput), infra (CPU, RAM, disk, network), DB (connections, cache hit, slow query).
- Dashboard biến môi trường (dev/staging/prod) qua template variable.
- Panel dùng PromQL, không hard-code giá trị ngưỡng cứng trong biểu đồ; ngưỡng ở alert rule.
- Gắn chú thích (annotation) khi deploy, thay đổi cấu hình, sự cố.

### Alerting

- Alert dựa trên SLO/SLI (ví dụ: error rate > 1% trong 5 phút, p95 latency > 500ms trong 10 phút, availability < 99.9%).
- Tách biệt critical (dịch vụ ngừng, mất kết nối DB) và warning (tăng độ trễ, cpu cao).
- Thiết lập inhibition để tránh alert dồn dập khi services dependent bị lỗi.
- Gửi alert qua email/Slack/PagerDuty, không để alert chỉ nằm trong Grafana mà không có người nhận.
- Mỗi alert phải có runbook/mô tả hành động khắc phục.
- Test alert (silence, alerts firing) định kỳ trước khi production.

### Logs

- Ghi log theo cấu trúc JSON, không ghi multiline khó parse.
- Các trường chuẩn: timestamp, level, service.name, trace.id, span.id, message, attributes.
- Log lỗi phải bao gồm stack trace và context đủ để tái hiện.
- Gửi log qua OTel Collector hoặc log shipper đến Loki/ELK.
- Không log secret, token, password, PII.

## Checklist áp dụng

- [ ] OTel SDK khởi tạo ở tất cả service (backend, frontend).
- [ ] Tracer ID được truyền ngang qua các service (context propagation).
- [ ] Endpoint `/metrics` hoặc OTLP export được cấu hình.
- [ ] Metric http_requests_total, http_request_duration_seconds, process_* đã có.
- [ ] DB metrics (PostgreSQL connections, query duration) đã thu thập.
- [ ] Grafana dashboard overview + infra + DB cho mỗi môi trường.
- [ ] Alert critical và warning đã cấu hình, có người nhận.
- [ ] Mỗi alert có runbook/hành động khắc phục.
- [ ] Không ghi secret/PII vào span attribute, metric label, log.
- [ ] Alert đã được kiểm tra (firing/silence) trước production.

## Anti-patterns

- Chỉ giám sát "dịch vụ có leben hay không" (uptime), không theo dõi latency/error rate.
- Tạo cardinality cao trong Prometheus label (user_id, request_id).
- Gửi secret/token vào metric label hoặc log.
- Không có alert, chỉ tra cứu dashboard khi users báo lỗi.
- Mỗi service dùng tracer ID riêng, không correllation trace.
- Alert chỉ ở Grafana, không có kênh thông báo (email/Slack/PagerDuty).
- Không test alert trước khi đưa vào production.

## Mẫu nhanh

OTel init (Rust):

```rust
use opentelemetry::sdk::trace as sdktrace;
use opentelemetry_otlp::WithExportConfig;

let tracer = sdktrace::TracerProvider::builder()
    .with_batch_exporter(
        opentelemetry_otlp::new_exporter()
            .tonic()
            .with_endpoint("http://otel-collector:4317")
    )
    .build()
    .tracer("auth-service");
```

Prometheus scrape config:

```yaml
scrape_configs:
  - job_name: 'auth-service'
    static_configs:
      - targets: ['auth-service:8080/metrics']
```

Grafana alert rule:

```yaml
groups:
  - name: auth-service
    rules:
      - alert: HighErrorRate
        expr: rate(http_requests_total{status=~"5.."}[5m]) / rate(http_requests_total[5m]) > 0.01
        for: 5m
        labels:
          severity: critical
        annotations:
          summary: "Error rate cao trên auth-service"
          runbook: "https://runbook.internal/high-error-rate"
```

## Lưu ý / Ghi chú

- OTel Collector làm trung gian thu nhận telemetry từ các service rồi route đến backend thích hợp (Prometheus, Jaeger/Tempo, Loki).
- Frontend React dùng `@opentelemetry/sdk-trace-web` và export qua OTLP.
- Luôn bật `OTEL_TRACES_SAMPLER` (parentbased_always_on hoặc tracelogratio) để kiểm soát chi phí lưu trace.

## Tham chiếu

- Skill liên quan: `cicd-devops`, `microservice-react-rust-postgres`, `security-best-practices`
- Tiêu chuẩn: OpenTelemetry, PromQL, SRE/SLO (Google SRE book)
