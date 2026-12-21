# Skill: Performance Tuning & Profiling

## Thông tin skill

| Trường | Giá trị |
|--------|---------|
| ID | `performance-tuning` |
| Phiên bản | `1.0.0` |
| Trạng thái | `stable` |
| Danh mục | `devops` |
| Áp dụng cho | `backend`, `frontend`, `fullstack`, `infra` |
| Lần review cuối | `2026-12-21` |
| Chủ sở hữu | `—` |

## Khi nào dùng

- Có SLO/p95/p99/throughput chưa đạt, hoặc cần dự trữ/capacity.
- Nghiệm ngại chậm: API, query, page, bundle, memory, CPU, queue lag.
- Cần tối ưu có đo lường, tránh regression, chi phí/complexity hợp lý.

## Khi KHÔNG dùng

- Hệ thống nhỏ/điện lực thấp, chưa có baseline/SLO và không có tải thực tế: tối ưu mù có thể lãng phí; ổn định/chỉnh sửa cơ bản trước.
- Chỉ cần sửa lỗi/chức năng, performance không phải rủi ro: ưu tiên correctness; ghi lại để tối ưu sau.
- Không có quyền/độ tin cậy để đo production: dùng staging/dashboard representative, không suy diễn.

## Mục tiêu

Tăng throughput/giảm latency/resource theo SLO, với thay đổi có đo lường, hồi quy trong CI, chi phí/complexity hợp lý, không làm hỏng correctness/security/maintainability.

## Nguyên tắc cốt lõi

1. **Đo trước, tối ưu sau:** xác định bottleneck (latency/throughput/resource/queue/bundle) với metric/profile/trace; không tối ưu theo cảm giác.
2. **Định nghĩa SLO/load model:** p95/p99, throughput, error rate, data volume, think time, peak/soak; load test realistic.
3. **Mục tiêu nhỏ, có baseline/ratchet:** thay đổi -> đo -> so sánh -> giữ/hoàn tác; CI benchmark gate nếu ổn định.
4. **Correctness/security trước:** cache/index/async không được sai data/PII/race; đo hậu tố.
5. **Chi phí/complexity:** giải pháp đơn giản nhất đủ; tránh micro-opt khi bottleneck ở architecture/data.
6. **Regression prevention:** benchmark/test trong CI, alert/load test sau deploy, capacity plan.

## Quy tắc chi tiết

### Đo lường/profile
- Metrics: latency p50/p95/p99/max, throughput (rps/tps), error/timeout, CPU/mem/disk/IO, DB connections/query time, queue lag, GC, bundle/Core Web Vitals.
- Profile: CPU/heap/alloc/IO/lock/async; backend profiler (pprof/JFR/dotnet-trace/Node inspector...), frontend profiler/network/bundle analyzer; trace xuyên service; correlation.
- Load test: k6/Locust/JMeter/Gatling tùy stack; mô hình traffic thực (mix, think time, data, warmup, open/close model); chạy cùng cấu hình/hạ tầng; báo cáo percentiles + resource + errors; soak/stack/stress riêng.
- So sánh cục bộ/CI: cố định version/seed/config/instance; nhiều lần; loại outlier có kiểm soát; baseline commit; cảnh giác runner shared/noisy.

### Backend/database
- DB: `EXPLAIN (ANALYZE, BUFFERS)`, index đúng cột/order, tránh over-index/write cost, N+1, pagination, projection, connection pool sizing/timeout, statement timeout, vacuum/analyze, partitioning khi cần, query cache/materialized view nếu phù hợp.
- App: profile hot path; giảm serialization/copy, batching, async/non-blocking đúng ngữ cảnh, backpressure, timeout/retry/circuit breaker (không retry tăng tải), cache (app/CDN/DB) với invalidation/TTL/stampede; không cache dữ liệu cá nhân/đúng quyền.
- Concurrency: tránh blocking event loop/thread pool; giới hạn concurrency; memory/GC (JVM/.NET/Node) nếu là bottleneck; object allocation/chuỗi; native/extension nếu cần.
- Batch/queue: xử lý theo batch, backoff, DLQ; tránh làm chậm request path cho việc async.

### Frontend
- Bundle: analyzer, code splitting/lazy, tree shaking, nền tảng/framework version; image (AVIF/WebP, size, lazy, dimensions), font subset/`font-display`, cache headers/CDN, critical CSS, preconnect/preload đúng.
- Runtime: Core Web Vitals (LCP/INP/CLS), render/waterfall, state/context, virtualization list, debounce/throttle, avoid layout thrash; test mobile/3G/4G, low-end, reduced data.
- Caching: HTTP/CDN, service worker (nếu phù hợp), invalidation/versioning; không cache nhạy cảm sai.

### Capacity/cost/deploy
- Capacity: peak/soak, headroom, autoscaling metric/latency, queue lag, DB limits; cost per request/transaction; graceful degradation.
- Regression: benchmark gate, load test pre-deploy, canary/observe, rollback plan; alert p95/error/lag/resource.
- Chi phí/complexity: ưu tiên data/index/cache/architecture khi có thể; đo ROI; tránh tối ưu nhiều lớp cùng lúc.

## Checklist áp dụng

- [ ] Có SLO/load model/baseline và metric/profile để xác định bottleneck.
- [ ] Load test realistic (mix/think time/data/warmup) và báo cáo percentiles/resource/error.
- [ ] Thay đổi có profile trước/sau; giải pháp đúng bottleneck, không tối ưu mù.
- [ ] DB/query/index/N+1/pool/cache/invalidation đã kiểm tra; correctness/security không lỗi.
- [ ] Frontend bundle/CWV/image/font/cache/responsive đã đo (nếu áp dụng).
- [ ] CI benchmark/regression gate hoặc baseline/ratchet; soak/load pre-deploy; canary/rollback.
- [ ] Alert/observability trên p95/error/lag/resource; capacity/cost được xem xét.

## Anti-patterns

- Tối ưu theo cảm giác/avg latency, không phân phối/p99/load.
- Load test giả tưởng (một user, dữ liệu rỗng, no think time) hoặc chạy trên environment khác production.
- Cache không invalidation/cache dữ liệu sai/quyền; over-index/rewrite schema làm chậm write.
- N+1/blocking event loop/connection pool nhỏ quá lớn; retry/backup tăng tải.
- Tăng tài nguyên vô hạn mà không capacity/cost/limit; tối ưu nhiều lớp cùng lúc không đo.
- Bỏ qua correctness/security/accessibility để tăng tốc; không test regression.

## Mẫu nhanh

```text
Load test checklist (k6/ví dụ khái niệm):
- Scenario: mix read/write theo traffic thực, think time, peak + soak.
- Kỳ vọng: p95/p99, error/timeout, throughput, CPU/mem/DB/queue lag.
- Kỳ vọng regression: so với baseline commit; fail nếu vượt ngưỡng đã approve.
```

Profile nhanh:
```text
1) Xác định SLO/bottleneck: p95 API/DB/page, throughput, error, resource.
2) Chạy load/soak + profile CPU/heap/IO/DB; trace request chậm nhất.
3) Thay đổi một lớp, đo lại, so sánh baseline; giữ/hoàn tác.
4) Chạy regression/soak, canary, theo dõi alert/rollback.
```

## Lưu ý / Ghi chú

- Môi trường đo ảnh hưởng kết quả: cấu hình, data, network, runner; ghi rõ điều kiện để tái lập.
- Performance là tradeoff với cost/complexity/maintainability/security; không tối ưu vô hạn.
- Rà lại khi framework/DB/query/traffic/hạ tầng thay đổi; cập nhật `version`/`lastReviewed`.

## Tham chiếu

- Skill liên quan: `monitoring-observability`, `data-analysis-evaluation-sql`, `data-migration-postgres`, `testing-qa`, `api-contract-design`, `microservice-react-rust-postgres`, `microservice-java-spring-boot`, `cicd-devops`.
- Tiêu chuẩn ngoại bộ: Core Web Vitals/Google, MDN performance, profiler/load test tool docs, database EXPLAIN/index docs, OWASP ASVS 5.0.0 (bảo mật khi tối ưu).