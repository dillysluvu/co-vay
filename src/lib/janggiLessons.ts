import type { GameLessonMeta } from '../components/GameLessonLayout'
import { indexOf, type JgBoard, type JgColor, type JgPieceType } from './janggi'

export type JanggiObjective =
  | {
      kind: 'move'
      from: number
      to: number
      prompt: string
      success: string
    }
  | {
      kind: 'mate'
      prompt: string
      success: string
    }

export interface JanggiLesson extends GameLessonMeta {
  standard?: boolean
  setup?: Array<{ x: number; y: number; color: JgColor; type: JgPieceType }>
  toPlay: JgColor
  objective?: JanggiObjective
  readOnly?: boolean
}

export const JANGGI_LESSONS: JanggiLesson[] = [
  {
    id: 'janggi:board',
    number: 1,
    title: 'Bàn cờ Janggi — không sông, có đường chéo cung',
    kicker: 'Nhập môn',
    duration: '5 phút',
    level: 'Nhập môn',
    summary:
      'Janggi là cờ tướng truyền thống Triều Tiên trên bàn 9×10. Không có con sông ngăn cách, Tướng khởi đầu giữa cung, và bên Cho (Xanh) đi trước.',
    body: [
      'Cùng chung cội nguồn với cờ tướng nhưng Janggi mang bản sắc riêng rất rõ nét: bàn 9×10 hoàn toàn thông suốt không có sông, quân hình bát giác kích thước to nhỏ theo cấp bậc.',
      'Bên Cho (楚 — chữ Xanh) đi trước, đối đầu bên Han (漢 — chữ Đỏ). Tướng và hai Sĩ đều đi được dọc ngang lẫn đường chéo trong cung 3×3, thậm chí Xe và Pháo cũng tận dụng được đường chéo cung!',
    ],
    points: [
      {
        title: 'Cho (Xanh) đi trước',
        text: 'Khác cờ tướng (Đỏ đi trước), ở Janggi bên Cho chữ Xanh luôn mở màn.',
      },
      {
        title: 'Không có sông giới',
        text: 'Tượng và Tốt không bị giới hạn bởi sông — ván cờ giao tranh trực diện ngay từ đầu.',
      },
      {
        title: 'Quyền bỏ lượt (Han-su)',
        text: 'Nếu không bị chiếu, bạn được quyền nhường một lượt (Pass) để giữ thế trận kín kẽ.',
      },
    ],
    standard: true,
    toPlay: 'c',
    readOnly: true,
    quiz: {
      question: 'Điểm khác biệt nổi bật giữa bàn cờ Janggi và Cờ tướng là gì?',
      options: [
        'Janggi chơi trên bàn 8×8',
        'Janggi không có sông ngăn giữa bàn và bên Cho (Xanh) đi trước',
        'Janggi không có quân Pháo',
        'Tướng Janggi đi được khắp bàn cờ',
      ],
      answer: 1,
      explanation:
        'Bàn Janggi 9×10 không có sông giới, Tướng đứng tâm cung và bên Cho (Xanh) luôn đi trước.',
    },
  },
  {
    id: 'janggi:cannon',
    number: 2,
    title: 'Pháo Janggi (Po) luôn cần ngòi',
    kicker: 'Luật quân đặc trưng',
    duration: '4 phút',
    level: 'Nhập môn',
    summary:
      'Khác hẳn cờ tướng: Pháo trong Janggi PHẢI nhảy qua một quân ngòi ngay cả khi chỉ di chuyển thường — và không được nhảy qua hay ăn một quân Pháo khác!',
    body: [
      'Trong cờ tướng, Pháo đi thẳng bình thường và chỉ cần ngòi khi ăn. Ở Janggi, Pháo (包) bắt buộc phải có đúng một quân làm bàn đạp (ngòi) cho CẢ nước đi lẫn nước ăn.',
      'Ngoài ra có quy tắc "Pháo bất quá Pháo": Pháo không thể nhảy qua một quân Pháo khác, và cũng không thể ăn Pháo đối phương.',
    ],
    points: [
      {
        title: 'Đi hay ăn đều cần ngòi',
        text: 'Không có quân chắn trên đường thì Pháo không di chuyển được theo hướng đó.',
      },
      {
        title: 'Miễn nhiễm với Pháo khác',
        text: 'Pháo không dùng Pháo làm ngòi và không ăn được Pháo địch.',
      },
    ],
    setup: [
      { x: 4, y: 1, color: 'h', type: 'k' },
      { x: 4, y: 8, color: 'c', type: 'k' },
      { x: 1, y: 7, color: 'c', type: 'c' },
      { x: 1, y: 5, color: 'c', type: 'p' },
      { x: 1, y: 2, color: 'h', type: 'r' },
    ],
    toPlay: 'c',
    objective: {
      kind: 'move',
      from: indexOf(1, 7),
      to: indexOf(1, 2),
      prompt: 'Dùng Tốt Xanh ở b5 làm ngòi, bắn Pháo vượt qua để ăn Xe Đỏ ở b8!',
      success: 'Chuẩn xác! Pháo đã mượn Tốt làm bàn đạp bắn hạ Xe Han từ xa.',
    },
    quiz: {
      question: 'Quân nào KHÔNG thể làm ngòi cho Pháo trong Janggi?',
      options: ['Tốt', 'Mã', 'Một quân Pháo khác', 'Xe'],
      answer: 2,
      explanation:
        'Luật Janggi cấm Pháo nhảy qua Pháo khác và cũng cấm Pháo ăn Pháo.',
    },
  },
  {
    id: 'janggi:elephant',
    number: 3,
    title: 'Tượng (Sang) sải bước xa khắp bàn',
    kicker: 'Cách đi quân',
    duration: '4 phút',
    level: 'Cơ bản',
    summary:
      'Tượng Janggi đi 1 ô thẳng rồi 2 ô chéo ra ngoài — sải bước dài hơn cả Mã và đi được khắp toàn bàn cờ, với 2 điểm có thể bị cản chân.',
    body: [
      'Trong khi Tượng cờ tướng bị giữ ở sân nhà, Tượng Janggi (象) là quân tấn công tầm xa cực kỳ độc đáo: bước 1 ô ngang/dọc rồi vươn 2 ô chéo cùng hướng (tạo hình chữ nhật 2×3).',
      'Để Tượng nhảy được, cả hai giao điểm trung gian trên đường đi (điểm thẳng đầu tiên và điểm chéo tiếp theo) đều phải trống.',
    ],
    points: [
      {
        title: '1 thẳng + 2 chéo',
        text: 'Tầm nhảy của Tượng phủ dài tới 3 hàng và 2 cột (hoặc ngược lại).',
      },
      {
        title: 'Hai điểm cản chân',
        text: 'Chỉ cần một quân đứng chặn ở bước 1 hoặc bước 2, Tượng sẽ bị khóa hướng đó.',
      },
    ],
    setup: [
      { x: 4, y: 1, color: 'h', type: 'k' },
      { x: 4, y: 8, color: 'c', type: 'k' },
      { x: 2, y: 6, color: 'c', type: 'e' },
      { x: 4, y: 3, color: 'h', type: 'h' },
    ],
    toPlay: 'c',
    objective: {
      kind: 'move',
      from: indexOf(2, 6),
      to: indexOf(4, 3),
      prompt: 'Đường nhảy đang thông thoáng! Hãy cho Tượng Xanh ở c4 tung cú nhảy 1 thẳng + 2 chéo ăn Mã Đỏ ở e7.',
      success: 'Quá chuẩn! Sải bước xa của Tượng Janggi có thể tập kích bất ngờ từ rất xa.',
    },
    quiz: {
      question: 'Tượng Janggi di chuyển theo quỹ đạo nào?',
      options: [
        '2 ô chéo giống tượng cờ tướng',
        '1 ô thẳng rồi 1 ô chéo như Mã',
        '1 ô thẳng rồi 2 ô chéo ra ngoài, đi được khắp bàn',
        'Đi chéo không giới hạn như tượng cờ vua',
      ],
      answer: 2,
      explanation:
        'Tượng Janggi đi 1 bước thẳng + 2 bước chéo (tổng 2×3) và tự do sang sân đối phương.',
    },
  },
  {
    id: 'janggi:palace-diag',
    number: 4,
    title: 'Xe và Tốt mượn đường chéo cung',
    kicker: 'Đường chéo cung',
    duration: '4 phút',
    level: 'Cơ bản',
    summary:
      'Trong cung 3×3 có vẽ hai đường chéo: Xe được trượt thẳng dọc đường chéo cung, Pháo được nhảy chéo qua tâm cung, còn Tốt tiến vào cung địch cũng đi chéo được!',
    body: [
      'Đừng bao giờ quên các đường chéo bên trong cung tướng! Một quân Xe đứng ở góc cung có thể lao chéo xuyên tâm cung ăn quân ở góc đối diện chỉ trong một nước.',
      'Ngay cả Tốt (卒/兵) trong Janggi cũng mạnh hơn cờ tướng: ngay từ nước đầu tiên Tốt đã được đi ngang sang trái/phải, và khi lọt vào cung đối thủ còn đi chéo tiến lên được.',
    ],
    points: [
      {
        title: 'Xe trượt chéo trong cung',
        text: 'Bốn góc cung và tâm cung nối liền nhau — Xe có thể tấn công chéo bất ngờ.',
      },
      {
        title: 'Tốt linh hoạt ngay từ đầu',
        text: 'Tốt đi tiến 1 ô hoặc ngang 1 ô ở mọi nơi trên bàn cờ.',
      },
    ],
    setup: [
      { x: 4, y: 0, color: 'h', type: 'k' },
      { x: 4, y: 8, color: 'c', type: 'k' },
      { x: 3, y: 2, color: 'c', type: 'r' },
      { x: 5, y: 0, color: 'h', type: 'r' },
    ],
    toPlay: 'c',
    objective: {
      kind: 'move',
      from: indexOf(3, 2),
      to: indexOf(5, 0),
      prompt: 'Tâm cung Đỏ đang trống! Hãy trượt Xe Xanh ở d8 đi chéo xuyên cung ăn Xe Đỏ ở f10.',
      success: 'Tuyệt vời! Tận dụng đường chéo cung là bí quyết sắc bén nhất của người chơi Janggi.',
    },
    quiz: {
      question: 'Trong cung tướng 3×3 của Janggi, quân Xe có thể đi như thế nào?',
      options: [
        'Chỉ đi ngang và dọc như ngoài cung',
        'Đi ngang, dọc VÀ trượt theo hai đường chéo của cung',
        'Không được đi vào trong cung',
        'Chỉ đi được từng bước một trong cung',
      ],
      answer: 1,
      explanation:
        'Xe được quyền trượt theo các đường chéo vẽ sẵn bên trong cả hai cung tướng.',
    },
  },
  {
    id: 'janggi:mate',
    number: 5,
    title: 'Phối hợp Song Xe & Tốt chiếu bí',
    kicker: 'Sát cục',
    duration: '5 phút',
    level: 'Trung cấp',
    summary:
      'Khóa chặt mọi đường thoát ngang, dọc và chéo trong cung tướng để hoàn tất đòn chiếu bí Janggi.',
    body: [
      'Vì Tướng Janggi có tới 9 vị trí và đi chéo được qua tâm cung, việc khóa đường thoát cần phối hợp chặt chẽ giữa quân chủ lực và quân phụ trợ như Tốt đi ngang.',
      'Hãy quan sát Tướng Đỏ đang bị dồn vào góc cung d10: một Xe đã khóa cột e, Tốt Xanh đang khống chế ô d9 — chỉ còn một đòn kết liễu hàng đáy!',
    ],
    points: [
      {
        title: 'Chặn cả đường chéo thoát thân',
        text: 'Luôn kiểm tra xem Tướng đối thủ có chạy chéo ra tâm cung được hay không.',
      },
      {
        title: 'Tốt đi ngang khóa cửa cung',
        text: 'Nhờ đi ngang tự do, một quân Tốt đứng cạnh cung có thể bịt kín cửa thoát của Tướng.',
      },
    ],
    setup: [
      { x: 3, y: 0, color: 'h', type: 'k' },
      { x: 8, y: 5, color: 'h', type: 'p' },
      { x: 4, y: 8, color: 'c', type: 'k' },
      { x: 4, y: 2, color: 'c', type: 'r' },
      { x: 2, y: 1, color: 'c', type: 'p' },
      { x: 0, y: 1, color: 'c', type: 'r' },
    ],
    toPlay: 'c',
    objective: {
      kind: 'mate',
      prompt: 'Xe ở e8 đã khóa cột e, Tốt ở c9 khóa ô d9. Hãy đưa Xe còn lại lên hàng đáy chiếu bí Tướng Đỏ!',
      success: 'Chiếu bí trọn vẹn! Tướng Han không còn bất kỳ ô ngang, dọc hay chéo nào để thoát.',
    },
    quiz: {
      question: 'Ván cờ Janggi kết thúc bằng thắng lợi khi nào?',
      options: [
        'Khi ăn hết Tốt đối phương',
        'Khi chiếu bí khiến Tướng đối phương không còn nước hợp lệ thoát chiếu',
        'Khi đi đủ 40 nước',
        'Khi đưa Tướng sang cung đối phương',
      ],
      answer: 1,
      explanation:
        'Giống cờ vua và cờ tướng, mục tiêu tối thượng của Janggi là chiếu bí Tướng đối phương.',
    },
  },
]

export function buildJanggiLessonBoard(lesson: JanggiLesson): JgBoard {
  const board: JgBoard = Array(90).fill(null)
  if (!lesson.setup) return board
  for (const item of lesson.setup) {
    board[indexOf(item.x, item.y)] = { color: item.color, type: item.type }
  }
  return board
}
