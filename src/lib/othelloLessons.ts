import type { GameLessonMeta } from '../components/GameLessonLayout'
import { OTHELLO_BLACK, OTHELLO_WHITE, indexOf, type OthelloPlayer } from './othello'

export type OthelloObjective =
  | {
      kind: 'anyFlip'
      prompt: string
      success: string
    }
  | {
      kind: 'place'
      points: number[]
      prompt: string
      success: string
      warnPoints?: { points: number[]; message: string }
    }
  | {
      kind: 'minFlips'
      min: number
      prompt: string
      success: string
    }

export interface OthelloLesson extends GameLessonMeta {
  setup: { x: number; y: number; player: OthelloPlayer }[]
  toPlay: OthelloPlayer
  objective: OthelloObjective
}

export const OTHELLO_LESSONS: OthelloLesson[] = [
  {
    id: 'othello:flip',
    number: 1,
    title: 'Kẹp và lật quân',
    kicker: 'Luật cơ bản',
    duration: '3 phút',
    level: 'Nhập môn',
    summary:
      'Mỗi nước đi trong Othello phải kẹp ít nhất một quân đối phương giữa quân mới đặt và một quân cùng màu đã có trên bàn.',
    body: [
      'Bàn cờ Othello (Cờ Lật) kích thước 8×8 bắt đầu với bốn quân chéo nhau ở chính giữa: hai Đen, hai Trắng. Đen luôn đi trước.',
      'Bạn chỉ được đặt quân vào ô trống nào tạo thành đường thẳng (ngang, dọc hoặc chéo) kẹp chặt một hoặc nhiều quân đối phương ở giữa. Toàn bộ quân bị kẹp sẽ lập tức lật sang màu của bạn.',
    ],
    points: [
      {
        title: 'Luôn phải lật ít nhất một quân',
        text: 'Ô trống nào không lật được quân đối thủ thì không phải nước đi hợp lệ.',
      },
      {
        title: 'Tám hướng kẹp quân',
        text: 'Một nước đi có thể đồng thời lật quân theo nhiều hướng ngang, dọc và chéo cùng lúc.',
      },
    ],
    setup: [
      { x: 3, y: 3, player: OTHELLO_WHITE },
      { x: 4, y: 4, player: OTHELLO_WHITE },
      { x: 3, y: 4, player: OTHELLO_BLACK },
      { x: 4, y: 3, player: OTHELLO_BLACK },
    ],
    toPlay: OTHELLO_BLACK,
    objective: {
      kind: 'anyFlip',
      prompt: 'Đen đi trước. Hãy chọn một trong bốn ô hợp lệ để kẹp và lật quân Trắng.',
      success: 'Chuẩn xác! Quân Trắng nằm giữa hai quân Đen đã lập tức đổi màu.',
    },
    quiz: {
      question: 'Nước đi hợp lệ trong Othello phải thỏa mãn điều kiện nào?',
      options: [
        'Đặt vào bất kỳ ô trống nào cạnh quân mình',
        'Kẹp và lật ít nhất một quân đối phương theo hàng, cột hoặc chéo',
        'Chỉ được đặt vào bốn ô góc bàn cờ',
        'Di chuyển quân đã có sang ô bên cạnh',
      ],
      answer: 1,
      explanation:
        'Mọi nước đi hợp lệ đều phải kẹp ít nhất một quân đối phương giữa hai quân của bạn.',
    },
  },
  {
    id: 'othello:corner',
    number: 2,
    title: 'Sức mạnh bốn góc bàn cờ',
    kicker: 'Chiến lược cốt lõi',
    duration: '4 phút',
    level: 'Nhập môn',
    summary:
      'Quân nằm ở góc không bao giờ có thể bị kẹp hay bị lật ngược lại. Từ góc, bạn xây được cả bức tường quân bất khả xâm phạm.',
    body: [
      'Bốn ô góc (A1, H1, A8, H8) là những điểm giá trị nhất toàn bàn Othello. Vì nằm ở hai mép bàn cờ, đối thủ không thể đặt quân ở phía bên kia để kẹp quân góc của bạn.',
      'Một khi chiếm được góc, các quân bạn nối liền dọc theo hai cạnh kề góc đó cũng trở thành quân cố định — giúp bạn giữ điểm chắc chắn tới cuối ván.',
    ],
    points: [
      {
        title: 'Không thể bị lật',
        text: 'Góc là nền móng an toàn tuyệt đối suốt phần còn lại của ván cờ.',
      },
      {
        title: 'Lan tỏa ra hai cạnh',
        text: 'Từ một góc, bạn dễ dàng khóa chặt cả hàng biên và cột biên liền kề.',
      },
    ],
    setup: [
      { x: 1, y: 0, player: OTHELLO_WHITE },
      { x: 2, y: 0, player: OTHELLO_BLACK },
      { x: 1, y: 1, player: OTHELLO_WHITE },
      { x: 2, y: 2, player: OTHELLO_BLACK },
      { x: 3, y: 3, player: OTHELLO_WHITE },
      { x: 4, y: 3, player: OTHELLO_BLACK },
    ],
    toPlay: OTHELLO_BLACK,
    objective: {
      kind: 'place',
      points: [indexOf(0, 0)],
      prompt: 'Góc A1 đang bỏ ngỏ! Hãy đặt quân Đen chiếm góc A1 và lật hai đường cùng lúc.',
      success: 'Tuyệt vời! Quân Đen ở góc A1 giờ đã bất khả xâm phạm.',
    },
    quiz: {
      question: 'Vì sao bốn ô góc lại quan trọng nhất trong Othello?',
      options: [
        'Vì đặt vào góc được tính gấp đôi điểm',
        'Vì quân ở góc không bao giờ bị kẹp và lật ngược lại',
        'Vì đặt vào góc được đi thêm một lượt nữa',
        'Vì đặt vào góc sẽ thắng ngay lập tức',
      ],
      answer: 1,
      explanation:
        'Không có ô nào ở ngoài rìa để đối thủ kẹp từ phía bên kia, nên quân góc luôn ổn định vĩnh viễn.',
    },
  },
  {
    id: 'othello:xsquare',
    number: 3,
    title: 'Tránh bẫy ô X sát góc',
    kicker: 'Phòng thủ',
    duration: '4 phút',
    level: 'Cơ bản',
    summary:
      'Bốn ô chéo sát góc (ô X như B2, G2, B7, G7) là cái bẫy lớn nhất cho người mới: đi vào đó thường dâng ngay góc cho đối thủ.',
    body: [
      'Nhiều người mới thích lật thật nhiều quân ngay từ đầu và vô tình đặt vào ô B2 (chéo sát góc A1) khi góc A1 còn trống.',
      'Ngay lượt sau, đối thủ chỉ cần đặt vào góc A1 là lật xuyên đường chéo, chiếm luôn pháo đài quan trọng nhất. Hãy ưu tiên những nước đi gọn trong trung tâm trước khi mở đường tới góc.',
    ],
    points: [
      {
        title: 'Nhận diện ô X',
        text: 'B2, G2, B7 và G7 là bốn ô nguy hiểm nhất khi góc liền kề còn trống.',
      },
      {
        title: 'Giữ thế trung tâm gọn',
        text: 'Ít quân hơn ở đầu ván đôi khi lại có lợi vì giúp bạn có nhiều lựa chọn hơn đối thủ.',
      },
    ],
    setup: [
      { x: 2, y: 2, player: OTHELLO_WHITE },
      { x: 3, y: 3, player: OTHELLO_BLACK },
      { x: 4, y: 3, player: OTHELLO_WHITE },
      { x: 4, y: 4, player: OTHELLO_BLACK },
      { x: 3, y: 4, player: OTHELLO_BLACK },
    ],
    toPlay: OTHELLO_BLACK,
    objective: {
      kind: 'place',
      points: [indexOf(4, 2)],
      prompt: 'Đừng vội đặt vào ô X (B2)! Hãy đi nước trung tâm an toàn ở E3 để lật quân Trắng.',
      success: 'Chính xác! Tránh ô X giúp bạn giữ an toàn cho góc A1.',
      warnPoints: {
        points: [indexOf(1, 1)],
        message: 'Cẩn thận! B2 là ô X sát góc — đặt vào đó sẽ dâng góc A1 cho Trắng.',
      },
    },
    quiz: {
      question: 'Khi góc A1 còn trống, tại sao nên tránh đi vào ô B2 (ô X)?',
      options: [
        'Vì ô B2 không hợp lệ',
        'Vì dễ tạo bàn đạp để đối thủ chiếm góc A1 ngay sau đó',
        'Vì đặt vào B2 sẽ bị mất lượt',
        'Vì quân ở B2 không lật được quân nào',
      ],
      answer: 1,
      explanation:
        'Ô X tạo sẵn đường chéo để đối thủ kẹp từ góc A1 ở lượt kế tiếp.',
    },
  },
  {
    id: 'othello:multi',
    number: 4,
    title: 'Đòn kẹp đa hướng',
    kicker: 'Chiến thuật',
    duration: '4 phút',
    level: 'Cơ bản',
    summary:
      'Một ô duy nhất có thể mở khóa hai hoặc ba đường kẹp cùng lúc, xoay chuyển cục diện chỉ trong một nước đi.',
    body: [
      'Khi các quân đối phương dàn thành hình chữ L hoặc bao quanh một điểm giao, đặt quân đúng đỉnh giao đó sẽ lật đồng thời cả hàng ngang lẫn cột dọc.',
      'Ở trung và tàn cuộc, tìm ra điểm giao lật nhiều quân theo nhiều hướng giúp bạn vừa tăng quân số vừa thu hẹp lựa chọn của đối thủ.',
    ],
    points: [
      {
        title: 'Tìm giao điểm của hai hàng địch',
        text: 'Quan sát nơi một hàng ngang và một cột dọc quân đối phương gặp nhau ở một ô trống.',
      },
      {
        title: 'Xem trước số quân lật',
        text: 'Trên bàn cờ Kỳ Đạo, các ô hợp lệ hiển thị sẵn chấm gợi ý giúp bạn tính nhanh số quân đổi màu.',
      },
    ],
    setup: [
      { x: 3, y: 2, player: OTHELLO_WHITE },
      { x: 4, y: 2, player: OTHELLO_WHITE },
      { x: 5, y: 2, player: OTHELLO_BLACK },
      { x: 2, y: 3, player: OTHELLO_WHITE },
      { x: 2, y: 4, player: OTHELLO_WHITE },
      { x: 2, y: 5, player: OTHELLO_BLACK },
      { x: 3, y: 3, player: OTHELLO_BLACK },
      { x: 4, y: 3, player: OTHELLO_WHITE },
    ],
    toPlay: OTHELLO_BLACK,
    objective: {
      kind: 'minFlips',
      min: 4,
      prompt: 'Hãy tìm điểm giao để một nước đi duy nhất lật ít nhất 4 quân Trắng cùng lúc.',
      success: 'Quá đẹp! Một nước đi ở C3 đã lật trọn cả hàng ngang lẫn cột dọc.',
    },
    quiz: {
      question: 'Khi một nước đi kẹp quân đối phương ở cả hàng ngang và cột dọc thì sao?',
      options: [
        'Bạn phải chọn một hướng để lật',
        'Chỉ hướng dài hơn được lật',
        'Tất cả các hướng bị kẹp đều lật cùng lúc',
        'Nước đi đó bị tính là phạm luật',
      ],
      answer: 2,
      explanation:
        'Othello tự động lật mọi dãy quân đối phương bị kẹp theo tất cả 8 hướng từ ô vừa đặt.',
    },
  },
  {
    id: 'othello:endgame',
    number: 5,
    title: 'Quét cạnh & kết thúc tàn cuộc',
    kicker: 'Tàn cuộc',
    duration: '5 phút',
    level: 'Trung cấp',
    summary:
      'Nếu một bên không còn nước đi hợp lệ, họ phải bỏ lượt (Pass). Ván cờ kết thúc khi cả hai bên đều hết nước — ai nhiều quân hơn thắng.',
    body: [
      'Giai đoạn 10–12 ô trống cuối cùng mới thực sự quyết định thắng thua của Othello. Một góc ở tàn cuộc có thể quét sạch toàn bộ hai cạnh dài của đối thủ.',
      'Hãy luôn giữ quyền đi nước cuối cùng ở các vùng trống nhỏ, và chú ý khả năng ép đối thủ hết nước để bạn được đi hai lượt liên tiếp.',
    ],
    points: [
      {
        title: 'Luật bỏ lượt (Pass)',
        text: 'Khi không có ô nào lật được quân địch, lượt tự động chuyển về cho đối thủ.',
      },
      {
        title: 'Khóa hai cạnh bằng góc',
        text: 'Chiếm góc cuối cùng để lật trọn hai hàng biên thường đảo ngược tỷ số ngay lập tức.',
      },
    ],
    setup: [
      { x: 3, y: 7, player: OTHELLO_BLACK },
      { x: 4, y: 7, player: OTHELLO_WHITE },
      { x: 5, y: 7, player: OTHELLO_WHITE },
      { x: 6, y: 7, player: OTHELLO_WHITE },
      { x: 7, y: 4, player: OTHELLO_BLACK },
      { x: 7, y: 5, player: OTHELLO_WHITE },
      { x: 7, y: 6, player: OTHELLO_WHITE },
      { x: 5, y: 5, player: OTHELLO_BLACK },
      { x: 6, y: 6, player: OTHELLO_WHITE },
    ],
    toPlay: OTHELLO_BLACK,
    objective: {
      kind: 'place',
      points: [indexOf(7, 7)],
      prompt: 'Chiếm góc H8 để quét sạch cả hàng biên dưới, cột biên phải lẫn đường chéo!',
      success: 'Xuất sắc! Một nước góc H8 đã khóa gọn cả ba hướng và xoay hẳn cục diện.',
    },
    quiz: {
      question: 'Điều gì xảy ra nếu đến lượt bạn nhưng không có ô nào hợp lệ?',
      options: [
        'Bạn bị xử thua ngay',
        'Bạn được đặt vào bất kỳ ô trống nào',
        'Bạn bỏ lượt (Pass) và đối thủ đi tiếp',
        'Ván cờ lập tức xử hòa',
      ],
      answer: 2,
      explanation:
        'Người không có nước hợp lệ sẽ bỏ lượt. Ván cờ chỉ kết thúc khi cả hai bên đều không còn nước đi.',
    },
  },
]
