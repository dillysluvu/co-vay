# Cờ Vây — Một bàn cờ. Vô hạn cách nghĩ.

Web học và chơi cờ vây bằng tiếng Việt, gồm bài học tương tác và bàn cờ chơi được với máy hoặc hai người.

**Demo:** https://co-vay-two.vercel.app

## Tính năng

- **8 bài học tương tác**: bàn cờ, khí, bắt quân, tự sát, luật ko, mắt và sự sống, tính điểm, khai cuộc.
- **Chơi cờ**: bàn 9×9, 13×13, 19×19; đấu với AI 3 mức độ, hai người cùng thiết bị, hoặc online qua mã phòng trên hai thiết bị khác nhau.
- **Luật đầy đủ**: bắt quân, ko, siêu ko, tự sát, bỏ lượt, đầu hàng, hoàn tác.
- **Tính điểm**: đánh dấu quân chết, đếm lãnh thổ, komi, xem kết quả.
- **Tiện ích**: giao diện sáng/tối, lưu tiến độ và cài đặt trong trình duyệt, âm thanh, điều khiển bàn cờ bằng bàn phím.
- **Thiết kế responsive**: dùng tốt từ 320px đến màn hình lớn; tôn trọng `prefers-reduced-motion`.

## Công nghệ

- Vite 8 + React 19 + TypeScript
- CSS thuần với design tokens
- Canvas cho bàn cờ
- Fontsource: Lora (tiêu đề) + Be Vietnam Pro (nội dung)
- Phosphor Icons
- Vitest cho kiểm thử luật cờ và AI

## Chạy dự án

```bash
npm install
npm run dev
```

Mở `http://127.0.0.1:5173/`.

```bash
npm run build    # kiểm tra TypeScript và build production vào dist/
npm run preview  # xem bản build
npm test         # chạy 20 bài kiểm thử
```

## Cấu trúc

```text
src/
  components/     Header, Footer, LogoMark, Board
  pages/          Home, Learn, Play, Online
  lib/            luật cờ, AI, bài học, router, tiến độ, âm thanh, chơi online
  styles/         tokens, base, components, pages
design-system/
  c-v-y/          MASTER.md và ghi chú thiết kế
tests/            kiểm thử luật cờ và AI
```

## Ghi chú

- Không có backend hay tài khoản. Tiến độ học, giao diện và cài đặt được lưu bằng `localStorage`.
- Toàn bộ nội dung và giao diện dùng tiếng Việt.
