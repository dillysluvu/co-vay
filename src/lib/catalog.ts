import { useEffect, useState } from 'react'
import {
  Circle,
  CirclesFour,
  Crown,
  EyeClosed,
  Flag,
  GridFour,
  Horse,
  Octagon,
  Swap,
  type Icon,
} from '@phosphor-icons/react'
import { lessons as goLessons } from './lessons'
import { CARO_LESSONS } from './caroLessons'
import { CHESS_LESSONS } from './chessLessons'
import { XIANGQI_LESSONS } from './xiangqiLessons'
import { SHOGI_LESSONS } from './shogiLessons'
import { COUP_LESSONS } from './coupLessons'
import { OTHELLO_LESSONS } from './othelloLessons'
import { CHECKERS_LESSONS } from './checkersLessons'
import { JANGGI_LESSONS } from './janggiLessons'
import { getCompletedLessons } from './progress'
import { getGameCompleted } from './gameProgress'
import { readString, writeString } from './storage'

export type GameId =
  | 'go'
  | 'caro'
  | 'chess'
  | 'xiangqi'
  | 'shogi'
  | 'coup'
  | 'othello'
  | 'checkers'
  | 'janggi'
export type GameCategory = 'territory' | 'checkmate'
export type GameAccent = 'jade' | 'amber' | 'slate' | 'red' | 'indigo'

export interface CatalogLesson {
  id: string
  number: number
  title: string
  duration: string
  summary: string
  href: string
}

export interface GameCatalogItem {
  id: GameId
  name: string
  hanTu: string
  tagline: string
  shortNote: string
  description: string
  category: GameCategory
  accent: GameAccent
  icon: Icon
  playHref: string
  learnHref: string
  onlineHref?: string
  board: string
  pieces: string
  start: string
  first: string
  goal: string
  special: string
  lessons: CatalogLesson[]
}

function mapLessons(
  game: GameId,
  items: {
    id: string
    number: number
    title: string
    duration: string
    summary: string
  }[],
): CatalogLesson[] {
  return items.map((item) => ({
    id: item.id,
    number: item.number,
    title: item.title,
    duration: item.duration,
    summary: item.summary,
    href: `#/${game === 'go' ? 'co-vay' : game}/hoc/${item.id}`,
  }))
}

export const GAME_CATALOG: GameCatalogItem[] = [
  {
    id: 'go',
    name: 'Cờ vây',
    hanTu: '圍棋',
    tagline: 'Đấu đất, không chỉ ăn quân',
    shortNote: '19×19 · đấu đất',
    description:
      'Bàn 9×9, 13×13 hoặc 19×19. Đặt quân để giành lãnh thổ, bắt nhóm quân hết khí và học cách cân bằng giữa tấn công với buông bỏ.',
    category: 'territory',
    accent: 'jade',
    icon: Circle,
    playHref: '#/co-vay',
    learnHref: '#/co-vay/hoc',
    onlineHref: '#/online?game=go',
    board: '9×9 · 13×13 · 19×19',
    pieces: 'Quân đen & trắng',
    start: 'Bàn trống',
    first: 'Đen',
    goal: 'Nhiều lãnh thổ hơn sau khi đếm điểm',
    special: 'Khí, ko, đếm điểm',
    lessons: mapLessons('go', goLessons),
  },
  {
    id: 'caro',
    name: 'Caro',
    hanTu: '五子棋',
    tagline: 'Năm quân trên một đường',
    shortNote: '15×15 · năm quân',
    description:
      'Bàn 15×15. Ai nối được năm quân liên tiếp trước sẽ thắng. Engine Rust WASM biết chặn bốn, mở ba và tạo đòn đôi.',
    category: 'territory',
    accent: 'amber',
    icon: GridFour,
    playHref: '#/caro',
    learnHref: '#/caro/hoc',
    onlineHref: '#/online?game=caro',
    board: '15×15',
    pieces: 'Quân đen & trắng',
    start: 'Bàn trống',
    first: 'Đen',
    goal: 'Nối đủ 5 quân theo hàng, cột hoặc chéo',
    special: 'Chặn 3, chặn 4, đòn đôi',
    lessons: mapLessons('caro', CARO_LESSONS),
  },
  {
    id: 'chess',
    name: 'Cờ vua',
    hanTu: '國際象棋',
    tagline: 'Chiếu hết trong im lặng',
    shortNote: '8×8 · kéo thả & premove',
    description:
      'Luật FIDE đầy đủ, kéo thả 144Hz và premove kiểu Chess.com. Engine Rust WASM alpha-beta sâu kèm quiescence.',
    category: 'checkmate',
    accent: 'slate',
    icon: Horse,
    playHref: '#/chess',
    learnHref: '#/chess/hoc',
    onlineHref: '#/online?game=chess',
    board: '8×8',
    pieces: '16 quân mỗi bên',
    start: 'Thế cờ chuẩn',
    first: 'Trắng',
    goal: 'Chiếu hết vua đối phương',
    special: 'Premove, nhập thành, en passant',
    lessons: mapLessons('chess', CHESS_LESSONS),
  },
  {
    id: 'xiangqi',
    name: 'Cờ tướng',
    hanTu: '象棋',
    tagline: 'Cung tướng và sông giới',
    shortNote: '9×10 · cung tướng',
    description:
      'Bàn 9×10 với cung tướng, sông và pháo. Luật đầy đủ: mã cản chân, tượng không qua sông, pháo cần ngòi, tướng không đối mặt.',
    category: 'checkmate',
    accent: 'red',
    icon: Flag,
    playHref: '#/xiangqi',
    learnHref: '#/xiangqi/hoc',
    onlineHref: '#/online?game=xiangqi',
    board: '9×10',
    pieces: '16 quân mỗi bên',
    start: 'Thế cờ chuẩn',
    first: 'Đỏ',
    goal: 'Chiếu hết hoặc bắt tướng đối phương',
    special: 'Cung tướng, sông, pháo cần ngòi',
    lessons: mapLessons('xiangqi', XIANGQI_LESSONS),
  },
  {
    id: 'shogi',
    name: 'Shogi',
    hanTu: '将棋',
    tagline: 'Quân bị bắt đổi phe',
    shortNote: '9×9 · thả quân',
    description:
      'Cờ Nhật 9×9 với phong cấp và thả quân. Quân bị bắt trở thành quân trong tay bạn — ván cờ có thể đổi chiều bất cứ lúc nào.',
    category: 'checkmate',
    accent: 'indigo',
    icon: Crown,
    playHref: '#/shogi',
    learnHref: '#/shogi/hoc',
    onlineHref: '#/online?game=shogi',
    board: '9×9',
    pieces: '20 quân mỗi bên + quân trong tay',
    start: 'Thế cờ chuẩn',
    first: 'Sente (dưới)',
    goal: 'Chiếu hết vua đối phương',
    special: 'Phong cấp, thả quân, quân đổi phe',
    lessons: mapLessons('shogi', SHOGI_LESSONS),
  },
  {
    id: 'coup',
    name: 'Cờ Úp',
    hanTu: '暗棋',
    tagline: 'Ba mươi quân úp, biến hóa khó lường',
    shortNote: '9×10 · cờ úp Việt Nam',
    description:
      'Biến thể cờ tướng trứ danh của Việt Nam: 30 quân úp tráo ngẫu nhiên, nước đầu đi theo vị trí đứng rồi lật mặt; Sĩ rời cung, Tượng qua sông tự do.',
    category: 'checkmate',
    accent: 'red',
    icon: EyeClosed,
    playHref: '#/coup',
    learnHref: '#/coup/hoc',
    onlineHref: '#/online?game=coup',
    board: '9×10',
    pieces: '2 Tướng ngửa + 30 quân úp',
    start: 'Tráo ngẫu nhiên',
    first: 'Đỏ',
    goal: 'Chiếu hết tướng đối phương',
    special: 'Khui quân úp, Sĩ rời cung, Tượng qua sông',
    lessons: mapLessons('coup', COUP_LESSONS),
  },
  {
    id: 'othello',
    name: 'Othello',
    hanTu: 'オセロ',
    tagline: 'Một phút học luật, cả đời rèn góc',
    shortNote: '8×8 · cờ lật',
    description:
      'Cờ Lật 8×8 nhịp nhanh: kẹp và lật quân đối thủ theo 8 hướng, tranh đoạt bốn ô góc và đảo ngược tỷ số ở tàn cuộc. Tăng tốc bằng Rust WASM bitboard.',
    category: 'territory',
    accent: 'jade',
    icon: Swap,
    playHref: '#/othello',
    learnHref: '#/othello/hoc',
    onlineHref: '#/online?game=othello',
    board: '8×8',
    pieces: '64 đĩa hai mặt Đen / Trắng',
    start: '4 quân chéo ở tâm bàn',
    first: 'Đen',
    goal: 'Nhiều quân hơn khi hết nước đi',
    special: 'Lật đa hướng, giữ góc, luật Pass',
    lessons: mapLessons('othello', OTHELLO_LESSONS),
  },
  {
    id: 'checkers',
    name: 'Cờ Đam',
    hanTu: '跳棋',
    tagline: 'Nhảy liên hoàn, phong Vua lật ngược',
    shortNote: '8×8 · ăn liên hoàn',
    description:
      'Checkers 8×8 trên 32 ô tối: ăn quân bắt buộc, nhảy chuỗi nhiều quân trong một lượt và phong Vua đi lùi tự do. Kéo thả 144Hz với Rust WASM.',
    category: 'checkmate',
    accent: 'amber',
    icon: CirclesFour,
    playHref: '#/checkers',
    learnHref: '#/checkers/hoc',
    onlineHref: '#/online?game=checkers',
    board: '8×8 (32 ô tối)',
    pieces: '12 quân mỗi bên',
    start: '3 hàng đầu mỗi phía',
    first: 'Đỏ',
    goal: 'Ăn hết quân hoặc khóa kín đối phương',
    special: 'Bắt quân bắt buộc, nhảy liên hoàn, phong Vua',
    lessons: mapLessons('checkers', CHECKERS_LESSONS),
  },
  {
    id: 'janggi',
    name: 'Janggi',
    hanTu: '將棋 · 장기',
    tagline: 'Bát giác Triều Tiên, chéo cung tốc chiến',
    shortNote: '9×10 · cờ Triều Tiên',
    description:
      'Cờ tướng truyền thống Triều Tiên: không có sông giới, quân bát giác theo cấp bậc, Xe và Pháo đi chéo trong cung, Tượng sải 2×3 và quyền bỏ lượt Han-su.',
    category: 'checkmate',
    accent: 'indigo',
    icon: Octagon,
    playHref: '#/janggi',
    learnHref: '#/janggi/hoc',
    onlineHref: '#/online?game=janggi',
    board: '9×10 (không sông)',
    pieces: '16 quân bát giác mỗi bên',
    start: 'Thế cờ Mã–Tượng–Tượng–Mã',
    first: 'Cho (Xanh)',
    goal: 'Chiếu bí tướng đối phương',
    special: 'Đường chéo cung, Pháo luôn cần ngòi, bỏ lượt',
    lessons: mapLessons('janggi', JANGGI_LESSONS),
  },
]

export const GAME_BY_ID: Record<GameId, GameCatalogItem> = {
  go: GAME_CATALOG[0],
  caro: GAME_CATALOG[1],
  chess: GAME_CATALOG[2],
  xiangqi: GAME_CATALOG[3],
  shogi: GAME_CATALOG[4],
  coup: GAME_CATALOG[5],
  othello: GAME_CATALOG[6],
  checkers: GAME_CATALOG[7],
  janggi: GAME_CATALOG[8],
}

export const TOTAL_LESSONS = GAME_CATALOG.reduce(
  (sum, game) => sum + game.lessons.length,
  0,
)

export interface GameProgressSummary {
  completedIds: string[]
  completed: number
  total: number
  percent: number
  nextHref: string
  allDone: boolean
}

export interface AllProgressState {
  byGame: Record<GameId, GameProgressSummary>
  completed: number
  total: number
  percent: number
}

function readAllProgress(): AllProgressState {
  const entries = {} as Record<GameId, GameProgressSummary>
  let totalDone = 0

  for (const game of GAME_CATALOG) {
    const validIds = new Set(game.lessons.map((lesson) => lesson.id))
    const raw =
      game.id === 'go' ? getCompletedLessons() : getGameCompleted(game.id)
    const completedIds = raw.filter((id) => validIds.has(id))
    const completedSet = new Set(completedIds)
    const nextLesson =
      game.lessons.find((lesson) => !completedSet.has(lesson.id)) ??
      game.lessons[0]
    const total = game.lessons.length
    const completed = completedSet.size
    const percent = total > 0 ? Math.round((completed / total) * 100) : 0

    totalDone += completed
    entries[game.id] = {
      completedIds,
      completed,
      total,
      percent,
      nextHref: nextLesson?.href ?? game.learnHref,
      allDone: total > 0 && completed >= total,
    }
  }

  return {
    byGame: entries,
    completed: totalDone,
    total: TOTAL_LESSONS,
    percent:
      TOTAL_LESSONS > 0 ? Math.round((totalDone / TOTAL_LESSONS) * 100) : 0,
  }
}

const LAST_GAME_KEY = 'covy.lastGame.v1'
const VALID_GAMES = new Set<GameId>([
  'go',
  'caro',
  'chess',
  'xiangqi',
  'shogi',
  'coup',
  'othello',
  'checkers',
  'janggi',
])

export function getLastGame(): GameId | null {
  const value = readString(LAST_GAME_KEY, '')
  return VALID_GAMES.has(value as GameId) ? (value as GameId) : null
}

export function setLastGame(id: GameId): void {
  writeString(LAST_GAME_KEY, id)
}

export function useAllProgress(): AllProgressState {
  const [state, setState] = useState<AllProgressState>(readAllProgress)

  useEffect(() => {
    const update = () => setState(readAllProgress())
    window.addEventListener('covy:progress', update)
    window.addEventListener('covy:game-progress', update)
    window.addEventListener('storage', update)
    return () => {
      window.removeEventListener('covy:progress', update)
      window.removeEventListener('covy:game-progress', update)
      window.removeEventListener('storage', update)
    }
  }, [])

  return state
}
