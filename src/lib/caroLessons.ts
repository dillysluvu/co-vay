import type { GameLessonMeta } from '../components/GameLessonLayout'
import { BLACK, WHITE, indexOf, type Player } from './caro'

export type CaroObjective =
  | {
      kind: 'win'
      prompt: string
      success: string
    }
  | {
      kind: 'place'
      points: number[]
      prompt: string
      success: string
    }
  | {
      kind: 'line'
      length: number
      prompt: string
      success: string
    }
  | {
      kind: 'center'
      distance: number
      prompt: string
      success: string
    }

export interface CaroLesson extends GameLessonMeta {
  setup: { x: number; y: number; player: Player }[]
  toPlay: Player
  objective: CaroObjective
}

const at = indexOf

export const CARO_LESSONS: CaroLesson[] = [
  {
    id: 'caro:five',
    number: 1,
    title: 'Năm quân trên một đường',
    kicker: 'Luật thắng',
    duration: '3 phút',
    level: 'Nhập môn',
    summary:
      'Caro không cần ăn quân. Bạn chỉ cần nối đủ năm quân liên tiếp theo hàng, cột hoặc đường chéo.',
    body: [
      'Bàn caro có 15×15 giao điểm. Hai bên thay phiên đặt quân vào ô trống. Ai tạo được năm quân liên tiếp trên cùng một hàng, cột hoặc đường chéo trước sẽ thắng.',
      'Đường thắng có thể dài hơn năm quân. Nếu bạn nối được sáu quân, điều đó vẫn tính là thắng — miễn là có ít nhất năm quân liền nhau.',
    ],
    points: [
      {
        title: 'Đặt quân, không di chuyển',
        text: 'Mỗi lượt bạn chọn một ô trống và đặt quân của mình. Quân đã đặt sẽ nằm yên đến hết ván.',
      },
      {
        title: 'Bốn hướng',
        text: 'Hàng ngang, cột dọc và hai đường chéo đều có thể tạo thành năm quân liên tiếp.',
      },
    ],
    setup: [
      { x: 3, y: 7, player: BLACK },
      { x: 4, y: 7, player: BLACK },
      { x: 5, y: 7, player: BLACK },
      { x: 6, y: 7, player: BLACK },
    ],
    toPlay: BLACK,
    objective: {
      kind: 'win',
      prompt:
        'Đen đang có bốn quân liền nhau. Hãy đặt quân thứ năm để nối thành năm quân.',
      success:
        'Chính xác! Năm quân liên tiếp — đó là cách thắng cơ bản nhất của caro.',
    },
    quiz: {
      question: 'Điều kiện thắng của caro là gì?',
      options: [
        'Bắt được quân vua của đối phương',
        'Nối đủ năm quân liên tiếp trên một đường',
        'Chiếm được bốn góc bàn cờ',
        'Đặt được quân ở trung tâm bàn cờ',
      ],
      answer: 1,
      explanation:
        'Caro (gomoku) thắng bằng năm quân liên tiếp theo hàng, cột hoặc chéo. Không có quân vua để chiếu hết.',
    },
  },
  {
    id: 'caro:block',
    number: 2,
    title: 'Chặn trước khi quá muộn',
    kicker: 'Phòng thủ',
    duration: '4 phút',
    level: 'Nhập môn',
    summary:
      'Một hàng bốn quân đang mở là lời cảnh báo. Nếu không chặn ngay, đối thủ sẽ thắng ở nước tiếp theo.',
    body: [
      'Khi đối thủ có bốn quân liền nhau và còn một đầu trống, ô trống đó chính là điểm thắng của họ. Bạn phải đặt quân vào đó ngay, nếu không ván cờ sẽ kết thúc ở lượt sau.',
      'Nếu cả hai đầu đều trống, một mình bạn không thể chặn hết cả hai. Vì vậy, đừng để đối thủ tạo được hàng bốn mở hai đầu — hãy chặn từ khi họ mới có ba quân.',
    ],
    points: [
      {
        title: 'Đếm quân của đối thủ',
        text: 'Sau mỗi nước đi của đối phương, hãy nhìn xem họ đang có bao nhiêu quân liền nhau và còn bao nhiêu đầu trống.',
      },
      {
        title: 'Chặn sớm',
        text: 'Một nước chặn ở giai đoạn ba quân thường rẻ hơn nhiều so với việc chống lại bốn quân.',
      },
    ],
    setup: [
      { x: 2, y: 7, player: BLACK },
      { x: 3, y: 7, player: WHITE },
      { x: 4, y: 7, player: WHITE },
      { x: 5, y: 7, player: WHITE },
      { x: 6, y: 7, player: WHITE },
    ],
    toPlay: BLACK,
    objective: {
      kind: 'place',
      points: [at(7, 7)],
      prompt:
        'Trắng có bốn quân liền nhau, đầu bên trái đã bị chặn. Hãy đặt quân đen vào ô còn lại để chặn.',
      success:
        'Đúng rồi! Bạn vừa chặn đầu mở duy nhất. Nếu chậm một nước, trắng sẽ thắng.',
    },
    quiz: {
      question: 'Đối thủ có bốn quân liền nhau và cả hai đầu đều trống. Bạn nên làm gì?',
      options: [
        'Chặn một đầu và hy vọng họ không thấy đầu còn lại',
        'Tấn công trước để giành chiến thắng',
        'Từ bỏ ván cờ',
        'Đặt quân vào giữa hàng bốn của họ',
      ],
      answer: 0,
      explanation:
        'Bạn chỉ có thể chặn một đầu, nhưng vẫn nên làm vậy — nếu đối thủ bỏ sót, bạn còn cơ hội. Tốt hơn là đừng để họ tạo được hàng bốn mở hai đầu.',
    },
  },
  {
    id: 'caro:diagonal',
    number: 3,
    title: 'Đường chéo mở',
    kicker: 'Tấn công',
    duration: '4 phút',
    level: 'Cơ bản',
    summary:
      'Đường chéo thường bị bỏ sót. Một hàng ba mở hai đầu có thể biến thành bốn mở hai đầu chỉ sau một nước.',
    body: [
      'Caro không chỉ có hàng ngang và cột dọc. Hai đường chéo cũng nguy hiểm không kém, và người mới thường quên quan sát chúng.',
      'Khi bạn có ba quân chéo liền nhau với cả hai đầu trống, hãy mở rộng thành bốn. Đối thủ chỉ chặn được một đầu; bạn sẽ thắng ở đầu còn lại.',
    ],
    points: [
      {
        title: 'Ba quân mở hai đầu',
        text: 'Đây là thế tấn công mạnh nhất ở giai đoạn đầu. Nó tạo ra hai mối đe dọa cùng lúc.',
      },
      {
        title: 'Nhìn chéo',
        text: 'Sau mỗi nước của đối thủ, quét bốn hướng: ngang, dọc, chéo xuống và chéo lên.',
      },
    ],
    setup: [
      { x: 3, y: 5, player: BLACK },
      { x: 4, y: 6, player: BLACK },
      { x: 5, y: 7, player: BLACK },
    ],
    toPlay: BLACK,
    objective: {
      kind: 'line',
      length: 4,
      prompt:
        'Đen có ba quân chéo. Hãy nối thêm một quân để tạo thành bốn quân liên tiếp.',
      success:
        'Tốt lắm! Bốn quân chéo liên tiếp sẽ buộc trắng phải chặn — và bạn đã nắm thế chủ động.',
    },
    quiz: {
      question: 'Vì sao hàng bốn mở hai đầu lại nguy hiểm?',
      options: [
        'Vì đối thủ chỉ có thể chặn một đầu',
        'Vì nó tự động giành chiến thắng ngay lập tức',
        'Vì quân ở hai đầu được bảo vệ',
        'Vì nó khiến đối thủ mất lượt',
      ],
      answer: 0,
      explanation:
        'Với hai đầu trống, đối thủ chỉ có một nước để chặn. Bạn sẽ hoàn thành năm quân ở đầu còn lại ở lượt sau.',
    },
  },
  {
    id: 'caro:double',
    number: 4,
    title: 'Đòn đôi ba quân',
    kicker: 'Chiến thuật',
    duration: '5 phút',
    level: 'Trung cấp',
    summary:
      'Một nước đi có thể tạo ra hai hàng ba cùng lúc. Đối thủ chỉ chặn được một, còn bạn thắng bằng hàng còn lại.',
    body: [
      'Đòn đôi là kỹ thuật quan trọng nhất để vượt qua các đối thủ phòng thủ tốt. Thay vì tấn công theo một đường, bạn tạo ra hai mối đe dọa trong cùng một nước.',
      'Trong thế cờ này, đen đã có hai quân ngang và hai quân dọc. Đặt quân ở giao điểm sẽ tạo thành hai hàng ba cùng lúc. Trắng không thể chặn cả hai.',
    ],
    points: [
      {
        title: 'Giao điểm của hai đường',
        text: 'Hãy tìm ô trống nằm trên hai đường mà bạn đã có sẵn hai quân. Đặt quân vào đó thường tạo đòn đôi.',
      },
      {
        title: 'Đừng chỉ nhìn một hướng',
        text: 'Trước khi đi, hãy thử đặt quân vào các giao điểm tiềm năng trong đầu và đếm số mối đe dọa mới.',
      },
    ],
    setup: [
      { x: 5, y: 7, player: BLACK },
      { x: 6, y: 7, player: BLACK },
      { x: 7, y: 5, player: BLACK },
      { x: 7, y: 6, player: BLACK },
    ],
    toPlay: BLACK,
    objective: {
      kind: 'place',
      points: [at(7, 7)],
      prompt:
        'Đen có hai quân ngang và hai quân dọc. Hãy đặt quân ở giao điểm để tạo hai hàng ba cùng lúc.',
      success:
        'Chính xác! Bạn vừa tạo đòn đôi: trắng chỉ chặn được một hàng, hàng còn lại sẽ thành bốn rồi thành năm.',
    },
    quiz: {
      question: 'Đòn đôi trong caro là gì?',
      options: [
        'Đặt hai quân trong một lượt',
        'Tạo hai mối đe dọa thắng cùng lúc bằng một nước đi',
        'Bắt hai quân của đối thủ trong một lượt',
        'Đổi quân với đối thủ',
      ],
      answer: 1,
      explanation:
        'Đòn đôi tạo ra hai đường có thể thành năm quân. Vì đối thủ chỉ có một nước, họ không thể chặn cả hai.',
    },
  },
  {
    id: 'caro:opening',
    number: 5,
    title: 'Nước đầu tiên và trung tâm',
    kicker: 'Khai cuộc',
    duration: '3 phút',
    level: 'Cơ bản',
    summary:
      'Trung tâm bàn cờ có nhiều đường đi nhất. Nước đầu tiên gần trung tâm mở ra nhiều cơ hội tấn công hơn.',
    body: [
      'Một quân ở góc chỉ có thể tham gia vào bốn đường. Một quân ở trung tâm có thể tham gia vào hàng ngang, cột dọc và hai đường chéo — nhiều hơn gấp đôi.',
      'Vì vậy, nước đầu tiên nên đặt gần trung tâm. Không cần chính xác ở giữa, chỉ cần trong vùng vài ô quanh đó.',
    ],
    points: [
      {
        title: 'Trung tâm trước',
        text: 'Hãy bắt đầu ở gần giữa bàn, nơi quân của bạn có nhiều hướng phát triển nhất.',
      },
      {
        title: 'Mở rộng đều',
        text: 'Đừng dồn hết quân vào một góc. Một thế trận cân bằng khó bị chặn hơn.',
      },
    ],
    setup: [],
    toPlay: BLACK,
    objective: {
      kind: 'center',
      distance: 2,
      prompt:
        'Hãy đặt quân đen đầu tiên trong vùng gần trung tâm bàn cờ (cách tâm tối đa 2 ô).',
      success:
        'Đúng! Quân ở trung tâm có nhiều đường phát triển. Đây là nước khai cuộc linh hoạt nhất.',
    },
    quiz: {
      question: 'Vì sao nên đặt quân đầu tiên gần trung tâm?',
      options: [
        'Vì trung tâm được tính điểm gấp đôi',
        'Vì quân ở trung tâm tham gia được nhiều đường hơn',
        'Vì luật bắt buộc phải đi vào trung tâm',
        'Vì quân ở trung tâm không thể bị chặn',
      ],
      answer: 1,
      explanation:
        'Quân ở trung tâm có thể phát triển theo hàng, cột và cả hai đường chéo. Ở góc, số đường khả dụng ít hơn nhiều.',
    },
  },
]
