# Skill: Thiết kế Website Tối Giản, Đẹp, Chuyên nghiệp, Hiện Đại

## Thông tin skill

| Trường | Giá trị |
|--------|---------|
| ID | `website-design` |
| Phiên bản | `1.0.0` |
| Trạng thái | `stable` |
| Danh mục | `design` |
| Áp dụng cho | `web`, `frontend`, `fullstack`, `mobile` |
| Lần review cuối | `2026-12-19` |
| Chủ sở hữu | `—` |

## Khi nào dùng

Khi thiết kế, tạo, review hoặc đánh giá website/landing page/dashboard/web app và cần bộ quy tắc về phong cách, layout, màu sắc, typography, icon, hình ảnh, responsive, accessibility và hỗ trợ đa ngôn ngữ.

## Khi KHÔNG dùng

- Chỉ làm API/CLI/tool không có giao diện người dùng hoặc chỉ cần một trang tài liệu cố định: dùng công cụ phù hợp, không áp dụng bộ quy tắc thiết kế web.
- Prototype trình bày một lần, không cần truy cập/thu thập dữ liệu: có thể rút gọn, nhưng vẫn kiểm tra đọc/phản hồi và accessibility cơ bản.
- Team đã có design system/chuẩn thiết kế mạnh hơn: dùng chuẩn đó làm nguồn chính; skill này làm bộ quy tắc tham chiếu.

## Mục tiêu

Tạo website/web app dễ đọc, dễ thao tác, nhất quán, chuyên nghiệp và hiện đại; tối ưu sự dụng/khoảng trắng/typography/màu/component; đảm bảo responsive, accessibility, performance và i18n/RTL mà không làm phức tạp thiết kế.

## Nguyên tắc cốt lõi

1. **Nội dung trước, thiết kế sau:** chốt mục tiêu, đối tượng, nội dung chính và hành động CTA trước khi chọn màu/ font.
2. **Nhất quán > mới:** một hệ thống spacing, radius, typography, màu, shadow được tái sử dụng thay vì đổi theo từng section.
3. **Thứ bậc rõ:** mắt phải đi theo thứ tự H1 > H2 > body > caption. Chỉ một thứ bậc mạnh mỗi màn hình.
4. **Không gian trắng là thiết kế:** khoảng trắng tạo phân tách và tăng độ chuyên nghiệp; không nhồi mọi chỗ.
5. **Đẹp phải dùng được:** dễ đọc, dễ thao tác, responsive, accessible, nhanh.
6. **Giới hạn màu:** tối đa 2 màu bản sắc + 1 màu nhấn; neutral chiếm phần lớn bầu trời.
7. **Tham khảo để lấy giải pháp, không copy nguyên mẫu:** giữ được lập luận thiết kế, không chép layout/logo/ hình ảnh.
8. **Tối giản có chủ đích:** ít nút, ít khung, ít màu; khoảng trắng, lưới và nhịp điệu là chủ đạo. Không tối giản bằng cách cắt thông tin quan trọng.
9. **Hiệu ứng có ngân sách:** mỗi trang 1–3 "signature moment"; hiệu ứng phải tăng hiểu biết/tỏa cảm xúc, không chặn thao tác, không làm chậm site; tôn trọng `prefers-reduced-motion`.

## Quy tắc chi tiết

Skill này tổ chức quy tắc theo từng lớp:
- Màu sắc, typography, layout/grid, component, icon: các section `Hệ thống màu sắc`, `Typography: Roboto`, `Layout và grid`, `Component và trạng thái`, `Icon design`.
- i18n/RTL, accessibility/performance, triển khai: `Đa ngôn ngữ / i18n`, `Accessibility và performance`, `Quy trình triển khai`.
- Checklist hoàn thành: `Checklist áp dụng`.
- Anti-patterns và mẫu CSS: `Anti-patterns`, `Mẫu nhanh`.

## Hệ thống màu sắc

### Vai trò màu

| Vai trò | Dùng cho | Ghi chú |
|---------|---------|---------|
| `bg` | Nền trang | Trắng hoặc xám rất nhạt |
| `surface` | Card, modal, form | Tách khỏi `bg` bằng border/shadow nhẹ |
| `text` | Chữ chính | Tối, không dùng pure black `#000` nếu có thể |
| `muted` | Desc, label phụ, placeholder | Tối thiểu vẫn đạt contrast AA |
| `primary` | Nút chính, link, active, tiêu đề quan trọng | Dùng cho hành động chính |
| `primary-hover` | Hover/focus của primary | Sáng hơn/tối hơn rõ rệt |
| `accent` | Nhấn nhỏ: badge, icon, highlight, CTA phụ | Không dùng cho body chữ dài |
| `border` | Đường kẻ, input, card | Nhẹ, đủ phân biệt |
| `success` / `warning` / `danger` | Trạng thái | Luôn kèm icon/text, không chỉ màu |

- Tỷ lệ gợi ý: **60% neutral/nền, 30% primary, 10% accent**.
- Màu accent chỉ nên chiếm ít; nếu accent dùng cho CTA chính thì phải đảm bảo chữ trên nó contrast đủ.
- Không dùng quá 2 gradient; nếu dùng: 2 màu, hướng tinh tế, opacity thấp, không đặt chữ nhỏ trên gradient tối.
- Dark mode (nếu cần) là hệ token riêng, không chỉ đảo màu: nền `#0F172A`-ish, surface `#1E293B`-ish, text `#F8FAFC`, muted `#94A3B8`, border `#334155`; kiểm tra lại contrast.

### 6 bộ palette hiện đại, chuyên nghiệp

| Phong cách | Primary | Deep/nền tối | Accent | Surface | Chữ chính | Muted | Border |
|-----------|---------|-------------|--------|---------|-----------|-------|--------|
| Trust Blue (SaaS/corporate) | `#2563EB` | `#0F172A` | `#38BDF8` | `#F8FAFC` | `#0F172A` | `#475569` | `#E2E8F0` |
| Emerald (finance/health) | `#047857` | `#111827` | `#34D399` | `#ECFDF5` | `#111827` | `#4B5563` | `#E5E7EB` |
| Violet (creative/tech) | `#6D28D9` | `#1E1B4B` | `#A78BFA` | `#F5F3FF` | `#1E1B4B` | `#57534E` | `#E7E5E4` |
| Amber (warm/editorial) | `#B45309` | `#1C1917` | `#F59E0B` | `#FAFAF9` | `#1C1917` | `#57534E` | `#E7E5E4` |
| Teal (eco/health) | `#0F766E` | `#134E4A` | `#2DD4BF` | `#F0FDFA` | `#134E4A` | `#475569` | `#CCFBF1` |
| Slate + Coral (friendly/modern) | `#334155` | `#0F172A` | `#FB7185` | `#F8FAFC` | `#0F172A` | `#475569` | `#E2E8F0` |

Cách dùng gợi ý:

- `primary` cho nút chính, tiêu đề, link; `deep` cho navbar/footer/hero tối hoặc tiêu đề lớn; `accent` cho icon/nhấn nhỏ; `surface` cho card; `text`/`muted` cho nội dung.
- Nếu nền là `deep`, dùng chữ sáng và accent/cream làm điểm nhấn; không trộn quá 3 vùng màu trong một section.
- Kiểm tra contrast bằng công cụ (WebAIM Contrast Checker, browser devtools): text thường **4.5:1**, chữ lớn **3:1**, viền/component **3:1**.
- Màu trạng thái nên có kèm ký hiệu/ngôn ngữ (đ dấu, icon, text), không phụ thuộc màu chỉ.

### Token CSS khởi tạo

```css
:root {
  --color-bg: #ffffff;
  --color-surface: #f8fafc;
  --color-text: #0f172a;
  --color-muted: #475569;
  --color-primary: #2563eb;
  --color-primary-hover: #1d4ed8;
  --color-accent: #38bdf8;
  --color-border: #e2e8f0;
  --color-danger: #b91c1c;
  --color-success: #047857;

  --font-sans: "Roboto", "Helvetica Neue", Arial, sans-serif;
  --radius-sm: 8px;
  --radius-md: 12px;
  --radius-lg: 16px;
  --shadow-sm: 0 1px 2px rgba(15, 23, 42, 0.06);
  --shadow-md: 0 4px 12px rgba(15, 23, 42, 0.08);
  --shadow-lg: 0 12px 32px rgba(15, 23, 42, 0.12);

  --space-1: 4px;
  --space-2: 8px;
  --space-3: 12px;
  --space-4: 16px;
  --space-5: 24px;
  --space-6: 32px;
  --space-7: 48px;
  --space-8: 64px;
  --space-9: 96px;
  --space-10: 128px;
}
```

## Typography: Roboto

- Font stack: `"Roboto", "Helvetica Neue", Arial, sans-serif`. Roboto hỗ trợ tốt Latin, Vietnamese, Greek, Cyrillic; kiểm tra subset/font file có dấu tiếng Việt.
- Ưu tiên self-host WOFF2, preload font quan trọng, `font-display: swap`; có fallback font với metric gần để giảm layout shift.
- Chỉ dùng 3 weight cho UI: `400` body, `500` label/button/nav, `700` tiêu đề. Dùng `900` rất hạn chế cho display nếu cần.
- Body: 16–18px, line-height 1.6, max 60–75 ký tự/dòng (`max-width: 65ch`). Tiêu đề: line-height 1.1–1.2, letter-spacing nhẹ `-0.01em` đến `-0.02em`.
- Label/uppercase: 12–14px, weight 500/700, letter-spacing `0.08em`; không dùng all-caps cho tiếng Việt dài vì khó đọc.
- Khoảng dòng tiếng Việt nên thoáng (1.6 trở lên), tránh line-height quá chặt với dấu/uti.

| Token | Desktop | Mobile | Line-height | Dùng |
|-------|---------|--------|-------------|------|
| display | 56–72px | 36–48px | 1.05–1.15 | Hero H1 |
| h1 | 40–56px | 32–40px | 1.15 | Trang/chương |
| h2 | 32–40px | 26–32px | 1.2 | Section |
| h3 | 24–28px | 22–24px | 1.25 | Card/sub-section |
| body | 17–18px | 16px | 1.6 | Nội dung |
| small | 15px | 14px | 1.5 | Hỗ trợ, meta |
| label | 13px | 13px | 1.4 | Label, eyebrow |

- Dùng `rem` cho font-size/spacing, `px` cho border/radius khi cần; đảm bảo zoom 200% không mất nội dung.
- Không dùng Roboto Mono cho toàn site; chỉ code/ dữ liệu kỹ thuật nếu cần.
- Nếu brand cần cá tính hơn, giữ Roboto cho body và dùng một display font cho tiêu đề, nhưng không đổi quá nhiều font.

## Layout và grid

- Grid 12 cột desktop, 8 cột tablet, 4 cột mobile; gutter 24px (mobile 16px).
- Max width container: 1200px (content rộng) hoặc 1280px; padding ngang 24px mobile, 32–48px desktop. Nội dung đọc không nên quá 1200px.
- Breakpoints mobile-first: `480px`, `768px`, `1024px`, `1280px`, `1536px`. Kiểm tra 320px, 375px, 768px, 1024px, 1440px, 1920px.
- Spacing scale 4px: `4, 8, 12, 16, 24, 32, 48, 64, 96, 128`. Dùng thang này, không tự sinh khoảng arbitrary.
- Section padding dọc: 64px mobile, 96–128px desktop; giữa các block 32–64px.
- Hero: min-height 60–80vh, 2 cột desktop (text ~55%, visual ~45%), stack mobile; H1 tối đa 2 dòng, subcopy tối đa 2 dòng, tối đa 2 CTA; có trust/logo row nếu phù hợp. Minimal: 1 hero, 3–5 section, ít card; dùng grid/divider/whitespace thay cho khung chồng lớp.
- Card: chiều cao bằng nhau, padding 24–32px, radius 12–16px, border 1px, shadow nhẹ; ảnh 4/3 hoặc 16/10, `object-fit: cover`.
- Form: mobile một cột, desktop tối đa 560–640px; label trên input, input 16px (tránh zoom iOS), chiều cao 44–48px, gap 16–24px.
- Navigation: logo trái, link giữa/phải, CTA phải; tối đa 5–7 link; sticky + blur nhẹ nếu cần; mobile drawer/danh sách; mục tiêu chạm 44px.
- Footer: 4 cột desktop, stack mobile; spacing 32–48; cột liên kết 2 cột trên mobile nếu cần.
- Canh trái cho văn bản dài; canh giữa chỉ dùng hero ngắn, CTA, quote, section ngắn. Không canh giữa cả đoạn đọc dài.
- Dùng lưới và alignment để tạo cảm giác có hệ thống; canh theo baseline 8px; canh thị giác (optical alignment) cho icon/logo.

## Phong cách tối giản và hiệu ứng hiện đại

### Tối giản có chủ đích

- Ít thành phần hơn nhưng đủ: 1 hero, 3–5 section chính, 1 CTA chính mỗi view. Bỏ card/khung/đổ bóng khi divider, grid, khoảng trắng đã đủ tách.
- Chọn 1 "visual anchor" (typography lớn, ảnh, màu accent) và một hệ thống hình thức; không thêm decoration thứ hai.
- Màu: neutral chiếm phần lớn, primary cho hành động/tiêu đề, accent cho 1–3 điểm nhấn. Không dùng nhiều màu block/section.
- Typography: thang 3–4 mức rõ rệt; H1 lớn, body thoáng; tránh quá nhiều cỡ/weight. Roboto vẫn là font chính.
- Layout: dùng grid 12 cột nhưng có thể chỉ chiếm 5–8 cột; hướng editorial/asymmetric, canh trái, full-bleed section; whitespace dọc 96–128px desktop.
- Card chỉ dùng khi cần so sánh/lưới dữ liệu; nếu không, dùng list/divider/grid nguyên. Ảnh ít nhưng chất, tỉ lệ rõ; tránh stock sáo.
- Shadow/bo góc dùng thang nhỏ, nhất quán; minimal ưu tiên border/divider hơn shadow đậm. Bo góc 8–16px, không đổi qua lại.

### Hiệu ứng: ngân sách và nguyên tắc

- Mỗi trang 1–3 "signature moments" (hero, scroll story, micro-interaction). Không hiệu ứng ở mọi element.
- Mỗi effect trả lời: nó giúp người dùng hiểu gì, hoặc tạo niềm tin/độ dễ thương? Nếu không trả lời, bỏ.
- Duration: hover/micro 120–250ms; reveal/enter 400–700ms; exit 150–250ms. Easing `cubic-bezier(0.2, 0.8, 0.2, 1)` hoặc `ease-out`. Stagger 50–100ms, tối đa 8–12 item; không delay dài.
- Chỉ animate `transform`/`opacity` (và `filter` hạn chế); không animate width/top/margin gây layout. Dùng `will-change` ngắn hạn, `contain`/`content-visibility` khi cần; tắt khi offscreen.
- Trigger: hover/focus cho micro; scroll/IntersectionObserver cho reveal, chỉ chạy một lần; không block tương tác, không scroll-jacking, không autoplay thông tin quan trọng.
- Touch: giảm hiệu ứng theo `@media (hover: none)`; không custom cursor/spotlight/drag trên mobile nếu làm khó thao tác.
- Accessibility: `prefers-reduced-motion` tắt/giảm; focus visible; custom cursor không thay thế nhãn/hành động; text trên nền động phải contrast đủ; animation không gây mỏi/ chuyển động lớn.

| Hiệu ứng | Dùng khi | Giới hạn/an toàn |
|----------|---------|------------------|
| Scroll reveal: opacity + translateY 16–24px, stagger | Section/card dưới fold, kể chuyện | Chạy một lần; không để CTA/khung cảnh phụ thuộc duy nhất; reduced motion |
| Magnetic/hover button, link | Micro-thao tác, CTA chính | Chỉ fine pointer; scale 1.02/dịch 8–12px; focus vẫn rõ; không thay phản hồi click |
| Text/mask reveal cho H1 | Hero/câu chốt mạnh | Chỉ heading/ngắn; không chặn LCP; có fallback no-JS/reduced motion |
| Spotlight/gradient follow cursor trên card | Tạo chiều sâu nhẹ | Opacity thấp; không cần thiết; tắt touch/reduced motion; không làm khó chọn text |
| Glass/blur nav trên scroll | Header hiện đại | Blur 8–12px, background fallback; không blur toàn màn hình; kiểm tra hiệu năng/accessibility |
| Marquee logo/trường diễn | Bằng chứng/thương hiệu, không thông tin quan trọng | Pause hover/focus, duplicate cho screen reader, tốc độ chậm; không dùng cho thông tin quan trọng |
| Counter/số liệu khi scroll | Số liệu nổi bật | Giá trị cuối luôn accessible; reduced motion; không animate quá 1–2s |
| View/Page transition | Luồng đi qua màn hình | 150–300ms, fallback; không làm chậm navigation; View Transitions API nếu hỗ trợ |
| Custom cursor | Trang portfolio/creative, tương tác rõ | Desktop/fine pointer; thay thế rõ ràng, có label; không dùng trên touch; không ẩn cursor mặc định nếu khó hiểu |
| Sticky/horizontal scroll story | Editorial/portfolio, kể chuyện | Touch-friendly, không kẹt, có fallback; reduced motion; không dùng thay navigation chính |
| Gradient text, grain/noise | Nhấn display/accent, texture nhẹ | Gradient text chỉ chữ lớn, contrast kiểm; grain 2–5%, `pointer-events: none`, không làm khó đọc |
| Image parallax/scale 1.02–1.05 | Hero/ảnh lớn | Parallax 0.1–0.2; `prefers-reduced-motion`; không gây jank; ảnh có `aspect-ratio` |

Signature idea gợi ý: chọn **một** trong ba hướng — (1) hero typography/magnetic CTA mạnh, (2) scroll reveal + sticky/horizontal story, (3) marquee/glass nav + micro-interaction. Không cộng cả ba nếu site chưa cần; tổng thể phải vẫn gọn và nhanh.

```css
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
    scroll-behavior: auto !important;
  }

  .js .reveal {
    opacity: 1;
    transform: none;
  }
}

.js .reveal {
  /* Chỉ apply khi JS đã thêm .js; nếu không, nội dung vẫn hiển thị */
  opacity: 0;
  transform: translateY(16px);
}

.js .reveal.is-visible {
  opacity: 1;
  transform: translateY(0);
}

@media (hover: none) {
  .magnetic-card {
    transform: none;
  }
}
```

## Component và trạng thái

### Button

| Loại | Dùng khi | Styling |
|------|---------|---------|
| Primary | Một hành động chính mỗi view | Nền primary, chữ trắng/nhận diện, radius 10–12px, height 44–48px, padding 16/24, weight 500 |
| Secondary | Hành động phụ | Nền trắng/surface, border primary/nền, chữ primary |
| Ghost | Trang nặng, link quan trọng hơn | Không nền, chỉ chữ/icon, underline trên hover |
| Danger | Xóa/xóa bỏ | Nền danger, chữ trắng, xác nhận nếu phá huỷ |

- Hover đổi tối/sáng 8–12%; focus: ring 3px primary + offset 2px; disabled giảm opacity nhưng vẫn đọc được; active nắm nhẹ.
- Icon trong button 20px, gap 8px; button chỉ icon cần `aria-label` và target 44×44.
- Không đặt quá 2 CTA tương đương nhau ở một nơi; thứ bậc phải rõ.

### Card / list / form

- Card chỉ dùng khi cần so sánh/lưới dữ liệu; hover nhẹ `translateY(-2px)` hoặc scale 1.02 + shadow rõ hơn, không animation cho mọi card.
- Trạng thái form: default, focus (border primary + ring nhẹ), error (border danger + message + `aria-describedby`), success; validation sau blur hoặc submit, không báo lỗi khi đang gõ quá sớm.
- Placeholder không thay thế label. Error message nói cách sửa, không chỉ "Invalid".
- Badge/pill: radius 999, height 20–24px, font 12–14px, contrast đủ.
- Hình ảnh: tỉ lệ nhất quán, không kéo giãn méo; dùng `aspect-ratio`; alt text mô tả nội dung, không "image".

## Icon design

- Chọn **một bộ icon** duy nhất: Lucide, Heroicons, Tabler, Phosphor (kiểm tra license và version). Không trộn outline/filled/3D/line weight khác nhau.
- Thường dùng viewBox 24×24, stroke 1.5–2, round cap/join, fill `currentColor` cho outline. Giữ grid 24 và optical size 16/20/24.
- Kích thước: 16 inline với text nhỏ, 20 trong button/UI, 24 cho feature/nav/illustration nhẹ. Không resize SVG bằng cách vẽ lại path; dùng width/height + `currentColor`.
- Icon trang trí: `aria-hidden="true"`; icon mang ý nghĩa: có label/aria-label; button chỉ icon bắt buộc accessible name + tooltip nếu cần.
- Không dùng emoji như icon thương hiệu; không dùng icon thay nhãn trong navigation chính (dễ gây nhầm), trừ khi ngữ cảnh rất rõ.
- Màu icon: inherit text hoặc muted; accent chỉ cho trạng thái/nhấn quan trọng. Không đổi màu icon tùy ý theo section.
- Đối chiếu khổ, độ mờ, góc bo và khoảng cách với text; icon không được to hơn text quá mức khi là inline.

## Đa ngôn ngữ / i18n

Mọi chuỗi hiển thị ra người dùng đưa vào i18n key; không hard-code, không nối chuỗi bằng dấu cộng; dùng ICU/pluralization cho số lượng, ngày, giờ, tiền tệ.

Cấu trúc const đa ngôn ngữ và helper `t()`/`useT()` xem chi tiết tại skill `frontend` (bao gồm `lang`/`dir`, RTL, language switcher, hreflang, font đa ngôn ngữ). Skill này chỉ tập trung mặt trực quan i18n (RTL, `dir`/`lang`, font, hreflang, language switcher UI, contrast).

- Chuẩn bị cho **mở rộng 20–40%** (tiếng Đức/Thụy Sĩ có thể dài hơn); không fix height cho container chữ, cho button wrap, tránh chữ đè.
- Dùng `lang` và `dir` đúng; CSS logical properties: `margin-inline-start`, `padding-inline`, `inset-inline-start`, `text-align: start`. RTL phải mirror layout/navigation/icon theo ngữ cảnh, không chỉ đảo text.
- Language switcher: hiển thị tên ngôn ngữ bằng ngôn ngữ đó (`Tiếng Việt`, `English`, `العربية`), không dùng cờ làm ngôn ngữ (cờ = quốc gia). Nếu cần region, tách language/region rõ ràng.
- SEO: `hreflang` cho mọi bản ngôn ngữ/region, `lang` trên `<html>`, title/meta/OG dịch, URL nhất quán (subdir/query/domain) và sitemap, alt text dịch.
- Font: Roboto phù hợp Latin/Vietnamese/Greek/Cyrillic. Với Arabic/Hebrew/Indic/CJK, dùng Noto Sans/Noto Naskh/Noto Sans SC/JP hoặc font có hỗ trợ; không giả định Roboto phủ mọi ngôn ngữ.
- Tiếng Việt: kiểm tra dấu tiếng Việt trên mọi font/render, line-height thoáng, không all-caps dài; kiểm tra tên/thành phố/ngày theo locale.
- Dùng `Intl.DateTimeFormat`, `Intl.NumberFormat`, `Intl.RelativeTimeFormat` (hoặc thư viện tương đương) thay vì format cứng; vị trí tiền tệ/ngày theo locale.
- Dịch máy có thể dùng cho nháp, nhưng phải review brand/legal/marketing; giọng điệu và hành động CTA phải giữ nguyên.

## Accessibility và performance

- Semantic HTML, thẻ đúng thứ tự heading, landmark, skip link, focus visible, keyboard hoàn chỉnh, alt text, label cho input, error liên kết accessibility.
- Contrast WCAG AA: 4.5:1 text thường, 3:1 text lớn và UI component; kiểm tra cả state hover/focus/error/disabled.
- Tap target tối thiểu 44×44px; không scroll ngang từ 320px; hỗ trợ zoom 200%; `prefers-reduced-motion` tắt/giảm animation.
- Ảnh: `srcset`/`sizes`, WebP/AVIF, `loading="lazy"` cho dưới fold, LCP image `fetchpriority="high"` + không lazy; dùng `aspect-ratio` để tránh CLS.
- Font: preload subset cần, `font-display: swap`, fallback metric-adjusted; tránh FOUT/CLS lớn.
- Target Core Web Vitals: LCP < 2.5s, INP < 200ms, CLS < 0.1 trên mobile/desktop; giảm JS/third-party, optimize ảnh, cache đúng.
- Không autoplay audio/video kèm âm thanh; carousel tự chạy phải có pause/control; animation không làm luồng khó hiểu.

## Quy trình triển khai

1. Chốt mục tiêu, đối tượng, thông điệp, hành động chính, nội dung có sẵn/ cần viết; chọn 3–5 tham khảo để học giải pháp, không copy. Chọn 1–3 signature effects và effect budget trước khi vẽ.
2. Wireframe low-fidelity cho desktop/tablet/mobile; chốt hierarchy, CTA, số lượng link, nội dung quan trọng. Ưu tiên ít section/khung, nhiều khoảng trắng.
3. Tạo design tokens: màu (light/dark nếu cần), font/weight, spacing, radius, shadow, border, motion (duration/easing/reduced motion).
4. Thiết kế desktop trước, rồi tablet/mobile; kiểm tra text expansion, RTL, 320px, ảnh, form. Hiệu ứng chỉ thêm sau khi nội dung/hierarchy ổn.
5. Build component có trạng thái (default/hover/focus/active/disabled/error/loading); dùng icon một bộ; tối ưu ảnh/font. Implement effect bằng transform/opacity, test 60fps và reduced motion.
6. QA: contrast, keyboard/focus, responsive, i18n/RTL, performance, consistency, nội dung. Kiểm tra effect không chặn thao tác, không gây CLS/jank, không làm LCP tệ.
7. Iterating theo nội dung/phản hồi. Mỗi hiệu ứng phải có mục đích và "giá" dùng được; nếu không thấy cần, bỏ.

## Checklist áp dụng

- [ ] Mục tiêu và CTA chính rõ; thông điệp tóm tắt nhanh.
- [ ] Tối giản: 1 CTA chính, ít section/khung/màu; whitespace đủ; không cắt thông tin quan trọng.
- [ ] Palette 2 màu bản sắc + 1 nhấn; contrast AA; dark mode nếu có được kiểm.
- [ ] Roboto/weight nhất quán; scale typography; dấu tiếng Việt hiển thị đúng.
- [ ] Grid/breakpoints; 320–1920px không overflow, không cắt chữ.
- [ ] Spacing/radius/shadow đồng nhất; nhiều whitespace hợp lý; alignment đúng.
- [ ] Icon một bộ, kích thước/độ dày đồng nhất, accessible.
- [ ] 1–3 signature effects; mỗi effect có mục đích; không chặn tương tác/LCP.
- [ ] Reduced motion, keyboard, alt, label, zoom 200%; focus rõ; touch/fine pointer; effect không gây jank/CLS.
- [ ] Animation chủ yếu transform/opacity; test 60fps; không animate layout/blur rộng.
- [ ] i18n: key, plural, date/number/currency, language switcher bằng tên ngôn ngữ, `dir`/`lang`, hreflang (cấu trúc const xem skill `frontend`).
- [ ] Button/card/form có toàn bộ trạng thái; focus rõ; error hiểu được.
- [ ] Ảnh/font tối ưu; LCP/CLS/INP trong mục tiêu; lazy loading đúng.
- [ ] Không trộn style; không dùng gradient/đổ bóng/bo góc tùy tiện; mọi chi tiết đều phục vụ dùng.

## Anti-patterns

- Nhiều màu/gradient/đổ bóng/bo góc lẫn lộn; chữ quá nhỏ, contrast thấp; chữ trên ảnh bận rộn không overlay có kiểm soát.
- Trộn nhiều bộ icon; dùng emoji làm icon; icon-only nav không nhãn.
- Fixed-height cho container chữ gây cắt/overlap; hard-code text; bỏ qua mở rộng ngôn ngữ/RTL.
- Autoplay carousel/animation gây phiền; motion quá nhiều; modal/dropdown kẹt focus.
- Nhiều hiệu ứng cùng lúc, animation mọi element, parallax mạnh, scroll-jacking, custom cursor/spotlight trên touch, chữ trên nền động.
- Blur/đổ bóng/grain phủ rộng, animation layout/blur nhiều gây jank/CLS; signature effect quá 3 hoặc không có mục đích.
- Toàn trang cùng weight/ cỡ chữ, không hierarchy; canh giữa đoạn đọc dài; chữ tràn khung.
- Dùng stock photo sáo rỗng (gặp gỡ, bóng đèn) khi không bối cảnh; ảnh không tối ưu.
- Chỉ thiết kế desktop, không kiểm tra mobile/320px/zoom; bỏ qua accessibility.

## Mẫu nhanh

```css
.container {
  width: min(100% - 48px, 1200px);
  margin-inline: auto;
}

.section {
  padding-block: clamp(48px, 8vw, 128px);
}

.grid {
  display: grid;
  gap: var(--space-6);
  grid-template-columns: repeat(12, 1fr);
}

@media (max-width: 767px) {
  .grid {
    grid-template-columns: repeat(4, 1fr);
  }
}

body {
  font-family: var(--font-sans);
  font-size: 1rem;
  line-height: 1.6;
  color: var(--color-text);
  background: var(--color-bg);
}
```

## Lưu ý / Ghi chú

- Giấy phép font/icon/ảnh phải phù hợp với quy mô dự án; không tải font/ảnh từ nguồn không rõ license.
- Khoảng màu/độ tương phản kiểm tra cả light/dark, zoom 200%, RTL và text expansion (điển hình tiếng Việt, Đức, Thụy Điển).
- Hiệu ứng chỉ nên thêm khi nội dung/hierarchy đã ổn; đo LCP/CLS/INP và test `prefers-reduced-motion`.
- Rà lại khi hệ thống thiết kế, font, trình duyệt mục tiêu hoặc yêu cầu a11y thay đổi.

## Tham chiếu

- Skill liên quan: `frontend` (const/i18n, RTL/UI), `testing-qa` (a11y/performance test), `api-contract-design` (nếu website có API).
- Tiêu chuẩn ngoại bộ: WCAG 2.2 AA, MDN CSS/Design, tài liệu chính thức của font/icon dùng trong dự án.
