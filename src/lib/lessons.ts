import {
  BLACK,
  WHITE,
  indexOf,
  neighbors,
  starPoints,
  type Player,
  type SetupStone,
} from './go'

export type LessonObjective =
  | {
      type: 'placeAny'
      points: number[]
      prompt: string
      success: string
    }
  | {
      type: 'capture'
      target: number
      prompt: string
      success: string
    }
  | {
      type: 'tryIllegal'
      point: number
      prompt: string
      success: string
    }

export interface LessonQuiz {
  question: string
  options: string[]
  answer: number
  explanation: string
}

export interface Lesson {
  id: string
  number: number
  title: string
  kicker: string
  duration: string
  level: string
  summary: string
  body: string[]
  points: { title: string; text: string }[]
  boardSize: number
  setup?: SetupStone[]
  toPlay?: Player
  objective?: LessonObjective
  quiz?: LessonQuiz
  highlights?: number[]
  libertyGroup?: number
  readOnlyBoard?: boolean
  nextLabel?: string
}

const S9 = 9
const at = (col: number, row: number) => indexOf(S9, col, row)
const stone = (col: number, row: number, color: Player): SetupStone => ({
  index: at(col, row),
  color,
})

const center = at(4, 4)
const blackCenter = stone(4, 4, BLACK)
const centerLiberties = neighbors(S9, center)

const captureGroup = [at(0, 0), at(1, 0)]
const captureSetup = [
  stone(0, 0, BLACK),
  stone(1, 0, BLACK),
  stone(0, 1, WHITE),
  stone(1, 1, WHITE),
]

const suicideSetup = [
  stone(3, 4, WHITE),
  stone(5, 4, WHITE),
  stone(4, 3, WHITE),
  stone(4, 5, WHITE),
]

const koSetup = [
  stone(4, 4, BLACK),
  stone(5, 3, BLACK),
  stone(6, 4, BLACK),
  stone(5, 5, BLACK),
  stone(3, 4, WHITE),
  stone(4, 3, WHITE),
  stone(4, 5, WHITE),
]
const koCapturePoint = at(5, 4)

const eyeSetup: SetupStone[] = []
for (let col = 2; col <= 6; col += 1) {
  eyeSetup.push(stone(col, 3, BLACK), stone(col, 5, BLACK))
}
eyeSetup.push(
  stone(2, 4, BLACK),
  stone(4, 4, BLACK),
  stone(6, 4, BLACK),
)
const eyePoints = [at(3, 4), at(5, 4)]

const scoreSetup: SetupStone[] = []
for (let col = 0; col <= 3; col += 1) {
  scoreSetup.push(stone(col, 0, BLACK), stone(col, 3, BLACK))
}
for (let row = 1; row <= 2; row += 1) {
  scoreSetup.push(stone(0, row, BLACK), stone(3, row, BLACK))
}
const scoreTerritory = [at(1, 1), at(2, 1), at(1, 2), at(2, 2)]

const openingPoints = [
  at(2, 2),
  at(3, 2),
  at(2, 3),
  at(2, 6),
  at(3, 6),
  at(2, 5),
  at(6, 2),
  at(6, 3),
  at(5, 2),
  at(6, 6),
  at(6, 5),
  at(5, 6),
]

export const lessons: Lesson[] = [
  {
    id: 'ban-co',
    number: 1,
    title: 'Bàn cờ & quân cờ',
    kicker: 'Nhập môn',
    duration: '4 phút',
    level: 'Bài đầu tiên',
    summary: 'Làm quen với bàn cờ, quân đen quân trắng và điểm sao.',
    body: [
      'Cờ vây được chơi trên một lưới kẻ ô. Quân cờ không nằm trong ô vuông mà nằm ngay trên giao điểm của các đường kẻ. Bàn chuẩn có 19×19 giao điểm, nhưng người mới thường bắt đầu với bàn 9×9 cho dễ nhìn và dễ chơi.',
      'Đen luôn đi trước, sau đó hai bên thay phiên nhau đặt quân. Quân đã đặt sẽ không di chuyển, trừ khi bị bắt và lấy khỏi bàn. Bạn cũng có thể bỏ lượt nếu không muốn đi.',
    ],
    points: [
      {
        title: 'Giao điểm, không phải ô vuông',
        text: 'Một nước đi là một quân đặt lên giao điểm còn trống.',
      },
      {
        title: 'Điểm sao',
        text: 'Những chấm nhỏ trên bàn giúp bạn định hướng. Trên bàn 9×9 có 5 điểm sao.',
      },
      {
        title: 'Đen đi trước',
        text: 'Trắng được cộng thêm điểm bù (komi) vì đi sau. Ở đây komi là 6,5 điểm.',
      },
    ],
    boardSize: S9,
    toPlay: BLACK,
    highlights: starPoints(S9),
    objective: {
      type: 'placeAny',
      points: starPoints(S9),
      prompt: 'Đặt quân đen lên một trong các điểm sao đang được đánh dấu.',
      success:
        'Bạn vừa đặt quân đầu tiên. Điểm sao không bắt buộc, nhưng là một cách tốt để chia đều bàn cờ.',
    },
    nextLabel: 'Học về khí',
  },
  {
    id: 'khi',
    number: 2,
    title: 'Khí — hơi thở của quân',
    kicker: 'Nhập môn',
    duration: '5 phút',
    level: 'Luật cơ bản',
    summary: 'Mỗi quân sống nhờ những giao điểm trống xung quanh nó.',
    body: [
      'Khí là những giao điểm trống nằm ngay cạnh quân theo chiều dọc hoặc chiều ngang. Một quân ở giữa bàn có 4 khí; ở cạnh có 3; ở góc chỉ còn 2. Khí không tính theo đường chéo.',
      'Khi một quân hoặc một nhóm quân mất hết khí, nhóm đó bị bắt và lấy khỏi bàn. Các quân cùng màu nằm cạnh nhau sẽ nối thành một nhóm và chia sẻ chung số khí.',
    ],
    points: [
      {
        title: 'Đếm khí',
        text: 'Nhìn bốn hướng của quân: mỗi giao điểm trống là một khí.',
      },
      {
        title: 'Quân nối nhau',
        text: 'Hai quân cùng màu cạnh nhau tạo thành một nhóm, sống chết cùng nhau.',
      },
      {
        title: 'Hết khí là bị bắt',
        text: 'Đối phương chỉ cần bịt nốt khí cuối cùng là lấy được quân của bạn.',
      },
    ],
    boardSize: S9,
    setup: [blackCenter],
    toPlay: WHITE,
    libertyGroup: center,
    objective: {
      type: 'placeAny',
      points: centerLiberties,
      prompt: 'Đặt một quân trắng vào một trong bốn khí của quân đen.',
      success:
        'Chính xác. Quân đen giờ chỉ còn 3 khí. Nếu trắng bịt nốt cả bốn hướng, quân đen sẽ bị bắt.',
    },
    nextLabel: 'Tập bắt quân',
  },
  {
    id: 'bat-quan',
    number: 3,
    title: 'Bắt quân',
    kicker: 'Nhập môn',
    duration: '6 phút',
    level: 'Luật cơ bản',
    summary: 'Bịt khí cuối cùng để lấy quân đối phương khỏi bàn.',
    body: [
      'Bắt quân là kết quả tự nhiên của việc bịt hết khí. Khi một nhóm quân không còn khí nào, toàn bộ nhóm bị lấy khỏi bàn và trở thành quân bị bắt. Số quân bắt được được ghi lại bên cạnh người chơi.',
      'Điều quan trọng là phải nhìn cả nhóm, không chỉ một quân. Hai quân đen nối nhau dưới đây chỉ còn đúng một khí — một nước trắng có thể bắt cả hai.',
    ],
    points: [
      {
        title: 'Bịt khí cuối',
        text: 'Đặt quân vào giao điểm khí cuối cùng của nhóm đối phương.',
      },
      {
        title: 'Cả nhóm biến mất',
        text: 'Khi bị bắt, tất cả quân trong nhóm được lấy khỏi bàn cùng lúc.',
      },
      {
        title: 'Bắt quân không phải mục tiêu duy nhất',
        text: 'Đôi khi bắt quân chỉ là phương tiện để giành lãnh thổ hoặc cứu quân mình.',
      },
    ],
    boardSize: S9,
    setup: captureSetup,
    toPlay: WHITE,
    libertyGroup: captureGroup[0],
    objective: {
      type: 'capture',
      target: captureGroup[0],
      prompt: 'Đen chỉ còn một khí. Đặt quân trắng vào điểm đó để bắt cả hai quân.',
      success:
        'Bạn đã bắt hai quân đen. Hãy nhớ: bắt quân là bịt khí cuối cùng, không phải ăn quân bằng cách nhảy vào giữa.',
    },
    nextLabel: 'Tìm hiểu luật tự sát',
  },
  {
    id: 'tu-sat',
    number: 4,
    title: 'Nước tự sát',
    kicker: 'Luật cơ bản',
    duration: '4 phút',
    level: 'Điều không được làm',
    summary: 'Không được đặt quân vào nơi quân mình không còn khí.',
    body: [
      'Bạn không thể đặt quân vào một giao điểm mà sau nước đi đó, quân mình không còn khí nào. Nước như vậy gọi là tự sát và bị coi là không hợp lệ.',
      'Có một ngoại lệ: nếu nước đi đồng thời bắt được quân đối phương, quân mình có thể có lại khí nhờ khoảng trống vừa được giải phóng. Khi đó nước đi vẫn hợp lệ.',
    ],
    points: [
      {
        title: 'Tự sát là không hợp lệ',
        text: 'Quân mới đặt phải còn ít nhất một khí, hoặc phải bắt được quân đối phương.',
      },
      {
        title: 'Không phải lúc nào cũng rõ',
        text: 'Hãy thử điểm được đánh dấu để thấy bàn cờ từ chối nước đi này.',
      },
      {
        title: 'Đừng sợ thử',
        text: 'Bàn cờ sẽ báo lỗi thay vì để bạn đi một nước không hợp lệ.',
      },
    ],
    boardSize: S9,
    setup: suicideSetup,
    toPlay: BLACK,
    highlights: [center],
    objective: {
      type: 'tryIllegal',
      point: center,
      prompt:
        'Thử đặt quân đen vào điểm trắng đang vây kín. Điều gì sẽ xảy ra?',
      success:
        'Bàn cờ từ chối nước đi: quân đen sẽ không còn khí nào. Đó là luật tự sát. Nếu nước này bắt được quân trắng, nó sẽ hợp lệ.',
    },
    nextLabel: 'Học luật ko',
  },
  {
    id: 'ko',
    number: 5,
    title: 'Luật ko',
    kicker: 'Luật cơ bản',
    duration: '6 phút',
    level: 'Một nước đi đặc biệt',
    summary: 'Không được bắt lại ngay lập tức để tránh lặp vô hạn.',
    body: [
      'Ko là tình huống hai bên có thể bắt qua bắt lại mãi một quân. Để trò chơi không lặp vô hạn, luật cấm bắt lại ngay tại điểm vừa bị bắt. Bạn phải chơi ở một nơi khác trước, rồi mới được quay lại.',
      'Trong hình dưới đây, trắng có thể bắt một quân đen. Sau nước đó, đen rất muốn bắt lại ngay — nhưng luật ko sẽ chặn lại. Điểm bị cấm sẽ được đánh dấu trên bàn.',
    ],
    points: [
      {
        title: 'Bắt lại ngay bị cấm',
        text: 'Sau một nước bắt quân tạo ko, đối phương không được bắt lại ngay.',
      },
      {
        title: 'Đi nơi khác trước',
        text: 'Chơi một nước ở chỗ khác, sau đó có thể quay lại nếu ko vẫn còn.',
      },
      {
        title: 'Ko là công cụ chiến thuật',
        text: 'Đôi khi một nước ko nhỏ lại quyết định thế trận lớn hơn.',
      },
    ],
    boardSize: S9,
    setup: koSetup,
    toPlay: WHITE,
    highlights: [koCapturePoint],
    objective: {
      type: 'placeAny',
      points: [koCapturePoint],
      prompt: 'Đặt quân trắng để bắt quân đen ở giữa và tạo thành một ko.',
      success:
        'Trắng vừa bắt một quân. Điểm đỏ là nơi đen không được bắt lại ngay — đen phải đi nơi khác trước. Đó là luật ko.',
    },
    nextLabel: 'Mắt và sự sống',
  },
  {
    id: 'mat-va-song',
    number: 6,
    title: 'Mắt và sự sống',
    kicker: 'Chiến lược',
    duration: '7 phút',
    level: 'Tư duy nhóm quân',
    summary: 'Hai mắt riêng biệt giúp một nhóm quân không thể bị bắt.',
    body: [
      'Mắt là một giao điểm trống được bao quanh hoàn toàn bởi quân cùng màu. Nếu một nhóm có hai mắt riêng biệt, đối phương không thể bắt nhóm đó: muốn bịt mắt thứ nhất, họ phải đặt quân vào một điểm mà quân họ sẽ không còn khí.',
      'Một mắt thì chưa đủ. Đối phương có thể đi vào mắt đó khi nhóm đã bị siết, rồi bắt cả nhóm. Vì vậy, khi làm sống quân, hãy cố tạo hai mắt — hoặc một mắt cộng với khả năng thoát ra ngoài.',
    ],
    points: [
      {
        title: 'Mắt là gì',
        text: 'Giao điểm trống được quân cùng màu bao kín, không còn đường nối ra ngoài.',
      },
      {
        title: 'Hai mắt = sống',
        text: 'Đối phương không thể điền cả hai mắt mà không tự sát.',
      },
      {
        title: 'Một mắt = nguy hiểm',
        text: 'Một mắt có thể bị lấp khi nhóm đã hết khí bên ngoài.',
      },
    ],
    boardSize: S9,
    setup: eyeSetup,
    toPlay: WHITE,
    highlights: eyePoints,
    readOnlyBoard: true,
    quiz: {
      question:
        'Nhóm quân đen trong hình có hai mắt riêng biệt. Nếu trắng bao vây hoàn toàn bên ngoài, điều gì xảy ra?',
      options: [
        'Đen chết vì không còn khí bên ngoài.',
        'Đen sống vì trắng không thể lấp cả hai mắt.',
        'Hai bên hòa vì không ai đi được.',
      ],
      answer: 1,
      explanation:
        'Đen sống. Muốn bắt nhóm, trắng phải lấp cả hai mắt, nhưng lấp mắt nào cũng là nước tự sát khi mắt còn lại vẫn mở. Hai mắt riêng biệt là nền tảng của sự sống trong cờ vây.',
    },
    nextLabel: 'Học cách tính điểm',
  },
  {
    id: 'tinh-diem',
    number: 7,
    title: 'Tính điểm',
    kicker: 'Kết thúc ván',
    duration: '6 phút',
    level: 'Luật tính điểm',
    summary: 'Đếm quân trên bàn và những vùng đất được bao quanh.',
    body: [
      'Ở cách tính điểm khu vực (area scoring), điểm của mỗi bên gồm số quân còn trên bàn cộng với số giao điểm trống được bao quanh hoàn toàn bởi quân của mình. Những vùng đất chạm cả hai màu là trung lập, không ai được điểm.',
      'Trắng được cộng komi vì đi sau. Trong trang này, komi là 6,5 điểm. Khi hai bên cùng bỏ lượt, ván đấu chuyển sang chế độ đếm điểm; bạn có thể đánh dấu những nhóm quân đã chết trước khi chốt kết quả.',
    ],
    points: [
      {
        title: 'Điểm = quân + đất',
        text: 'Mỗi quân trên bàn là một điểm; mỗi giao điểm trống được bao quanh là một điểm đất.',
      },
      {
        title: 'Đất phải kín',
        text: 'Vùng đất chỉ tính khi chỉ tiếp giáp với quân của một màu.',
      },
      {
        title: 'Komi',
        text: 'Trắng được cộng 6,5 điểm để bù cho việc đi sau. Nửa điểm giúp tránh hòa.',
      },
    ],
    boardSize: S9,
    setup: scoreSetup,
    toPlay: BLACK,
    highlights: scoreTerritory,
    readOnlyBoard: true,
    quiz: {
      question:
        'Vùng trống ở góc dưới được bao quanh hoàn toàn bởi quân đen. Đen có bao nhiêu điểm lãnh thổ?',
      options: ['2 điểm', '4 điểm', '6 điểm'],
      answer: 1,
      explanation:
        'Có 4 giao điểm trống nằm gọn trong vòng quân đen. Đó là 4 điểm lãnh thổ. Nếu cộng thêm quân trên bàn, tổng điểm của đen sẽ cao hơn nữa.',
    },
    nextLabel: 'Bài cuối: khai cuộc',
  },
  {
    id: 'khai-cuoc',
    number: 8,
    title: 'Khai cuộc: góc trước, cạnh sau',
    kicker: 'Chiến lược',
    duration: '6 phút',
    level: 'Bài cuối',
    summary: 'Ba nguyên tắc đơn giản để mở đầu một ván cờ cân bằng.',
    body: [
      'Trong giai đoạn khai cuộc, hãy nghĩ đến thứ tự: góc trước, cạnh sau, giữa cuối. Góc là nơi dễ tạo lãnh thổ nhất vì chỉ cần hai bức tường; cạnh cần ba; giữa cần bốn. Đừng vội tranh trung tâm khi hai bên còn nhiều đất trống.',
      'Đường thứ 3 và thứ 4 là hai đường cân bằng nhất. Đường thứ 3 thiên về đất, đường thứ 4 thiên về ảnh hưởng. Tránh đặt quân sát mép bàn (đường thứ 1) khi chưa có lý do chiến thuật rõ ràng.',
    ],
    points: [
      {
        title: 'Góc trước',
        text: 'Một nước ở góc tạo được lãnh thổ với ít quân hơn ở cạnh hoặc giữa.',
      },
      {
        title: 'Đường 3 và 4',
        text: 'Đây là nơi cân bằng giữa đất và ảnh hưởng. Đường 1 thường quá thấp.',
      },
      {
        title: 'Đừng tham trung tâm',
        text: 'Trung tâm mạnh khi đã có nền tảng, nhưng không phải nước đầu tiên.',
      },
    ],
    boardSize: S9,
    toPlay: BLACK,
    highlights: openingPoints,
    objective: {
      type: 'placeAny',
      points: openingPoints,
      prompt:
        'Đặt quân đen đầu tiên ở một góc, trên đường thứ 3 hoặc thứ 4 được đánh dấu.',
      success:
        'Một nước khai cuộc vững chắc. Hãy thử ván 9×9 để xem AI trả lời thế nào — và đừng ngại thử những nước khác ở góc đối diện.',
    },
    nextLabel: 'Chơi ván đầu tiên',
  },
]

export function getLesson(id: string): Lesson | undefined {
  return lessons.find((lesson) => lesson.id === id)
}

export function nextLesson(id: string): Lesson | undefined {
  const index = lessons.findIndex((lesson) => lesson.id === id)
  return index >= 0 ? lessons[index + 1] : undefined
}

export function previousLesson(id: string): Lesson | undefined {
  const index = lessons.findIndex((lesson) => lesson.id === id)
  return index > 0 ? lessons[index - 1] : undefined
}
