# Skill Template

Mẫu chuẩn cho mọi skill file trong `.kilo/skills/`. Đọc file này trước khi viết hoặc sửa skill mới.

## 1. Nơi đặt skill

Mỗi skill là một thư mục con trong `.kilo/skills/<skill-id>/` và phải chứa:

- `SKILL.md` — nội dung quy tắc (canonical source of truth)
- `meta.json` — siêu dữ liệu skill (id, version, status, category, …)

Tùy chọn:
- `examples/` — ví dụ mã minh họa
- `assets/` — hình ảnh, biểu đồ đi kèm

## 2. Cấu trúc bắt buộc của SKILL.md

Mỗi `SKILL.md` phải tuân thủ đúng thứ tự và heading sau:

```markdown
# Skill: <TÊN SKILL>

## Thông tin skill

| Trường | Giá trị |
|--------|---------|
| ID | `<skill-id>` |
| Phiên bản | `1.0.0` |
| Trạng thái | `stable` | `draft` | `deprecated` |
| Danh mục | `design` | `security` | `architecture` | `devops` | `testing` | `api` | `git` |
| Áp dụng cho | `web`, `frontend`, `backend`, `fullstack`, `mobile`, `infra` |
| Lần review cuối | `YYYY-MM-DD` |
| Chủ sở hữu | `tên` hoặc `—` |

## Khi nào dùng

Mô tả tình huống, tác vụ, stack mà skill này được áp dụng.

## Khi KHÔNG dùng

Mô tả tình huống không nên áp dụng skill này (nếu có).

## Mục tiêu

Tóm tắt 1-2 câu mục tiêu chính của skill.

## Nguyên tắc cốt lõi

1. Nguyên tắc 1
2. Nguyên tắc 2
...

## Quy tắc chi tiết

### <Nhóm quy tắc 1>

- Quy tắc 1
- Quy tắc 2

### <Nhóm quy tắc 2>

- Quy tắc 1
- Quy tắc 2

## Checklist áp dụng

- [ ] Mục tiêu và quy tắc đã hiểu.
- [ ] Checklist cụ thể 1
- [ ] Checklist cụ thể 2

## Anti-patterns

- Anti-pattern 1
- Anti-pattern 2

## Mẫu nhanh

```text
Ví dụ mã / cấu hình ngắn gọn minh họa quy tắc quan trọng nhất.
```

## Lưu ý / Ghi chú

- Lưu ý đi kèm nếu có.

## Tham chiếu

- Skill liên quan: `<skill-id>`
- Tiêu chuẩn ngoại bộ: OWASP ASVS 5.0.0, WCAG 2.2 AA, …
```

## 3. Quy ước đặt tên

| Thành phần | Quy tắc | Ví dụ |
|------------|---------|-------|
| Thư mục skill | `kebab-case`, viết thường | `website-design`, `cicd-devops` |
| File skill | `SKILL.md` (hoa toàn bộ) | `SKILL.md` |
| File meta | `meta.json` | `meta.json` |
| ID skill trong meta | Giống tên thư mục | `website-design` |

## 4. Schema meta.json

```json
{
  "id": "<skill-id>",
  "name": "<Tên hiển thị>",
  "version": "1.0.0",
  "status": "stable",
  "category": "<design|security|architecture|devops|testing|api|git>",
  "appliesTo": ["web", "frontend"],
  "lastReviewed": "YYYY-MM-DD",
  "owner": null,
  "dependsOn": [],
  "conflictsWith": [],
  "tags": []
}
```

- `status`: `stable` (đã sẵn sàng dùng), `draft` (đang viết), `deprecated` (không dùng nữa)
- `dependsOn`: danh sách ID skill mà skill này phụ thuộc (ví dụ: `microservice-react-rust-postgres` dependsOn `security-best-practices`)
- `tags`: từ khóa tìm kiếm

## 5. Quy trình thêm skill mới

1. Tạo thư mục `.kilo/skills/<id>/`.
2. Copy `_template/SKILL.md` vào thư mục mới, điền nội dung.
3. Tạo `meta.json` theo schema ở trên.
4. Cập nhật `.kilo/catalog.json` thêm bản ghi skill mới.
5. Cập nhật `.kilo/README.md` (bảng danh sách skill).
6. Review skill theo checklist trong `_template/SKILL.md`.

## 6. Quy tắc viết nội dung

- Viết bằng tiếng Việt, thuật ngữ kỹ thuật giữ tiếng Anh.
- Có bảng, danh sách, code block để dễ quét mắt.
- Mỗi quy tắc phải có ví dụ hoặc lý do rõ ràng.
- Không hard-code secret, key, URL thực tế trong skill.
- Có section "Anti-patterns" để tránh sai lầm phổ biến.
- Có section "Checklist" để dùng làm criteria khi review code/PR.
- Khi tiêu chuẩn tham chiếu thay đổi (OWASP, ASVS, framework...), cập nhật `version` và `lastReviewed` trong `meta.json`.
