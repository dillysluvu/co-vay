import type { GameLessonMeta } from '../components/GameLessonLayout'
import {
  indexOf,
  type ShogiBaseType,
  type ShogiColor,
  type ShogiHandType,
} from './shogi'

export type ShogiObjective =
  | {
      kind: 'move'
      from: number
      to: number
      promote?: boolean
      prompt: string
      success: string
    }
  | {
      kind: 'drop'
      type: ShogiHandType
      to: number
      prompt: string
      success: string
    }
  | {
      kind: 'mate'
      prompt: string
      success: string
    }

export interface ShogiLesson extends GameLessonMeta {
  standard?: boolean
  setup?: {
    x: number
    y: number
    color: ShogiColor
    type: ShogiBaseType
    promoted?: boolean
  }[]
  hands?: {
    b?: Partial<Record<ShogiHandType, number>>
    w?: Partial<Record<ShogiHandType, number>>
  }
  toPlay: ShogiColor
  objective?: ShogiObjective
  readOnly?: boolean
}

const piece = (
  x: number,
  y: number,
  color: ShogiColor,
  type: ShogiBaseType,
  promoted = false,
) => ({ x, y, color, type, promoted })

export const SHOGI_LESSONS: ShogiLesson[] = [
  {
    id: 'shogi:board',
    number: 1,
    title: 'Bàn cờ và quân tốt',
    kicker: 'Nhập môn',
    duration: '5 phút',
    level: 'Nhập môn',
    summary:
      'Shogi là cờ Nhật 9×9. Tiên thủ (quân đen) đi trước. Mỗi quân có một nước đi riêng, và quân bị bắt sẽ đổi phe.',
    body: [
      'Bàn shogi có 81 giao điểm. Cột đánh số 9 đến 1 từ trái sang phải theo góc nhìn tiên thủ; hàng đánh chữ a đến i từ trên xuống. Quân tốt đen ở hàng g ban đầu.',
      'Khác với cờ vua, shogi không có ô vuông. Quân được đặt trên giao điểm. Quân của đối thủ thường được xoay ngược 180 độ để dễ phân biệt.',
    ],
    points: [
      {
        title: 'Tiên thủ đi trước',
        text: 'Quân đen (tiên thủ) đi trước, sau đó hai bên luân phiên. Mục tiêu là chiếu hết vua đối phương.',
      },
      {
        title: 'Quân bị bắt đổi phe',
        text: 'Khác cờ vua, quân bị bắt không biến mất. Nó vào tay bạn và có thể được thả lại bàn cờ ở lượt sau.',
      },
      {
        title: 'Tốt đi một ô',
        text: 'Tốt chỉ tiến một ô về phía đối thủ. Khi vào ba hàng cuối của đối phương, tốt có thể phong cấp thành “thành tốt”.',
      },
    ],
    standard: true,
    toPlay: 'b',
    readOnly: true,
    quiz: {
      question: 'Quân bị bắt trong shogi sẽ thế nào?',
      options: [
        'Biến mất khỏi bàn cờ',
        'Đổi phe và vào tay người bắt',
        'Quay lại vị trí ban đầu',
        'Bị loại khỏi ván đấu',
      ],
      answer: 1,
      explanation:
        'Quân bị bắt đổi phe, mất phong cấp và nằm trong tay người bắt. Ở lượt sau, người đó có thể thả quân này lại bàn cờ.',
    },
  },
  {
    id: 'shogi:silver',
    number: 2,
    title: 'Bạc và kim: hai quân gần vua',
    kicker: 'Cách đi quân',
    duration: '5 phút',
    level: 'Cơ bản',
    summary:
      'Bạc đi chéo về phía trước và hai bên, nhưng không đi ngang hay lùi thẳng. Kim đi ngang và lùi thẳng — hai quân bổ trợ cho nhau.',
    body: [
      'Bạc (銀) tiến thẳng một ô, tiến chéo hai ô và lùi chéo hai ô. Nó không bao giờ đi ngang hoặc lùi thẳng.',
      'Kim (金) tiến thẳng, tiến chéo, đi ngang và lùi thẳng. Kim không lùi chéo. Cặp kim – bạc thường đứng cạnh vua để che chắn.',
    ],
    points: [
      {
        title: 'Bạc tấn công',
        text: 'Bạc rất mạnh khi tiến về phía đối thủ vì nó kiểm soát ba ô phía trước. Hãy thử đưa bạc từ 5e đến 6d.',
      },
      {
        title: 'Kim phòng thủ',
        text: 'Kim che được cả hai bên và phía sau, nên thường được dùng để bảo vệ vua hoặc làm quân đỡ đầu cho bạc.',
      },
    ],
    setup: [
      piece(4, 8, 'b', 'k'),
      piece(4, 0, 'w', 'k'),
      piece(4, 4, 'b', 's'),
    ],
    toPlay: 'b',
    objective: {
      kind: 'move',
      from: indexOf(4, 4),
      to: indexOf(3, 3),
      prompt: 'Hãy di chuyển bạc đen từ 5e đến 6d (tiến chéo về phía đối thủ).',
      success:
        'Đúng! Bạc tiến chéo một ô. Từ 6d, bạc kiểm soát 5c, 6c, 7c và hai ô lùi chéo.',
    },
    quiz: {
      question: 'Quân bạc KHÔNG đi được theo hướng nào?',
      options: ['Tiến thẳng', 'Tiến chéo', 'Lùi chéo', 'Đi ngang'],
      answer: 3,
      explanation:
        'Bạc đi thẳng và chéo về phía trước, lùi chéo về phía sau, nhưng không đi ngang. Kim mới là quân đi ngang.',
    },
  },
  {
    id: 'shogi:promotion',
    number: 3,
    title: 'Phong cấp trong vùng đối phương',
    kicker: 'Phong cấp',
    duration: '5 phút',
    level: 'Cơ bản',
    summary:
      'Khi một quân đi vào, đi ra hoặc di chuyển bên trong ba hàng cuối của đối phương, nó có thể phong cấp. Tốt, thương và mã có trường hợp bắt buộc phong cấp.',
    body: [
      'Vùng phong cấp của tiên thủ là ba hàng a, b, c. Quân có thể phong cấp khi bắt đầu hoặc kết thúc nước đi trong vùng này. Phong cấp là quyền, không phải nghĩa vụ — trừ một số trường hợp quân sẽ không còn nước đi.',
      'Tốt và thương không thể ở hàng cuối, nên bắt buộc phong cấp khi đến đó. Mã không thể ở hai hàng cuối, nên cũng bắt buộc phong cấp.',
    ],
    points: [
      {
        title: 'Phong cấp là gì?',
        text: 'Quân được lật mặt và có nước đi mạnh hơn: tốt, thương, mã, bạc thành quân đi như kim; xe thành long vương; tượng thành long mã.',
      },
      {
        title: 'Có thể từ chối',
        text: 'Đôi khi giữ nguyên quân tốt lại có lợi hơn, vì quân phong cấp mất khả năng phong cấp lần nữa và có thể bị bắt để đổi phe.',
      },
    ],
    setup: [
      piece(4, 8, 'b', 'k'),
      piece(4, 0, 'w', 'k'),
      piece(4, 3, 'b', 'p'),
    ],
    toPlay: 'b',
    objective: {
      kind: 'move',
      from: indexOf(4, 3),
      to: indexOf(4, 2),
      promote: true,
      prompt: 'Hãy tiến tốt đen từ 5d lên 5c và phong cấp thành “thành tốt”.',
      success:
        'Chính xác! Tốt vào vùng phong cấp và lật thành “thành tốt” (と). Quân này đi như kim và mạnh hơn hẳn tốt thường.',
    },
    quiz: {
      question: 'Khi nào một quân KHÔNG thể phong cấp?',
      options: [
        'Khi đi vào vùng phong cấp',
        'Khi đi ra khỏi vùng phong cấp',
        'Khi đã phong cấp rồi',
        'Khi di chuyển bên trong vùng phong cấp',
      ],
      answer: 2,
      explanation:
        'Mỗi quân chỉ phong cấp một lần. Quân đã phong cấp không thể phong cấp thêm, và khi bị bắt sẽ trở về dạng chưa phong cấp trong tay đối thủ.',
    },
  },
  {
    id: 'shogi:drop',
    number: 4,
    title: 'Thả quân từ trong tay',
    kicker: 'Thả quân',
    duration: '6 phút',
    level: 'Trung cấp',
    summary:
      'Thay vì di chuyển một quân, bạn có thể thả một quân đã bắt được vào ô trống. Có ba điều cấm: không hai tốt cùng cột, không thả tốt/thương ở hàng cuối, không thả mã ở hai hàng cuối.',
    body: [
      'Quân trong tay luôn ở dạng chưa phong cấp. Khi thả, quân xuất hiện trên bàn và đi như quân thường. Đây là điểm khác biệt lớn nhất giữa shogi và cờ vua.',
      'Luật nifu cấm hai tốt chưa phong cấp của cùng một bên trên cùng một cột. Luật uchifuzume cấm thả tốt để chiếu hết ngay lập tức — nhưng thả tốt để chiếu thường thì hợp lệ.',
    ],
    points: [
      {
        title: 'Thả quân là nước đi',
        text: 'Thả quân tính là một nước trong lượt. Bạn có thể thả để phòng thủ, chặn đường hoặc tấn công.',
      },
      {
        title: 'Tốt trong tay',
        text: 'Hãy thử thả quân tốt đang có trong tay xuống ô 5e. Bàn cờ sẽ tô sáng những ô hợp lệ.',
      },
      {
        title: 'Không thả bừa',
        text: 'Kiểm tra cột có tốt của bạn chưa, và nhớ rằng tốt không thể đứng ở hàng cuối cùng.',
      },
    ],
    setup: [
      piece(4, 8, 'b', 'k'),
      piece(4, 0, 'w', 'k'),
    ],
    hands: { b: { p: 1 } },
    toPlay: 'b',
    objective: {
      kind: 'drop',
      type: 'p',
      to: indexOf(4, 4),
      prompt: 'Hãy thả quân tốt trong tay xuống ô 5e.',
      success:
        'Đúng! Quân tốt từ tay được thả xuống 5e. Từ nay, quân này có thể tiến lên hoặc phong cấp khi vào vùng đối phương.',
    },
    quiz: {
      question: 'Điều nào sau đây là phạm luật khi thả quân?',
      options: [
        'Thả tốt xuống hàng g',
        'Thả hai tốt chưa phong cấp trên cùng một cột',
        'Thả xe vào ô trống',
        'Thả quân để chặn chiếu',
      ],
      answer: 1,
      explanation:
        'Đó là luật nifu. Hai tốt chưa phong cấp của cùng một bên không được đứng trên cùng một cột, dù một quân được thả và quân kia đã ở đó từ trước.',
    },
  },
  {
    id: 'shogi:mate',
    number: 5,
    title: 'Chiếu hết bằng kim và xe',
    kicker: 'Chiến thuật',
    duration: '6 phút',
    level: 'Trung cấp',
    summary:
      'Chiếu hết là vua bị chiếu mà không còn nước hợp lệ. Trong shogi, không có bỏ lượt: bạn phải chạy vua, chặn đường chiếu hoặc bắt quân chiếu.',
    body: [
      'Trong thế cờ này, vua trắng ở 5a, kim đen ở 5c và xe đen ở 4b. Kim tiến lên 5b sẽ chiếu vua theo hàng a, đồng thời được xe bảo vệ.',
      'Vua trắng không thể chạy sang 4a hay 6a vì kim kiểm soát, cũng không thể bắt kim hay xe vì cả hai đều được bảo vệ. Đó là chiếu hết.',
    ],
    points: [
      {
        title: 'Chiếu bằng quân được bảo vệ',
        text: 'Một quân chiếu sát vua phải được quân khác bảo vệ, nếu không vua sẽ bắt lại. Xe ở 4b bảo vệ kim ở 5b.',
      },
      {
        title: 'Khóa mọi ô thoát',
        text: 'Chiếu hết không chỉ là chiếu. Bạn phải kiểm soát mọi ô vua có thể chạy tới, kể cả ô có quân của đối phương.',
      },
    ],
    setup: [
      piece(4, 0, 'w', 'k'),
      piece(0, 8, 'b', 'k'),
      piece(4, 2, 'b', 'g'),
      piece(3, 1, 'b', 'r'),
    ],
    toPlay: 'b',
    objective: {
      kind: 'mate',
      prompt: 'Tiên thủ đi. Hãy tìm nước chiếu hết trong một nước bằng kim.',
      success:
        'Chính xác! Kim đến 5b chiếu vua trắng. Xe ở 4b bảo vệ kim, các ô thoát đều bị khóa — chiếu hết.',
    },
    quiz: {
      question: 'Khi vua bị chiếu, đâu KHÔNG phải là cách thoát hợp lệ?',
      options: [
        'Chạy vua đến ô an toàn',
        'Chặn đường chiếu bằng một quân',
        'Bắt quân đang chiếu',
        'Bỏ lượt để đối thủ đi tiếp',
      ],
      answer: 3,
      explanation:
        'Shogi không có bỏ lượt. Bạn phải chạy vua, chặn đường chiếu hoặc bắt quân chiếu. Nếu không làm được, đó là chiếu hết.',
    },
  },
]
