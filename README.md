# Kỳ Đạo — Tĩnh một nước cờ. Sáng cả thế cục.

Web học và chơi năm loại cờ bằng tiếng Việt: **cờ vây, caro, cờ vua, cờ tướng và shogi**. Mỗi bàn cờ có chế độ chơi với máy, hai người cùng thiết bị, bài học tương tác và giao diện riêng.

**Demo:** https://kydaoquan.vercel.app

## Tính năng

### Năm bàn cờ

- **Cờ vây** — bàn 9×9, 13×13, 19×19; luật khí, ko, siêu ko, tự sát; đếm điểm, komi, đánh dấu quân chết.
- **Caro** — bàn 15×15, nối năm quân, AI ba mức độ biết chặn bốn và mở ba.
- **Cờ vua** — luật FIDE đầy đủ qua `chess.js`: nhập thành, phong cấp, bắt tốt qua đường, chiếu hết và hòa; AI minimax.
- **Cờ tướng** — bàn 9×10, cung tướng, sông giới, mã cản chân, tượng không qua sông, pháo cần ngòi, tướng không đối mặt.
- **Shogi** — bàn 9×9, phong cấp, thả quân, nifu, uchifuzume, quân bị bắt đổi phe; AI ba mức độ.

### Học và chơi

- **28 bài học tương tác**: 8 bài cờ vây + 5 bài cho mỗi bàn cờ còn lại. Mỗi bài có thế cờ nhỏ để tự tay đi và câu hỏi ôn tập.
- **AI ba mức độ** cho cả năm game, từ nhập môn đến khó.
- **Hai người cùng thiết bị** với bàn cờ luân phiên.
- **Online cả năm game** (cờ vây, caro, cờ vua, cờ tướng, shogi) qua mã phòng trên MQTT công cộng, không cần backend hay tài khoản.
- **Bạn bè**: mã kết bạn lưu cục bộ, danh sách bạn bè và nút mời kèm mã phòng khi mở phòng online.
- **Tiện ích**: giao diện sáng/tối, lưu tiến độ và cài đặt trong trình duyệt, âm thanh, điều khiển bàn cờ bằng bàn phím.
- **Thiết kế responsive**: dùng tốt từ 320px đến màn hình lớn; tôn trọng `prefers-reduced-motion`.

## Công nghệ

- Vite 8 + React 19 + TypeScript
- CSS thuần với design tokens
- Canvas cho bàn cờ vây; lưới DOM + SVG cho bàn caro, cờ vua, cờ tướng và shogi
- `chess.js` cho luật cờ vua
- `mqtt` trên WebSocket cho phòng online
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
npm test         # chạy 56 bài kiểm thử
```

## Cấu trúc

```text
src/
  components/     Header, Footer, LogoMark, GameThumb, các bàn cờ, bài học, bạn bè
  pages/          Home, Games, LearnHub, Play, Learn, Online, BoardOnline, Caro, Chess, Xiangqi, Shogi
  lib/            catalog, luật và AI từng game, bài học, router, tiến độ, âm thanh, online, bạn bè
  styles/         tokens, base, components, pages, games
tests/            kiểm thử luật cờ và AI
```

## Ghi chú

- Không có backend hay tài khoản. Tiến độ học, giao diện, cài đặt và danh sách bạn bè được lưu bằng `localStorage`.
- Phòng online dùng máy chủ MQTT công cộng miễn phí; mã phòng là khóa truy cập. Mã bắt đầu bằng H (cờ vây), C (caro), V (cờ vua), T (cờ tướng) hoặc S (shogi). Chủ phòng xác thực nước đi và phát lại trạng thái cho khách.
- Toàn bộ nội dung và giao diện dùng tiếng Việt.
