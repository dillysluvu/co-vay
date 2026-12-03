import type { GameLessonMeta } from '../components/GameLessonLayout'
import { indexOf, type CoUpPiece, type XqColor, type XqPieceType } from './coup'

export type CoUpObjective =
  | {
      kind: 'revealFrom'
      from: number
      prompt: string
      success: string
    }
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

export interface CoUpLesson extends GameLessonMeta {
  standard?: boolean
  setup?: Array<{
    x: number
    y: number
    color: XqColor
    actual: XqPieceType
    hidden: boolean
    slot: XqPieceType
  }>
  toPlay: XqColor
  objective?: CoUpObjective
  readOnly?: boolean
}

export const COUP_LESSONS: CoUpLesson[] = [
  {
    id: 'coup:setup',
    number: 1,
    title: 'Bàn cờ úp và 30 quân bí ẩn',
    kicker: 'Nhập môn',
    duration: '4 phút',
    level: 'Nhập môn',
    summary:
      'Cờ Úp dùng chung bàn cờ tướng 9×10, nhưng ban đầu chỉ có hai quân Tướng được ngửa — 30 quân còn lại đều úp sấp và tráo ngẫu nhiên.',
    body: [
      'Cờ Úp là biến thể dân gian cực kỳ phổ biến tại Việt Nam. Đầu ván, 15 quân mỗi bên (trừ Tướng) được úp mặt xuống, xáo trộn hoàn toàn ngẫu nhiên rồi xếp vào đúng 15 vị trí chuẩn của cờ tướng.',
      'Nhờ yếu tố bí ẩn này, không có khai cuộc thuộc lòng — mỗi ván cờ là một cuộc phiêu lưu mới về cả tính toán chiến thuật lẫn quản trị rủi ro.',
    ],
    points: [
      {
        title: 'Chỉ hai Tướng được ngửa',
        text: 'Tướng luôn nằm đúng vị trí trung tâm đáy cung và mở mặt từ đầu.',
      },
      {
        title: 'Đi theo vị trí đứng lúc úp',
        text: 'Quân úp ở vị trí Xe đi nước đầu như Xe, ở vị trí Pháo đi như Pháo — rồi ngay lập tức lật mặt lộ thân phận thật!',
      },
    ],
    standard: true,
    toPlay: 'r',
    readOnly: true,
    quiz: {
      question: 'Khi bắt đầu ván Cờ Úp, những quân nào được lật ngửa sẵn?',
      options: [
        'Tướng và hai quân Xe',
        'Chỉ duy nhất hai quân Tướng',
        'Toàn bộ hàng Tốt phía trước',
        'Tất cả các quân đều úp kể cả Tướng',
      ],
      answer: 1,
      explanation:
        'Chỉ hai quân Tướng ngửa sẵn ở đáy cung; 30 quân còn lại úp mặt và được tráo ngẫu nhiên.',
    },
  },
  {
    id: 'coup:reveal',
    number: 2,
    title: 'Nước khui quân đầu tiên',
    kicker: 'Cách đi quân úp',
    duration: '4 phút',
    level: 'Nhập môn',
    summary:
      'Nước đi đầu tiên của một quân úp tuân theo vị trí ban đầu của nó. Ngay khi di chuyển xong, quân đó lật ngửa và từ lượt sau sẽ đi theo đúng tên thật.',
    body: [
      'Giả sử quân úp đang đứng ở góc dưới bên trái (ô a1 — vị trí của Xe). Ở nước đầu tiên, bạn được kéo nó đi thẳng dọc biên như một quân Xe thật sự.',
      'Ngay khi đặt xuống, nó lật ngửa lộ ra là Pháo, Mã hay Tốt — từ nước kế tiếp trở đi, nó sẽ di chuyển theo đúng quân thật vừa lộ diện.',
    ],
    points: [
      {
        title: 'Vị trí Xe rất giá trị để khui',
        text: 'Quân úp ở góc có thể lao thẳng sang phần sân địch ngay ở nước đầu tiên.',
      },
      {
        title: 'Lộ mặt là đổi cách đi',
        text: 'Nếu khui vị trí Xe mà ra Tốt đã qua sông, từ lượt sau quân đó chỉ đi từng bước như Tốt.',
      },
    ],
    setup: [
      { x: 4, y: 0, color: 'b', actual: 'k', hidden: false, slot: 'k' },
      { x: 4, y: 9, color: 'r', actual: 'k', hidden: false, slot: 'k' },
      { x: 0, y: 9, color: 'r', actual: 'c', hidden: true, slot: 'r' },
      { x: 8, y: 0, color: 'b', actual: 'h', hidden: true, slot: 'r' },
    ],
    toPlay: 'r',
    objective: {
      kind: 'revealFrom',
      from: indexOf(0, 9),
      prompt: 'Quân úp Đỏ đang đứng ở vị trí Xe (góc trái dưới). Hãy di chuyển nó lên cột biên để lật mặt!',
      success: 'Chuẩn xác! Quân úp đi theo vị trí Xe rồi lật ngửa thành Pháo.',
    },
    quiz: {
      question: 'Một quân úp đứng ở vị trí Mã khi đi nước đầu tiên sẽ di chuyển thế nào?',
      options: [
        'Đi theo quân thật ẩn bên dưới',
        'Đi theo kiểu Mã (hình chữ L), sau đó mới lật ngửa lộ quân thật',
        'Chỉ được tiến thẳng 1 bước để lật',
        'Phải ăn được quân mới được lật',
      ],
      answer: 1,
      explanation:
        'Mọi quân úp đều đi nước đầu theo vị trí xuất phát ban đầu; chỉ sau khi đi xong mới lật ngửa.',
    },
  },
  {
    id: 'coup:advisor-bishop',
    number: 3,
    title: 'Sĩ rời cung, Tượng qua sông',
    kicker: 'Luật đặc trưng Cờ Úp',
    duration: '4 phút',
    level: 'Cơ bản',
    summary:
      'Khác với cờ tướng chuẩn, trong Cờ Úp quân Sĩ và quân Tượng sau khi lật ngửa được phép tự do vượt cung, qua sông tấn công khắp bàn cờ!',
    body: [
      'Vì Sĩ và Tượng có thể lật ra ở bất kỳ đâu trên bàn cờ (thậm chí ngay bên sân đối thủ), luật Cờ Úp cho phép Sĩ đi chéo 1 ô và Tượng đi chéo 2 ô (vẫn cản mắt) tự do toàn bàn.',
      'Nhờ vậy, Tượng qua sông có thể ăn thẳng quân địch ở hậu phương, còn Sĩ lật gần cung địch trở thành mũi giáp công yểm trợ chiếu bí cực kỳ lợi hại.',
    ],
    points: [
      {
        title: 'Tượng không bị sông chặn',
        text: 'Tượng đã lật vẫn đi hình chữ Điền (2 ô chéo) và vẫn bị cản mắt, nhưng được băng qua sông tự do.',
      },
      {
        title: 'Sĩ trở thành quân tấn công',
        text: 'Sĩ đã lật không còn bị nhốt trong cung 3×3 mà có thể tiến sang tận cung đối phương.',
      },
    ],
    setup: [
      { x: 4, y: 0, color: 'b', actual: 'k', hidden: false, slot: 'k' },
      { x: 4, y: 9, color: 'r', actual: 'k', hidden: false, slot: 'k' },
      { x: 4, y: 5, color: 'r', actual: 'e', hidden: false, slot: 'p' },
      { x: 6, y: 3, color: 'b', actual: 'r', hidden: false, slot: 'p' },
    ],
    toPlay: 'r',
    objective: {
      kind: 'move',
      from: indexOf(4, 5),
      to: indexOf(6, 3),
      prompt: 'Dùng quân Tượng Đỏ ở giữa bàn vượt qua sông ăn gọn Xe Đen ở g7!',
      success: 'Đỉnh cao Cờ Úp! Tượng băng sông hạ gục Xe địch — điều không thể có ở cờ tướng thường.',
    },
    quiz: {
      question: 'Trong Cờ Úp, hai quân nào được mở rộng phạm vi đi so với cờ tướng truyền thống?',
      options: [
        'Tướng và Xe',
        'Sĩ và Tượng (sau khi lật được rời cung và qua sông)',
        'Pháo và Mã',
        'Tốt và Tướng',
      ],
      answer: 1,
      explanation:
        'Sau khi lật mặt, Sĩ được rời cung đi chéo toàn bàn và Tượng được qua sông tự do.',
    },
  },
  {
    id: 'coup:capture',
    number: 4,
    title: 'Diệt quân úp trước khi đối thủ khui',
    kicker: 'Chiến thuật',
    duration: '4 phút',
    level: 'Cơ bản',
    summary:
      'Ăn sống quân úp của đối phương là đòn cực mạnh: đối thủ mất trắng một quân chủ lực tiềm năng mà chưa kịp dùng.',
    body: [
      'Trong Cờ Úp, mỗi quân úp chưa lật của đối phương đều có thể là Xe, Pháo hoặc Mã. Nếu bạn dùng quân ngửa áp sát và ăn thẳng quân úp ở các vị trí hiểm (như góc Xe hoặc Pháo), bạn tạo ra lợi thế tâm lý và lực lượng lớn.',
      'Ngược lại, cũng đừng vội đổi quân Xe đã lật của mình lấy một quân úp ngẫu nhiên trừ khi thế trận thật sự đòi hỏi.',
    ],
    points: [
      {
        title: 'Ưu tiên ăn quân úp miễn phí',
        text: 'Dùng Xe/Pháo đã lật săn các quân úp thiếu bảo vệ ở hàng Pháo và hàng Tốt.',
      },
      {
        title: 'Đếm quân đã lộ diện',
        text: 'Theo dõi xem đối thủ đã lật mấy Xe, mấy Pháo để ước lượng xác suất các quân còn úp.',
      },
    ],
    setup: [
      { x: 4, y: 0, color: 'b', actual: 'k', hidden: false, slot: 'k' },
      { x: 4, y: 9, color: 'r', actual: 'k', hidden: false, slot: 'k' },
      { x: 1, y: 7, color: 'r', actual: 'r', hidden: false, slot: 'c' },
      { x: 1, y: 2, color: 'b', actual: 'r', hidden: true, slot: 'c' },
    ],
    toPlay: 'r',
    objective: {
      kind: 'move',
      from: indexOf(1, 7),
      to: indexOf(1, 2),
      prompt: 'Xe Đỏ đã lật đang thông cột b! Hãy lao thẳng lên ăn sống quân úp Đen ở vị trí Pháo.',
      success: 'Chuẩn xác! Bạn vừa diệt gọn một quân Xe ẩn của Đen trước khi nó kịp lật mặt.',
    },
    quiz: {
      question: 'Mẹo đọc bài quan trọng nhất khi chơi Cờ Úp là gì?',
      options: [
        'Luôn đổi Xe ngửa lấy quân úp',
        'Đếm các quân đã lật và bị ăn để đoán xác suất quân úp còn lại',
        'Không bao giờ lật quân ở hàng Tốt',
        'Giữ tất cả quân úp đến cuối ván',
      ],
      answer: 1,
      explanation:
        'Biết đối thủ đã lộ hay mất bao nhiêu Xe/Pháo/Mã giúp bạn tính xác suất chuẩn hơn rất nhiều.',
    },
  },
  {
    id: 'coup:mate',
    number: 5,
    title: 'Đòn chiếu bí đặc sản Cờ Úp',
    kicker: 'Sát cục',
    duration: '5 phút',
    level: 'Trung cấp',
    summary:
      'Kết hợp Xe với Sĩ ngửa đứng ngoài cung để giáng đòn chiếu bí ngay trước mặt Tướng địch.',
    body: [
      'Trong cờ tướng thường, Sĩ không bao giờ sang được sân đối phương để trợ công. Nhưng ở Cờ Úp, một quân Sĩ lật ngửa tiến sát cung địch có thể bảo vệ ngay mặt Tướng cho Xe lao vào chiếu bí.',
      'Hãy luôn cảnh giác với những quân Sĩ và Tượng đối phương đang tiến sát cung nhà mình!',
    ],
    points: [
      {
        title: 'Sĩ yểm trợ Xe chiếu mặt Tướng',
        text: 'Sĩ đứng chéo sát tâm cung bảo vệ hoàn hảo cho Xe áp sát Tướng địch.',
      },
      {
        title: 'Đừng quên luật lộ mặt Tướng',
        text: 'Luật hai Tướng không được nhìn nhau thẳng cột vẫn áp dụng y như cờ tướng chuẩn.',
      },
    ],
    setup: [
      { x: 4, y: 0, color: 'b', actual: 'k', hidden: false, slot: 'k' },
      { x: 3, y: 0, color: 'b', actual: 'h', hidden: false, slot: 'a' },
      { x: 5, y: 0, color: 'b', actual: 'h', hidden: false, slot: 'a' },
      { x: 5, y: 9, color: 'r', actual: 'k', hidden: false, slot: 'k' },
      { x: 5, y: 2, color: 'r', actual: 'a', hidden: false, slot: 'p' },
      { x: 0, y: 1, color: 'r', actual: 'r', hidden: false, slot: 'r' },
    ],
    toPlay: 'r',
    objective: {
      kind: 'mate',
      prompt: 'Sĩ Đỏ ở f8 đang bảo vệ ô e9! Hãy điều Xe Đỏ vào đúng mặt Tướng Đen để chiếu bí một nước.',
      success: 'Chiếu bí tuyệt đẹp! Xe được Sĩ qua sông bảo vệ khiến Tướng Đen hết đường thoát.',
    },
    quiz: {
      question: 'Trong thế cờ vừa rồi, tại sao Tướng Đen không ăn được Xe Đỏ áp sát?',
      options: [
        'Vì Xe Đỏ còn đang úp',
        'Vì quân Sĩ Đỏ đã lật qua sông đứng chéo bảo vệ Xe',
        'Vì Tướng không được phép ăn quân',
        'Vì hai quân Mã Đen đang chắn',
      ],
      answer: 1,
      explanation:
        'Sĩ Đỏ đã lật có quyền đi chéo sang sân địch và bảo vệ ô ngay trước mặt Tướng Đen.',
    },
  },
]

export function buildCoUpLessonBoard(lesson: CoUpLesson): (CoUpPiece | null)[] {
  const board: (CoUpPiece | null)[] = Array(90).fill(null)
  if (!lesson.setup) return board
  for (const item of lesson.setup) {
    board[indexOf(item.x, item.y)] = {
      color: item.color,
      actual: item.actual,
      hidden: item.hidden,
      slot: item.slot,
    }
  }
  return board
}
