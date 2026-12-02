import type { GameLessonMeta } from '../components/GameLessonLayout'
import type { Square } from 'chess.js'

export type ChessObjective =
  | {
      kind: 'move'
      from: Square
      to: Square
      prompt: string
      success: string
    }
  | {
      kind: 'mate'
      prompt: string
      success: string
    }
  | {
      kind: 'opening'
      prompt: string
      success: string
    }

export interface ChessLesson extends GameLessonMeta {
  fen: string
  objective: ChessObjective
}

export const CHESS_LESSONS: ChessLesson[] = [
  {
    id: 'chess:pieces',
    number: 1,
    title: 'Bàn cờ và quân mã',
    kicker: 'Nhập môn',
    duration: '4 phút',
    level: 'Nhập môn',
    summary:
      'Bàn cờ vua có 64 ô, tám cột a–h và tám hàng 1–8. Mỗi quân có một cách di chuyển riêng.',
    body: [
      'Quân trắng luôn đi trước. Bàn cờ được đặt sao cho ô góc gần tay phải của mỗi người là ô sáng màu.',
      'Quân mã đi theo hình chữ L: hai ô theo một hướng, rồi một ô vuông góc. Mã là quân duy nhất có thể nhảy qua quân khác.',
    ],
    points: [
      {
        title: 'Tọa độ',
        text: 'Cột đọc bằng chữ cái a–h, hàng đọc bằng số 1–8. Ô e4 là giao điểm cột e, hàng 4.',
      },
      {
        title: 'Mã nhảy',
        text: 'Từ b1, mã có thể đến a3, c3 hoặc d2. Hãy thử đưa mã đến c3.',
      },
    ],
    fen: '4k3/8/8/8/8/8/8/1N2K3 w - - 0 1',
    objective: {
      kind: 'move',
      from: 'b1',
      to: 'c3',
      prompt: 'Hãy di chuyển quân mã trắng từ b1 đến c3.',
      success:
        'Đúng! Mã đi theo hình chữ L và có thể nhảy qua quân khác — một trong những quân linh hoạt nhất bàn cờ.',
    },
    quiz: {
      question: 'Quân mã đi theo hình gì?',
      options: ['Đường thẳng', 'Hình chữ L', 'Đường chéo', 'Hình vuông 2×2'],
      answer: 1,
      explanation:
        'Mã đi hai ô theo một hướng rồi một ô vuông góc, tạo thành hình chữ L. Mã có thể nhảy qua quân khác.',
    },
  },
  {
    id: 'chess:bishop',
    number: 2,
    title: 'Tượng và đường chéo',
    kicker: 'Cách đi quân',
    duration: '4 phút',
    level: 'Cơ bản',
    summary:
      'Tượng đi chéo không giới hạn số ô, nhưng không bao giờ đổi màu ô. Mỗi bên có một tượng ô sáng và một tượng ô tối.',
    body: [
      'Tượng di chuyển theo bốn hướng chéo cho đến khi gặp quân khác. Nó không thể nhảy qua quân, nên đường đi phải trống.',
      'Vì chỉ đi chéo, tượng trắng ở ô sáng sẽ mãi ở ô sáng. Đó là lý do hai tượng của mỗi bên bổ trợ cho nhau.',
    ],
    points: [
      {
        title: 'Đường chéo mở',
        text: 'Tượng mạnh nhất khi đường chéo dài và không bị quân mình cản.',
      },
      {
        title: 'Không đổi màu',
        text: 'Một tượng chỉ kiểm soát một nửa số ô trên bàn cờ. Hãy dùng cả hai tượng để phủ kín.',
      },
    ],
    fen: '4k3/8/8/8/8/8/8/RB2K3 w - - 0 1',
    objective: {
      kind: 'move',
      from: 'c1',
      to: 'f4',
      prompt: 'Hãy đưa quân tượng trắng từ c1 đến f4 theo đường chéo.',
      success:
        'Chính xác! Tượng đi chéo từ c1 qua d2, e3 đến f4. Đường đi phải trống thì nước đi mới hợp lệ.',
    },
    quiz: {
      question: 'Một tượng có thể đi đến ô khác màu với ô nó đang đứng không?',
      options: [
        'Có, nếu đường đi trống',
        'Không, tượng luôn ở cùng màu ô',
        'Chỉ khi phong cấp',
        'Chỉ ở nước đầu tiên',
      ],
      answer: 1,
      explanation:
        'Tượng chỉ đi chéo, nên màu ô không bao giờ thay đổi. Mỗi tượng chỉ kiểm soát các ô cùng màu với nó.',
    },
  },
  {
    id: 'chess:mate-rook',
    number: 3,
    title: 'Chiếu hết bằng xe',
    kicker: 'Chiến thuật',
    duration: '5 phút',
    level: 'Trung cấp',
    summary:
      'Chiếu hết là khi vua bị chiếu mà không còn nước nào để thoát. Xe là quân lý tưởng để khóa hàng cuối.',
    body: [
      'Trong thế cờ này, vua đen bị nhốt sau ba quân tốt của chính mình. Chỉ cần một nước xe đến hàng cuối là chiếu hết.',
      'Hãy nhìn hàng 8: nếu xe trắng kiểm soát cả hàng, vua đen không thể sang f8 hay h8. Các ô f7, g7, h7 đã bị tốt đen chiếm.',
    ],
    points: [
      {
        title: 'Khóa đường thoát',
        text: 'Chiếu hết không chỉ là chiếu vua. Bạn phải kiểm soát mọi ô vua có thể chạy tới.',
      },
      {
        title: 'Hàng cuối',
        text: 'Vua bị kẹt sau tốt ở hàng cuối là mô-típ chiếu hết kinh điển. Xe và hậu thường làm việc này.',
      },
    ],
    fen: '6k1/5ppp/8/8/8/8/5PPP/R5K1 w - - 0 1',
    objective: {
      kind: 'mate',
      prompt: 'Trắng đi. Hãy tìm nước chiếu hết trong một nước bằng xe.',
      success:
        'Chính xác! Xe đến a8 chiếu dọc hàng 8. Vua đen không còn ô nào để đi — đó là chiếu hết.',
    },
    quiz: {
      question: 'Điều kiện để một nước là chiếu hết?',
      options: [
        'Vua bị chiếu và không còn nước hợp lệ nào',
        'Vua bị chiếu một lần',
        'Bắt được hậu của đối phương',
        'Quân đối phương không còn nước đi',
      ],
      answer: 0,
      explanation:
        'Chiếu hết là vua đang bị chiếu, không thể chạy, không thể chặn và không thể bắt quân chiếu. Khi đó ván đấu kết thúc.',
    },
  },
  {
    id: 'chess:mate-queen',
    number: 4,
    title: 'Chiếu hết bằng hậu',
    kicker: 'Chiến thuật',
    duration: '5 phút',
    level: 'Trung cấp',
    summary:
      'Hậu kết hợp sức mạnh của xe và tượng. Một nước hậu đến đúng hàng có thể khóa vua đối phương hoàn toàn.',
    body: [
      'Hậu đi ngang, dọc và chéo. Trong thế cờ này, hậu trắng ở d1 có đường dọc d trống hoàn toàn lên hàng 8.',
      'Đưa hậu đến d8 sẽ chiếu vua đen ở g8 theo hàng ngang. Vua không thể sang f8 hay h8 vì hậu kiểm soát cả hàng 8.',
    ],
    points: [
      {
        title: 'Hậu kiểm soát hàng',
        text: 'Một quân hậu đặt đúng hàng cuối có thể vừa chiếu vừa khóa mọi ô thoát của vua.',
      },
      {
        title: 'Đừng vội ăn quân',
        text: 'Trong thế cờ chiếu hết, hãy tìm nước kết thúc ván ngay thay vì ăn thêm quân.',
      },
    ],
    fen: '6k1/5ppp/8/8/8/8/8/3Q2K1 w - - 0 1',
    objective: {
      kind: 'mate',
      prompt: 'Trắng đi. Hãy tìm nước chiếu hết trong một nước bằng hậu.',
      success:
        'Tuyệt vời! Hậu đến d8 chiếu theo hàng 8. Vua đen bị kẹt giữa tốt của mình và không còn đường thoát.',
    },
    quiz: {
      question: 'Hậu có thể đi giống những quân nào?',
      options: [
        'Xe và tượng',
        'Mã và tượng',
        'Xe và mã',
        'Chỉ đi ngang như xe',
      ],
      answer: 0,
      explanation:
        'Hậu kết hợp nước đi của xe (ngang, dọc) và tượng (chéo), nên là quân mạnh nhất trên bàn cờ.',
    },
  },
  {
    id: 'chess:opening',
    number: 5,
    title: 'Nước khai cuộc đầu tiên',
    kicker: 'Khai cuộc',
    duration: '4 phút',
    level: 'Cơ bản',
    summary:
      'Khai cuộc tốt giải phóng quân, kiểm soát trung tâm và đưa vua đến nơi an toàn. Hai nước phổ biến nhất là e4 và d4.',
    body: [
      'Ở nước đầu tiên, hãy mở đường cho tượng và hậu bằng cách đẩy tốt trung tâm. e4 kiểm soát d5 và f5; d4 kiểm soát c5 và e5.',
      'Đừng đưa hậu ra quá sớm. Hãy phát triển mã và tượng trước, rồi mới nhập thành để bảo vệ vua.',
    ],
    points: [
      {
        title: 'Trung tâm trước',
        text: 'Kiểm soát e4, d4, e5, d5 giúp quân của bạn có nhiều ô hoạt động hơn.',
      },
      {
        title: 'Phát triển quân',
        text: 'Mỗi nước nên đưa thêm một quân ra khỏi hàng cuối. Đừng di chuyển cùng một quân nhiều lần khi còn quân khác chưa ra.',
      },
    ],
    fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
    objective: {
      kind: 'opening',
      prompt: 'Hãy đi nước khai cuộc đầu tiên: đẩy tốt e2 lên e4 (hoặc d2 lên d4).',
      success:
        'Tốt! Bạn vừa kiểm soát trung tâm và mở đường cho tượng cùng hậu. Đó là nền tảng của một khai cuộc tốt.',
    },
    quiz: {
      question: 'Nước khai cuộc nào sau đây thường được khuyên cho người mới?',
      options: ['Đưa hậu ra giữa bàn ngay', 'e4 hoặc d4', 'Đẩy tốt biên a2–a4', 'Nhập thành ngay lập tức'],
      answer: 1,
      explanation:
        'e4 và d4 kiểm soát trung tâm, mở đường cho tượng và hậu. Đây là những nước khai cuộc phổ biến và an toàn cho người mới.',
    },
  },
]
