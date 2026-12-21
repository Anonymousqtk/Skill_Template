# Skill: Frontend — Đa ngôn ngữ const và quy ước giao diện

## Thông tin skill

| Trường | Giá trị |
|--------|---------|
| ID | `frontend` |
| Phiên bản | `1.0.0` |
| Trạng thái | `stable` |
| Danh mục | `frontend` |
| Áp dụng cho | `web`, `frontend`, `fullstack`, `mobile` |
| Lần review cuối | `2026-12-19` |
| Chủ sở hữu | `—` |

## Khi nào dùng

Khi phát triển giao diện React/Vue/Next.js/HTML-CSS-JS và cần tiêu chuẩn hóa: mọi chuỗi cố định (fixed text) phải đưa vào const đa ngôn ngữ, component tái sử dụng, token thiết kế, và không hard-code text trong UI.

## Khi KHÔNG dùng

Dự án chỉ có một ngôn ngữ và không có kế hoạch đa ngôn ngữ trong tương lai gần (tuy vẫn khuyến khích dùng const để tách nội dung).

## Mục tiêu

Đảm bảo toàn bộ text cố định trên giao diện được quản lý tập trung qua const đa ngôn ngữ (i18n), tránh hard-code, dễ bảo trì, dịch và mở rộng ngôn ngữ mới.

## Nguyên tắc cốt lõi

1. **Không hard-code text:** mọi chuỗi hiển thị ra người dùng (label, placeholder, thông báo, nút, tiêu đề, menu, toast, lỗi…) phải nằm trong const/i18n key.
2. **Tách content khỏi component:** component chỉ nhận key hoặc render từ const, không định nghĩa text cứng bên trong.
3. **Đa ngôn ngữ từ đầu:** cấu trúc const hỗ trợ nhiều locale, không gắn chặt với tiếng Việt.
4. **Tái sử dụng const:** const dùng chung cho cả project, không định nghĩa lại trong mỗi component.
5. **Phân chia trách nhiệm:** cấu trúc const/i18n key nằm ở skill `frontend`; các vấn đề i18n trực quan (RTL, `dir`/`lang`, font, hreflang, contrast, language switcher UI) nằm ở skill `website-design`.

## Quy tắc chi tiết

### 1. Cấu trúc const đa ngôn ngữ

Tất cả text cố định phải được đặt trong file `src/constants/i18n/` (hoặc `src/locales/`) theo locale:

```
src/constants/i18n/
  index.ts            # mapping locale -> messages
  vi.ts               # tiếng Việt
  en.ts               # tiếng Anh
  ja.ts               # tiếng Nhật (nếu có)
  index.ts            # xuất messages theo locale
```

Mỗi file locale export một object lồng theo module/trang:

```ts
// src/constants/i18n/vi.ts
export default {
  common: {
    save: "Lưu",
    cancel: "Hủy",
    delete: "Xóa",
    confirm: "Xác nhận",
    loading: "Đang tải…",
    error: "Có lỗi xảy ra",
    success: "Thành công",
    back: "Quay lại",
    next: "Tiếp theo",
  },
  nav: {
    home: "Trang chủ",
    products: "Sản phẩm",
    about: "Giới thiệu",
    contact: "Liên hệ",
    login: "Đăng nhập",
    logout: "Đăng xuất",
  },
  pages: {
    home: {
      title: "Chào mừng đến với {appName}",
      subtitle: "Khám phá sản phẩm chất lượng",
      cta: "Xem ngay",
    },
    productList: {
      heading: "Danh sách sản phẩm",
      searchPlaceholder: "Tìm sản phẩm…",
      noData: "Không có sản phẩm nào phù hợp",
    },
  },
  components: {
    button: {
      submit: "Gửi",
      reset: "Đặt lại",
    },
    form: {
      required: "{field} là bắt buộc",
      emailInvalid: "Email không hợp lệ",
      minLength: "{field} tối thiểu {min} ký tự",
    },
  },
} as const;
```

```ts
// src/constants/i18n/en.ts
export default {
  common: {
    save: "Save",
    cancel: "Cancel",
    delete: "Delete",
    confirm: "Confirm",
    loading: "Loading…",
    error: "An error occurred",
    success: "Success",
    back: "Back",
    next: "Next",
  },
  nav: {
    home: "Home",
    products: "Products",
    about: "About",
    contact: "Contact",
    login: "Login",
    logout: "Logout",
  },
  pages: {
    home: {
      title: "Welcome to {appName}",
      subtitle: "Discover quality products",
      cta: "View now",
    },
    productList: {
      heading: "Product List",
      searchPlaceholder: "Search products…",
      noData: "No products found",
    },
  },
  components: {
    button: {
      submit: "Submit",
      reset: "Reset",
    },
    form: {
      required: "{field} is required",
      emailInvalid: "Invalid email",
      minLength: "{field} must be at least {min} characters",
    },
  },
} as const;
```

### 2. Helper lấy bản dịch

Tạo hook/hàm helper để lấy text theo locale hiện tại:

```ts
// src/constants/i18n/index.ts
import vi from "./vi";
import en from "./en";

export type Locale = "vi" | "en" | "ja";

export const messages: Record<Locale, object> = {
  vi,
  en,
  // ja,
};

export type Messages = typeof vi;

export function t<K extends keyof Messages & string>(
  locale: Locale,
  key: K,
  params?: Record<string, string | number>
): string {
  const segments = key.split(".");
  let value: any = messages[locale];

  for (const segment of segments) {
    value = value?.[segment];
    if (value == null) return key;
  }

  if (typeof value !== "string") return key;

  if (params) {
    return value.replace(/\{(\w+)\}/g, (_, match) =>
      String(params?.[match] ?? `{${match}}`)
    );
  }

  return value;
}

export function useT(locale: Locale = "vi") {
  return (key: keyof Messages & string, params?: Record<string, string | number>) =>
    t(locale, key, params);
}
```

### 3. Sử dụng trong component (React/Vue)

**React (Ví dụ):**

```tsx
// src/components/common/PrimaryButton.tsx
import { useT } from "@/constants/i18n";

interface PrimaryButtonProps {
  key?: keyof typeof import("@/constants/i18n/vi").default;
  params?: Record<string, string | number>;
  onClick?: () => void;
  children?: React.ReactNode;
}

export function PrimaryButton({ key: i18nKey, params, onClick, children }: PrimaryButtonProps) {
  const t = useT("vi");
  const label = i18nKey ? t(i18nKey, params) : (children as string);

  return (
    <button onClick={onClick} className="px-4 py-2 bg-blue-600 text-white rounded">
      {label}
    </button>
  );
}
```

**Sử dụng:**

```tsx
<PrimaryButton i18nKey="common.save" onClick={handleSave} />
<PrimaryButton i18nKey="pages.productList.cta" />
<PrimaryButton i18nKey="components.form.required" params={{ field: "Email" }} />
```

**Vue (Ví dụ):**

```vue
<!-- src/components/common/PrimaryButton.vue -->
<script setup lang="ts">
import { useT } from "@/constants/i18n";

const props = defineProps<{
  i18nKey?: string;
  params?: Record<string, string | number>;
}>();

const t = useT("vi");
const label = computed(() => (props.i18nKey ? t(props.i18nKey, props.params) : ""));
</script>

<template>
  <button class="px-4 py-2 bg-blue-600 text-white rounded">{{ label }}</button>
</template>
```

### 4. Quy ước đặt tên const/i18n key

| Mục đích | Quy tắc | Ví dụ |
|----------|---------|-------|
| Thành phần chung | `common.<action>` | `common.save`, `common.cancel` |
| Menu/navigation | `nav.<item>` | `nav.home`, `nav.products` |
| Trang | `pages.<page>.<field>` | `pages.home.title`, `pages.productList.heading` |
| Component con | `components.<comp>.<field>` | `components.button.submit`, `components.form.emailInvalid` |
| Thông báo/lỗi | `messages.<type>.<code>` | `messages.error.network`, `messages.success.saved` |
| Placeholder | `pages.<page>.<field>.placeholder` | `pages.productList.searchPlaceholder` |
| Biến động | Dùng `{var}` trong chuỗi, truyền qua `params` | `"Chào {name}"`, params `{ name: "An" }` |

### 5. Quy tắc xử lý text động và pluralization

- Không nối chuỗi bằng dấu `+` hoặc template literal với text cứng bên trong component.
- Dùng ICU/messageformat cho số nhiều, ngày, giờ, tiền tệ:

```ts
// Ví dụ pluralization
export const messages = {
  cart: {
    itemCount: "{count, plural, =0 {Giỏ hàng trống} one {# sản phẩm} other {# sản phẩm}}",
  },
} as const;
```

- Dùng `Intl.DateTimeFormat`, `Intl.NumberFormat`, `Intl.RelativeTimeFormat` thay vì format cứng.

## Checklist áp dụng

Checklist trước khi coi là hoàn thành:

- [ ] Mọi text hiển thị ra người dùng đều nằm trong const/i18n, không hard-code trong component.
- [ ] Có ít nhất 2 locale (vi, en) và mapping đầy đủ key.
- [ ] Key đặt tên theo quy ước `module.phần.trường`.
- [ ] Biến động được truyền qua `params`, không cứng trong chuỗi dịch.
- [ ] Component không định nghĩa text cứng, chỉ nhận key/children.
- [ ] Không dùng emoji thay nhãn quan trọng, không hard-code URL/text pháp lý.

## Anti-patterns

- Viết text cứng trực tiếp trong JSX/HTML: `<button>Lưu</button>` thay vì `<button>{t("common.save")}</button>`.
- Định nghĩa const text riêng lẻ trong mỗi component file.
- Nối chuỗi text với biến cứng: `` `Xin chào ${name}` `` thay vì dùng i18n key với params.
- Bỏ qua locale mới khi thêm key mới (chỉ cập nhật một file locale).
- Dùng cờ quốc gia làm selector ngôn ngữ, thay vì tên ngôn ngữ (`Tiếng Việt`, `English`).

## Mẫu nhanh

```ts
// src/constants/i18n/vi.ts
export default {
  common: {
    save: "Lưu",
    cancel: "Hủy",
  },
  pages: {
    login: {
      title: "Đăng nhập",
      emailPlaceholder: "Nhập email",
    },
  },
} as const;

// Sử dụng
const label = t("vi", "common.save"); // "Lưu"
const title = t("vi", "pages.login.title", { appName: "Shop" });
```

## Lưu ý / Ghi chú

- Khi thêm key mới, phải cập nhật **tất cả** file locale đã có để tránh missing key.
- Có thể dùng thư viện `i18next`, `react-i18next`, `vue-i18n` thay vì helper đơn giản nếu dự án lớn.
- Text pháp lý (điều khoản, bảo mật) nên dịch bởi con người, không dùng dịch máy thô.

## Tham chiếu

- Skill liên quan: `website-design` (i18n trực quan: RTL, `dir`/`lang`, font, hreflang, language switcher UI), `api-contract-design`
- Tiêu chuẩn ngoại bộ: ICU MessageFormat, ECMA-402 Intl, WCAG 2.2 AA