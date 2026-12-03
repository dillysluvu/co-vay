import type { GameLessonMeta } from '../components/GameLessonLayout'
import { indexOf, type CheckersColor } from './checkers'

export type CheckersObjective =
  | {
      kind: 'anyMove'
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
      kind: 'captureCount'
      count: number
      prompt: string
      success: string
    }
  | {
      kind: 'crown'
      prompt: string
      success: string
    }

export interface CheckersLesson extends GameLessonMeta {
  setup: { x: number; y: number; color: CheckersColor; king?: boolean }[]
  toPlay: CheckersColor
  objective: CheckersObjective
}

export const CHECKERS_LESSONS: CheckersLesson[] = [
  {
    id: 'checkers:move',
    number: 1,
    title: 'Đi chéo trên các ô tối',
    kicker: 'Nhập môn',
    duration: '3 phút',
    level: 'Nhập môn',
    summary:
      'Cờ Đam (Checkers) chỉ sử dụng 32 ô tối trên bàn 8×8. Quân thường chỉ tiến chéo một ô về phía đối phương.',
    body: [
      'Mỗi bên bắt đầu với 12 quân đặt trên 3 hàng ô tối gần mình nhất. Bên Đỏ đi trước.',
      'Quân thường chỉ được đi chéo lên phía trước một ô trống. Vì tất cả quân đều đi chéo, không có quân nào từng bước sang ô sáng.',
    ],
    points: [
      {
        title: 'Chỉ dùng ô tối',
        text: 'Mọi đường đi và nước nhảy đều nằm trên mạng lưới ô màu sẫm.',
      },
      {
        title: 'Tiến về phía trước',
        text: 'Quân thường chưa phong Vua không được đi lùi — hãy giữ vững thế trận hàng sau.',
      },
    ],
    setup: [
      { x: 2, y: 5, color: 'r' },
      { x: 5, y: 2, color: 'w' },
    ],
    toPlay: 'r',
    objective: {
      kind: 'anyMove',
      prompt: 'Hãy kéo hoặc nhấn quân Đỏ tiến chéo lên một ô tối trống phía trước.',
      success: 'Đúng rồi! Quân thường luôn tiến chéo một bước trên các ô tối.',
    },
    quiz: {
      question: 'Quân thường trong Cờ Đam di chuyển như thế nào?',
      options: [
        'Đi thẳng lên một ô giống tốt cờ vua',
        'Đi chéo tiến lên một ô tối trống',
        'Đi tự do cả bốn hướng chéo ngay từ đầu',
        'Đi ngang sang trái hoặc phải',
      ],
      answer: 1,
      explanation:
        'Quân thường chỉ tiến chéo lên phía trước một ô tối; chỉ khi phong Vua mới được đi lùi.',
    },
  },
  {
    id: 'checkers:capture',
    number: 2,
    title: 'Luật ăn quân bắt buộc',
    kicker: 'Quy tắc vàng',
    duration: '4 phút',
    level: 'Nhập môn',
    summary:
      'Khi quân đối thủ nằm chéo sát bạn và ô phía sau nó trống, bạn nhảy qua để ăn quân. Nếu có thể ăn, bạn BẮT BUỘC phải ăn.',
    body: [
      'Điểm tạo nên chiều sâu chiến thuật của Cờ Đam là luật bắt quân bắt buộc: nếu trên bàn có nước nhảy ăn quân, bạn không được đi nước thường mà phải thực hiện nước ăn.',
      'Nhờ luật này, các cao thủ thường cố ý thí một quân để dụ đối phương phải nhảy vào đúng thế bẫy phản công.',
    ],
    points: [
      {
        title: 'Nhảy qua đầu quân địch',
        text: 'Ô đáp ngay phía sau quân bị ăn theo đường chéo phải đang trống.',
      },
      {
        title: 'Bắt buộc ăn',
        text: 'Khi có cơ hội nhảy, bàn cờ chỉ cho phép chọn các quân đang có thể ăn.',
      },
    ],
    setup: [
      { x: 3, y: 4, color: 'r' },
      { x: 4, y: 3, color: 'w' },
      { x: 1, y: 6, color: 'r' },
    ],
    toPlay: 'r',
    objective: {
      kind: 'move',
      from: indexOf(3, 4),
      to: indexOf(5, 2),
      prompt: 'Quân Đỏ ở d4 đang có thể nhảy ăn quân Trắng ở e5. Hãy nhảy sang f6!',
      success: 'Chính xác! Bạn đã thực hiện đúng nước nhảy bắt quân bắt buộc.',
    },
    quiz: {
      question: 'Khi có quân ăn được đối thủ nhưng bạn muốn đi quân khác không ăn thì sao?',
      options: [
        'Được phép đi tùy ý',
        'Không được — bạn bắt buộc phải thực hiện nước nhảy ăn quân',
        'Chỉ bắt buộc khi quân đó là Vua',
        'Bạn bị trừ một quân nếu không ăn',
      ],
      answer: 1,
      explanation:
        'Luật Cờ Đam quy định ăn quân là bắt buộc, biến đòn thí quân thành vũ khí chiến thuật cực sắc.',
    },
  },
  {
    id: 'checkers:multijump',
    number: 3,
    title: 'Ăn liên hoàn nhiều quân',
    kicker: 'Đòn phối hợp',
    duration: '4 phút',
    level: 'Cơ bản',
    summary:
      'Sau khi nhảy ăn một quân, nếu từ ô đáp mới quân của bạn vẫn ăn tiếp được nữa, bạn PHẢI nhảy liên tiếp trong cùng một lượt.',
    body: [
      'Cú nhảy liên hoàn (multi-jump) là khoảnh khắc phấn khích nhất trong Cờ Đam: chỉ một quân duy nhất có thể quét liền hai, ba, thậm chí bốn quân địch trong một lượt đi.',
      'Hãy luôn kiểm tra các khoảng trống đằng sau quân mình để không bị đối thủ nhảy chuỗi xuyên qua đội hình.',
    ],
    points: [
      {
        title: 'Giữ nguyên lượt khi còn ăn tiếp',
        text: 'Quân vừa nhảy sẽ được khóa để bạn tiếp tục nhảy cho đến khi không còn quân nào ăn được nữa.',
      },
      {
        title: 'Đổi hướng chéo giữa chừng',
        text: 'Giữa hai cú nhảy bạn hoàn toàn có thể đổi hướng chéo trái hoặc phải.',
      },
    ],
    setup: [
      { x: 1, y: 6, color: 'r' },
      { x: 2, y: 5, color: 'w' },
      { x: 4, y: 3, color: 'w' },
      { x: 7, y: 0, color: 'w' },
    ],
    toPlay: 'r',
    objective: {
      kind: 'captureCount',
      count: 2,
      prompt: 'Thực hiện cú nhảy liên hoàn ăn liền cả 2 quân Trắng ở c3 và e5!',
      success: 'Quá gọn gàng! Hai cú nhảy liên tiếp đã quét sạch hai quân Trắng trong một lượt.',
    },
    quiz: {
      question: 'Sau khi nhảy ăn quân thứ nhất mà từ vị trí mới vẫn ăn tiếp được quân thứ hai, bạn làm gì?',
      options: [
        'Kết thúc lượt để đối thủ đi',
        'Tiếp tục dùng chính quân đó nhảy ăn quân thứ hai trong cùng lượt',
        'Dùng quân khác để ăn tiếp',
        'Quân đó tự động phong Vua',
      ],
      answer: 1,
      explanation:
        'Trong Cờ Đam, một chuỗi ăn liên hoàn phải được thực hiện trọn vẹn trong cùng một lượt (trừ khi quân thường vừa phong Vua ở hàng cuối).',
    },
  },
  {
    id: 'checkers:crown',
    number: 4,
    title: 'Phong Vua ở hàng cuối',
    kicker: 'Thăng cấp',
    duration: '3 phút',
    level: 'Cơ bản',
    summary:
      'Đưa quân thường chạm hàng cuối phía đối phương để đội vương miện thành Vua — mở khóa khả năng đi cả tiến lẫn lùi.',
    body: [
      'Mục tiêu lớn nhất ở trung cuộc là đột phá lên hàng cuối của đối phương để phong Vua. Quân Vua có biểu tượng vương miện và có giá trị gần gấp đôi quân thường.',
      'Lưu ý: nếu một quân thường nhảy tới hàng cuối và được phong Vua, lượt đi sẽ kết thúc ngay tại đó trước khi Vua bắt đầu phát huy sức mạnh ở lượt sau.',
    ],
    points: [
      {
        title: 'Chạm hàng cuối là phong cấp',
        text: 'Bên Đỏ phong Vua ở hàng 8 (trên cùng); bên Trắng phong Vua ở hàng 1 (dưới cùng).',
      },
      {
        title: 'Giữ hàng hậu (Back Row)',
        text: 'Đừng vội di chuyển hết các quân ở hàng đáy của mình quá sớm kẻo đối phương tràn xuống phong Vua.',
      },
    ],
    setup: [
      { x: 2, y: 1, color: 'r' },
      { x: 5, y: 2, color: 'w' },
      { x: 6, y: 5, color: 'r' },
    ],
    toPlay: 'r',
    objective: {
      kind: 'crown',
      prompt: 'Đưa quân Đỏ ở c7 bước lên hàng cuối để phong Vua!',
      success: 'Chúc mừng! Quân Đỏ đã đội vương miện và trở thành quân Vua đầy uy lực.',
    },
    quiz: {
      question: 'Quân thường được phong Vua khi nào?',
      options: [
        'Khi ăn được 3 quân đối phương',
        'Khi đi tới hàng cuối cùng bên phía đối thủ',
        'Khi đứng vào giữa bàn cờ',
        'Khi đối thủ còn dưới 5 quân',
      ],
      answer: 1,
      explanation:
        'Bất kỳ quân thường nào đặt chân lên hàng cuối của đối phương đều lập tức được phong Vua.',
    },
  },
  {
    id: 'checkers:king',
    number: 5,
    title: 'Vua lùi về phản công',
    kicker: 'Tàn cuộc',
    duration: '4 phút',
    level: 'Trung cấp',
    summary:
      'Vua có thể đi và nhảy ăn quân theo cả bốn hướng chéo — tiến lên hay giật lùi đều được, rất lợi hại để bắt quân từ phía sau.',
    body: [
      'Sức mạnh thật sự của Vua nằm ở việc tấn công vào lưng quân thường đối phương — những quân chỉ nhìn về phía trước và không thể quay lại phòng thủ.',
      'Hãy dùng Vua kiểm soát trục chéo chính ở trung tâm bàn cờ để vừa ép đối thủ vào biên vừa săn quân ở cả hai hướng.',
    ],
    points: [
      {
        title: 'Tự do 4 hướng chéo',
        text: 'Vua đi chéo lên hoặc chéo xuống 1 ô, và nhảy ăn quân ở cả 4 hướng.',
      },
      {
        title: 'Săn quân từ phía sau',
        text: 'Một quân Vua đứng sau lưng hàng quân thường có thể thu hoạch từng quân một.',
      },
    ],
    setup: [
      { x: 4, y: 1, color: 'r', king: true },
      { x: 3, y: 2, color: 'w' },
      { x: 6, y: 5, color: 'w' },
    ],
    toPlay: 'r',
    objective: {
      kind: 'move',
      from: indexOf(4, 1),
      to: indexOf(2, 3),
      prompt: 'Dùng quân Vua Đỏ ở e7 giật lùi chéo xuống c5 để ăn gọn quân Trắng!',
      success: 'Tuyệt vời! Khả năng ăn lùi khiến quân Vua làm chủ hoàn toàn tàn cuộc.',
    },
    quiz: {
      question: 'Điểm khác biệt lớn nhất của quân Vua so với quân thường là gì?',
      options: [
        'Vua được đi vào ô sáng',
        'Vua đi thẳng được như xe',
        'Vua đi và ăn quân được theo cả hướng tiến lẫn hướng lùi',
        'Vua không bị bắt buộc ăn quân',
      ],
      answer: 2,
      explanation:
        'Vua mở khóa đủ cả 4 hướng chéo (tiến và lùi) nhưng vẫn tuân thủ luật ô tối và luật ăn bắt buộc.',
    },
  },
]
