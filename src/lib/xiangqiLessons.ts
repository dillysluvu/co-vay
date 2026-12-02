import type { GameLessonMeta } from '../components/GameLessonLayout'
import {
  indexOf,
  type XqColor,
  type XqPieceType,
} from './xiangqi'

export type XiangqiObjective =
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

export interface XiangqiLesson extends GameLessonMeta {
  standard?: boolean
  setup?: { x: number; y: number; color: XqColor; type: XqPieceType }[]
  toPlay: XqColor
  objective?: XiangqiObjective
  readOnly?: boolean
}

const piece = (
  x: number,
  y: number,
  color: XqColor,
  type: XqPieceType,
) => ({ x, y, color, type })

export const XIANGQI_LESSONS: XiangqiLesson[] = [
  {
    id: 'xiangqi:board',
    number: 1,
    title: 'Bàn cờ, cung tướng và sông',
    kicker: 'Nhập môn',
    duration: '5 phút',
    level: 'Nhập môn',
    summary:
      'Cờ tướng có 9 cột, 10 hàng và một con sông ở giữa. Hai bên có cung tướng riêng — nơi tướng và sĩ không thể rời khỏi.',
    body: [
      'Bàn cờ tướng không có ô vuông như cờ vua. Quân đặt trên giao điểm của các đường kẻ. Mỗi bên có 16 quân, đỏ đi trước.',
      'Cung tướng là hình vuông 3×3 ở mỗi đầu bàn. Tướng và sĩ chỉ được đi trong cung này. Tượng thì không được qua sông, còn tốt sau khi qua sông có thể đi ngang.',
    ],
    points: [
      {
        title: 'Đỏ đi trước',
        text: 'Khác với cờ vua, bên đỏ luôn đi trước trong cờ tướng.',
      },
      {
        title: 'Sông giới',
        text: 'Con sông chia bàn cờ làm hai nửa. Tượng không qua sông; tốt qua sông sẽ mạnh hơn vì được đi ngang.',
      },
      {
        title: 'Hai vị tướng',
        text: 'Hai tướng không được đối mặt nhau trên cùng một cột nếu giữa chúng không có quân chắn.',
      },
    ],
    standard: true,
    toPlay: 'r',
    readOnly: true,
    quiz: {
      question: 'Quân nào không được phép qua sông?',
      options: ['Tốt', 'Xe', 'Tượng', 'Pháo'],
      answer: 2,
      explanation:
        'Tượng (và sĩ, tướng) bị giới hạn trong nửa bàn của mình. Tượng không bao giờ qua sông.',
    },
  },
  {
    id: 'xiangqi:rook',
    number: 2,
    title: 'Xe đi thẳng, pháo cần ngòi',
    kicker: 'Cách đi quân',
    duration: '5 phút',
    level: 'Cơ bản',
    summary:
      'Xe đi ngang hoặc dọc không giới hạn số ô. Pháo cũng đi như vậy, nhưng muốn ăn quân phải nhảy qua đúng một quân làm ngòi.',
    body: [
      'Xe là quân mạnh nhất sau tướng. Nó kiểm soát cả hàng và cột, miễn là không bị quân nào chắn đường.',
      'Pháo di chuyển giống xe khi không ăn quân. Khi ăn, pháo phải có đúng một quân chắn giữa nó và mục tiêu — quân đó gọi là “ngòi”.',
    ],
    points: [
      {
        title: 'Xe mở đường',
        text: 'Một xe đứng ở cột trống có thể kiểm soát cả cột. Hãy đưa xe đến hàng cuối để tạo áp lực lên tướng.',
      },
      {
        title: 'Ngòi của pháo',
        text: 'Pháo không ăn quân liền kề. Nó cần một quân bất kỳ đứng giữa, rồi nhảy qua để bắt quân phía sau.',
      },
    ],
    setup: [
      piece(4, 9, 'r', 'k'),
      piece(0, 5, 'r', 'r'),
      piece(4, 5, 'r', 'p'),
      piece(4, 0, 'b', 'k'),
    ],
    toPlay: 'r',
    objective: {
      kind: 'move',
      from: indexOf(0, 5),
      to: indexOf(0, 0),
      prompt: 'Hãy di chuyển xe đỏ từ a6 đến a1 (đi thẳng lên hàng cuối).',
      success:
        'Đúng! Xe đi thẳng không giới hạn số ô. Nước này còn tạo chiếu dọc hàng cuối lên tướng đen.',
    },
    quiz: {
      question: 'Pháo ăn quân bằng cách nào?',
      options: [
        'Đi thẳng đến quân mục tiêu',
        'Nhảy qua đúng một quân làm ngòi',
        'Nhảy qua hai quân bất kỳ',
        'Đi chéo như tượng',
      ],
      answer: 1,
      explanation:
        'Pháo cần đúng một quân chắn giữa nó và mục tiêu. Quân chắn đó có thể là quân mình hoặc quân đối phương.',
    },
  },
  {
    id: 'xiangqi:horse',
    number: 3,
    title: 'Mã cản chân, tượng cản mắt',
    kicker: 'Cách đi quân',
    duration: '5 phút',
    level: 'Cơ bản',
    summary:
      'Mã đi theo hình chữ L nhưng bị chặn nếu có quân ở “chân mã”. Tượng đi chéo hai ô và bị chặn nếu “mắt tượng” có quân.',
    body: [
      'Mã cờ tướng đi một ô thẳng rồi một ô chéo, nhưng khác cờ vua: nếu ô thẳng đầu tiên có quân, mã bị cản và không đi được theo hướng đó.',
      'Tượng đi chéo đúng hai ô. Ô nằm giữa đường chéo gọi là “mắt tượng”; nếu có quân ở đó, tượng không thể đi qua.',
    ],
    points: [
      {
        title: 'Chân mã',
        text: 'Đặt một quân vào ô thẳng trước mặt mã để khóa hướng đi của nó. Đây là cách phòng thủ rất hiệu quả.',
      },
      {
        title: 'Mắt tượng',
        text: 'Tượng chỉ cần một quân ở giữa đường chéo là bị chặn. Hãy quan sát cả quân mình lẫn quân đối phương.',
      },
    ],
    setup: [
      piece(4, 9, 'r', 'k'),
      piece(1, 5, 'r', 'h'),
      piece(4, 5, 'r', 'p'),
      piece(4, 0, 'b', 'k'),
    ],
    toPlay: 'r',
    objective: {
      kind: 'move',
      from: indexOf(1, 5),
      to: indexOf(2, 7),
      prompt: 'Hãy đưa mã đỏ từ b6 đến c8 (một nước hình chữ L).',
      success:
        'Chính xác! Mã đi một ô thẳng rồi một ô chéo. Nếu ô thẳng đầu tiên bị chiếm, mã sẽ bị cản chân.',
    },
    quiz: {
      question: 'Làm thế nào để khóa một quân mã?',
      options: [
        'Đặt quân vào ô chéo cạnh mã',
        'Đặt quân vào ô thẳng ngay trước hướng mã muốn đi',
        'Chiếm cung tướng',
        'Đưa tượng qua sông',
      ],
      answer: 1,
      explanation:
        'Mã bị cản nếu ô thẳng đầu tiên của nước đi có quân. Đặt quân vào “chân mã” là cách khóa mã hiệu quả.',
    },
  },
  {
    id: 'xiangqi:mate',
    number: 4,
    title: 'Chiếu hết trong một nước',
    kicker: 'Chiến thuật',
    duration: '6 phút',
    level: 'Trung cấp',
    summary:
      'Chiếu hết là khi tướng bị chiếu và không còn cách nào thoát: không chạy được, không chặn được, không bắt được quân chiếu.',
    body: [
      'Trong thế cờ này, tướng đen đứng ở e1 (góc cung). Xe đỏ đang chờ ở i3, còn tốt đỏ ở e3 đã kiểm soát ô e2.',
      'Đưa xe lên i1 sẽ chiếu tướng theo hàng cuối. Tướng đen không thể sang d1 hay f1 vì xe kiểm soát cả hàng, cũng không thể xuống e2 vì tốt đỏ đang chờ.',
    ],
    points: [
      {
        title: 'Ba cách thoát chiếu',
        text: 'Đi tướng, chặn đường chiếu hoặc bắt quân chiếu. Nếu không có cách nào, đó là chiếu hết.',
      },
      {
        title: 'Phối hợp quân',
        text: 'Một quân chiếu, một quân khóa đường thoát. Đó là mô-típ chiếu hết phổ biến nhất của cờ tướng.',
      },
    ],
    setup: [
      piece(4, 9, 'r', 'k'),
      piece(8, 2, 'r', 'r'),
      piece(4, 2, 'r', 'p'),
      piece(4, 0, 'b', 'k'),
    ],
    toPlay: 'r',
    objective: {
      kind: 'mate',
      prompt: 'Đỏ đi. Hãy tìm nước chiếu hết trong một nước bằng xe.',
      success:
        'Chính xác! Xe đến i1 chiếu theo hàng cuối. Tướng đen không còn ô nào an toàn — chiếu hết.',
    },
    quiz: {
      question: 'Khi tướng bị chiếu, đâu KHÔNG phải là cách thoát hợp lệ?',
      options: [
        'Di chuyển tướng đến ô an toàn',
        'Chặn đường chiếu bằng một quân',
        'Bắt quân đang chiếu',
        'Bỏ lượt và chờ đối thủ đi tiếp',
      ],
      answer: 3,
      explanation:
        'Trong cờ tướng không có bỏ lượt. Bạn phải chạy tướng, chặn đường chiếu hoặc bắt quân chiếu.',
    },
  },
  {
    id: 'xiangqi:opening',
    number: 5,
    title: 'Khai cuộc: mở xe, giữ tướng',
    kicker: 'Khai cuộc',
    duration: '5 phút',
    level: 'Cơ bản',
    summary:
      'Khai cuộc cờ tướng xoay quanh việc phát triển xe, mã, pháo và bảo vệ cung tướng. Nước tốt trung tâm là một khởi đầu linh hoạt.',
    body: [
      'Trong thế cờ chuẩn, quân đỏ đã sẵn sàng. Một nước khai cuộc phổ biến là tiến tốt trung tâm e6–e5 để mở đường và kiểm soát trung lộ.',
      'Đừng đưa tướng ra ngoài sớm. Hãy giữ sĩ và tượng gần cung, đồng thời phát triển xe và mã ra những cột mở.',
    ],
    points: [
      {
        title: 'Trung lộ',
        text: 'Cột e là trục chính của bàn cờ. Kiểm soát nó giúp xe và pháo của bạn hoạt động mạnh hơn.',
      },
      {
        title: 'Giữ cung tướng',
        text: 'Sĩ và tượng là lá chắn của tướng. Đừng đổi chúng lấy quân nhỏ nếu chưa có lợi thế rõ ràng.',
      },
    ],
    standard: true,
    toPlay: 'r',
    objective: {
      kind: 'move',
      from: indexOf(4, 6),
      to: indexOf(4, 5),
      prompt: 'Hãy tiến tốt trung tâm đỏ từ e7 lên e6.',
      success:
        'Tốt! Bạn vừa kiểm soát trung lộ và mở đường cho pháo. Đây là nước khai cuộc cân bằng và dễ hiểu.',
    },
    quiz: {
      question: 'Bên nào đi trước trong cờ tướng?',
      options: ['Đen', 'Đỏ', 'Bên có tướng ở dưới', 'Bốc thăm'],
      answer: 1,
      explanation:
        'Trong cờ tướng, quân đỏ luôn đi trước. Đó là quy ước truyền thống của bộ môn này.',
    },
  },
]
