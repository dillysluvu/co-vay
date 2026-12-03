import { useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowRight,
  Broadcast,
  CheckCircle,
  Flag,
  GameController,
  GlobeHemisphereWest,
  HandPointing,
  Info,
  Lightning,
  Lock,
  ShareNetwork,
  SpeakerHigh,
  SpeakerSlash,
  Trophy,
  UserPlus,
  UsersThree,
  WarningCircle,
  X,
} from '@phosphor-icons/react'
import { Board } from '../components/Board'
import { FriendsCard } from '../components/FriendsCard'
import { useRoute, navigate } from '../lib/router'
import {
  BLACK,
  WHITE,
  computeScore,
  pointLabel,
  simulateMove,
  type Player,
} from '../lib/go'
import {
  boardFromNet,
  gameKindForCode,
  makeRoomCode,
  normalizeRoomCode,
  onlineLink,
  resultLabel,
  saveRoomOptions,
  scoreText,
} from '../lib/online'
import type { OnlineGameKind, RoomState } from '../lib/online'
import { BOARD_GAME_INFO } from '../lib/onlineBoard'
import { GAME_BY_ID, getLastGame, setLastGame } from '../lib/catalog'
import { BoardOnline } from './BoardOnline'
import { useOnlineRoom, type OnlineSignal } from '../hooks/useOnlineRoom'
import { useSocialNetwork } from '../hooks/useSocialNetwork'
import { addFriend, hasFriend, useFriends, type Friend } from '../lib/friends'
import { playCaptureSound, playInvalidSound, playStoneSound, playSuccessSound, setSoundEnabled } from '../lib/sound'
import { readString, writeString } from '../lib/storage'

type ToastType = 'info' | 'success' | 'error'
interface Toast {
  message: string
  type: ToastType
}

function gameFromHash(): OnlineGameKind | null {
  const match = window.location.hash.match(
    /[?&]game=(go|caro|chess|xiangqi|shogi|coup|othello|checkers|janggi)/,
  )
  return (match?.[1] as OnlineGameKind | undefined) ?? null
}

function addFriendParamFromHash(): { code: string; name: string } | null {
  const qIndex = window.location.hash.indexOf('?')
  if (qIndex < 0) return null
  const params = new URLSearchParams(window.location.hash.slice(qIndex + 1))
  const add = params.get('add')
  if (!add) return null
  return { code: add, name: params.get('fname')?.trim() || 'Bạn Kỳ Đạo' }
}

const SAMPLE_CODES: Record<OnlineGameKind, string> = {
  go: 'H7KQ2M9',
  caro: 'C7KQ2M9',
  chess: 'V7KQ2M9',
  xiangqi: 'T7KQ2M9',
  shogi: 'S7KQ2M9',
  coup: 'U7KQ2M9',
  othello: 'O7KQ2M9',
  checkers: 'D7KQ2M9',
  janggi: 'J7KQ2M9',
}

const ONLINE_GAME_OPTIONS: Array<{
  kind: OnlineGameKind
  label: string
  board: string
  side: string
}> = [
  { kind: 'go', label: 'Cờ vây', board: '9 · 13 · 19', side: 'Đen đi trước' },
  {
    kind: 'caro',
    label: BOARD_GAME_INFO.caro.label,
    board: BOARD_GAME_INFO.caro.board,
    side: BOARD_GAME_INFO.caro.firstSide,
  },
  {
    kind: 'chess',
    label: BOARD_GAME_INFO.chess.label,
    board: BOARD_GAME_INFO.chess.board,
    side: BOARD_GAME_INFO.chess.firstSide,
  },
  {
    kind: 'xiangqi',
    label: BOARD_GAME_INFO.xiangqi.label,
    board: BOARD_GAME_INFO.xiangqi.board,
    side: BOARD_GAME_INFO.xiangqi.firstSide,
  },
  {
    kind: 'shogi',
    label: BOARD_GAME_INFO.shogi.label,
    board: BOARD_GAME_INFO.shogi.board,
    side: BOARD_GAME_INFO.shogi.firstSide,
  },
  {
    kind: 'coup',
    label: BOARD_GAME_INFO.coup.label,
    board: BOARD_GAME_INFO.coup.board,
    side: BOARD_GAME_INFO.coup.firstSide,
  },
  {
    kind: 'othello',
    label: BOARD_GAME_INFO.othello.label,
    board: BOARD_GAME_INFO.othello.board,
    side: BOARD_GAME_INFO.othello.firstSide,
  },
  {
    kind: 'checkers',
    label: BOARD_GAME_INFO.checkers.label,
    board: BOARD_GAME_INFO.checkers.board,
    side: BOARD_GAME_INFO.checkers.firstSide,
  },
  {
    kind: 'janggi',
    label: BOARD_GAME_INFO.janggi.label,
    board: BOARD_GAME_INFO.janggi.board,
    side: BOARD_GAME_INFO.janggi.firstSide,
  },
]

function gameNameFor(kind: OnlineGameKind): string {
  return GAME_BY_ID[kind]?.name ?? (kind === 'go' ? 'Cờ vây' : BOARD_GAME_INFO[kind].label)
}

export function Online() {
  const route = useRoute()
  const code = route.name === 'online' ? route.code ?? null : null

  const [name, setName] = useState(() => readString('covy.online.name.v1', ''))
  const [nameDraft, setNameDraft] = useState(() => readString('covy.online.name.v1', ''))
  const [codeDraft, setCodeDraft] = useState('')
  const [size, setSize] = useState<9 | 13 | 19>(9)
  const [gameKind, setGameKind] = useState<OnlineGameKind | null>(() => {
    const fromHash = gameFromHash()
    if (fromHash) return fromHash
    return getLastGame() ?? 'chess'
  })
  const [isPublicRoom, setIsPublicRoom] = useState(true)
  const [autoStartRoom, setAutoStartRoom] = useState(true)
  const [lobbyFilter, setLobbyFilter] = useState<'all' | OnlineGameKind>('all')
  const { friends } = useFriends()
  const [sound, setSound] = useState(() => readString('covy.sound.v1', 'true') === 'true')
  const [toast, setToast] = useState<Toast | null>(null)
  const [confirmResign, setConfirmResign] = useState(false)
  const [confirmClose, setConfirmClose] = useState(false)
  const [copied, setCopied] = useState(false)
  const previousRoomRef = useRef<RoomState | null>(null)
  const resultDialogRef = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    setSoundEnabled(sound)
    writeString('covy.sound.v1', String(sound))
  }, [sound])

  const effectiveName = name.trim()
  const routeKind: OnlineGameKind = code ? gameKindForCode(code) : 'go'

  const social = useSocialNetwork({
    enabled: !code || routeKind === 'go',
    displayName: effectiveName || nameDraft.trim() || 'Kỳ thủ',
    friends,
    activeRoomCode: code ? normalizeRoomCode(code) : null,
    activeGameKind: code ? routeKind : null,
    subscribeLobby: !code,
  })

  useEffect(() => {
    const param = addFriendParamFromHash()
    if (!param) return
    const res = addFriend(param.name, param.code)
    if (res.ok) {
      setToast({
        message: `Đã thêm ${res.friend.name} (${res.friend.code}) vào danh sách bạn bè!`,
        type: 'success',
      })
      playSuccessSound()
    } else if (res.error !== 'Đây là mã của chính bạn.') {
      setToast({ message: res.error, type: 'info' })
    }
    window.history.replaceState(null, '', '#/online')
  }, [])

  const roomApi = useOnlineRoom(
    routeKind === 'go' && code && effectiveName ? code : null,
    effectiveName,
  )

  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => setToast(null), 3200)
    return () => window.clearTimeout(timer)
  }, [toast])

  useEffect(() => {
    if (!code) {
      const fromUrl = gameFromHash()
      if (fromUrl) setGameKind(fromUrl)
    }
  }, [code, route])

  useEffect(() => {
    if (!roomApi.signal) return
    const signal: OnlineSignal = roomApi.signal
    if (signal.type === 'error') {
      setToast({ message: signal.message ?? 'Có lỗi xảy ra.', type: 'error' })
      playInvalidSound()
    } else if (signal.type === 'full') {
      setToast({ message: signal.message ?? 'Phòng đã đủ người.', type: 'error' })
      playInvalidSound()
    } else if (signal.type === 'joined') {
      setToast({ message: signal.message ?? 'Đã vào phòng.', type: 'success' })
      playSuccessSound()
    } else if (signal.type === 'rematch-request') {
      setToast({
        message: signal.message ?? 'Đối thủ muốn tái đấu! Bấm “Tái đấu” để bắt đầu.',
        type: 'info',
      })
      playSuccessSound()
    } else if (signal.type === 'info') {
      setToast({ message: signal.message ?? 'Thông tin.', type: 'info' })
    }
  }, [roomApi.signal])

  useEffect(() => {
    if (roomApi.error) {
      setToast({ message: roomApi.error, type: 'error' })
      playInvalidSound()
    }
  }, [roomApi.error])

  useEffect(() => {
    if (roomApi.notice) {
      setToast({ message: roomApi.notice, type: 'info' })
    }
  }, [roomApi.notice])

  const room = roomApi.room
  const isHost = roomApi.role === 'host'

  const board = useMemo(
    () => (room ? boardFromNet(room.game.board) : new Uint8Array(0)),
    [room?.game.board],
  )
  const deadStones = useMemo(() => new Set(room?.deadStones ?? []), [room?.deadStones])

  useEffect(() => {
    const previous = previousRoomRef.current
    const current = room
    if (previous && current && current.seq > previous.seq) {
      const prevCaptures = previous.game.captures
      const nextCaptures = current.game.captures
      if (nextCaptures[0] > prevCaptures[0]) {
        setToast({
          message: `Bắt ${nextCaptures[0] - prevCaptures[0]} quân trắng.`,
          type: 'success',
        })
        playCaptureSound()
      } else if (nextCaptures[1] > prevCaptures[1]) {
        setToast({
          message: `Bắt ${nextCaptures[1] - prevCaptures[1]} quân đen.`,
          type: 'success',
        })
        playCaptureSound()
      } else if (current.game.moveNumber > previous.game.moveNumber) {
        playStoneSound()
      }
      if (current.game.phase === 'scoring' && previous.game.phase !== 'scoring') {
        setToast({ message: 'Hai bên đã bỏ lượt. Cùng đếm điểm.', type: 'info' })
      }
      if (current.game.phase === 'finished' && previous.game.phase !== 'finished') {
        playSuccessSound()
      }
    }
    previousRoomRef.current = current
  }, [room])

  useEffect(() => {
    if (room?.game.phase === 'finished' && resultDialogRef.current && !resultDialogRef.current.open) {
      resultDialogRef.current.showModal()
    }
  }, [room?.game.phase])

  if (code && routeKind !== 'go') {
    return <BoardOnline code={code} />
  }

  function showToast(message: string, type: ToastType = 'info') {
    setToast({ message, type })
  }

  function createAndEnterRoom(
    targetKind: OnlineGameKind,
    displayName: string,
    opts: { isPublic: boolean; autoStart: boolean },
  ): string {
    const createdCode = makeRoomCode(targetKind)
    setLastGame(targetKind)
    writeString('covy.online.name.v1', displayName)
    window.localStorage.setItem(
      `covy.online.host.${createdCode}`,
      Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2),
    )
    saveRoomOptions(createdCode, opts)
    if (targetKind === 'go') {
      window.localStorage.setItem(`covy.online.createSize.${createdCode}`, String(size))
    }
    setName(displayName)
    navigate(`#/online/${createdCode}`)
    return createdCode
  }

  function ensureNameOrWarn(): string | null {
    const trimmed = nameDraft.trim() || effectiveName
    if (!trimmed) {
      showToast('Nhập tên hiển thị của bạn trước khi vào bàn.', 'error')
      return null
    }
    writeString('covy.online.name.v1', trimmed)
    setName(trimmed)
    setNameDraft(trimmed)
    return trimmed
  }

  function handleCreate(event: React.FormEvent) {
    event.preventDefault()
    if (!gameKind) {
      showToast('Hãy chọn một bàn cờ trước khi tạo phòng.', 'error')
      return
    }
    const trimmed = ensureNameOrWarn()
    if (!trimmed) return
    createAndEnterRoom(gameKind, trimmed, {
      isPublic: isPublicRoom,
      autoStart: autoStartRoom,
    })
  }

  function handleQuickMatch(targetKind?: OnlineGameKind) {
    const pick = targetKind ?? gameKind ?? 'chess'
    const trimmed = ensureNameOrWarn()
    if (!trimmed) return
    const matchingRoom = social.lobbyRooms.find((item) => item.kind === pick)
    if (matchingRoom) {
      setLastGame(pick)
      showToast(`Đã tìm thấy đối thủ ${matchingRoom.hostName}! Đang vào bàn…`, 'success')
      navigate(`#/online/${matchingRoom.code}`)
      return
    }
    createAndEnterRoom(pick, trimmed, { isPublic: true, autoStart: true })
    showToast(
      `Đã mở phòng ghép nhanh ${gameNameFor(pick)} — đang chờ đối thủ vào bàn!`,
      'info',
    )
  }

  function handleJoinLobbyRoom(roomCode: string, kindOfRoom: OnlineGameKind) {
    const trimmed = ensureNameOrWarn()
    if (!trimmed) return
    setLastGame(kindOfRoom)
    navigate(`#/online/${roomCode}`)
  }

  function handleChallengeFriend(friend: Friend) {
    const pick = gameKind ?? 'chess'
    const trimmed = ensureNameOrWarn()
    if (!trimmed) return
    const createdCode = createAndEnterRoom(pick, trimmed, {
      isPublic: false,
      autoStart: true,
    })
    const sent = social.sendDirectInvite(friend.code, createdCode, pick)
    if (sent) {
      showToast(`Đã mở phòng ${createdCode} và gửi lời mời trực tiếp tới ${friend.name}!`, 'success')
    } else {
      showToast(`Đã mở phòng ${createdCode}. Hãy gửi mã cho ${friend.name}.`, 'info')
    }
  }

  function handleJoin(event: React.FormEvent) {
    event.preventDefault()
    const trimmed = nameDraft.trim()
    const normalized = normalizeRoomCode(codeDraft)
    if (!normalized) {
      showToast(
        `Mã phòng không hợp lệ. Ví dụ: ${gameKind ? SAMPLE_CODES[gameKind] : 'V7KQ2M9'}.`,
        'error',
      )
      return
    }
    if (!trimmed) {
      showToast('Nhập tên của bạn.', 'error')
      return
    }
    writeString('covy.online.name.v1', trimmed)
    setName(trimmed)
    navigate(`#/online/${normalized}`)
  }

  function handleJoinGate(event: React.FormEvent) {
    event.preventDefault()
    const trimmed = nameDraft.trim()
    if (!trimmed) {
      showToast('Nhập tên của bạn.', 'error')
      return
    }
    writeString('covy.online.name.v1', trimmed)
    setName(trimmed)
  }

  async function handleCopyCode(value: string) {
    try {
      await navigator.clipboard.writeText(value)
    } catch {
      window.prompt('Sao chép mã phòng:', value)
    }
    setCopied(true)
    window.setTimeout(() => setCopied(false), 1500)
  }

  async function handleShare(value: string) {
    const url = onlineLink(value)
    if (navigator.share) {
      try {
        await navigator.share({ title: 'Kỳ Đạo online', text: `Mã phòng: ${value}`, url })
      } catch {
        // Người dùng có thể hủy hộp thoại chia sẻ.
      }
      return
    }
    try {
      await navigator.clipboard.writeText(url)
      showToast('Đã sao chép link mời.', 'success')
    } catch {
      window.prompt('Sao chép link mời:', url)
    }
  }

  function handleLeave() {
    navigate('#/online')
  }

  function handleConfirmClose() {
    setConfirmClose(false)
    roomApi.closeRoom()
    navigate('#/online')
  }

  // Join gate
  if (code && !effectiveName) {
    const displayCode = normalizeRoomCode(code) ?? code
    return (
      <div className="play-page online-page">
        <div className="container online-state">
          <form className="card online-gate-card" onSubmit={handleJoinGate}>
            <span className="eyebrow">Phòng {displayCode}</span>
            <h1>Vào bàn cờ</h1>
            <p>Nhập tên hiển thị để vào phòng.</p>
            <label className="field">
              <span>Tên của bạn</span>
              <input
                className="online-input"
                type="text"
                value={nameDraft}
                onChange={(event) => setNameDraft(event.target.value)}
                placeholder="VD: Kỳ thủ"
                maxLength={24}
                autoFocus
              />
            </label>
            <div className="online-gate-actions">
              <button type="submit" className="btn btn-primary">
                Vào phòng
              </button>
              <a className="btn btn-ghost" href="#/online">
                Quay lại sảnh
              </a>
            </div>
          </form>
        </div>
      </div>
    )
  }

  // Lobby
  if (!code) {
    const visibleLobbyRooms =
      lobbyFilter === 'all'
        ? social.lobbyRooms
        : social.lobbyRooms.filter((item) => item.kind === lobbyFilter)
    const activeKind = gameKind ?? 'chess'
    const waitingCountForActive = social.lobbyRooms.filter(
      (item) => item.kind === activeKind,
    ).length

    return (
      <div className="play-page online-page">
        <div className="container play-hero online-hero">
          <div>
            <span className="eyebrow">
              Chơi online · 9 bộ môn · {social.connected ? 'Đã kết nối sảnh' : 'Đang kết nối sảnh…'}
            </span>
            <h1>Ghép trận nhanh hoặc mời bạn vào bàn.</h1>
            <p>
              Hỗ trợ trọn bộ 9 bộ môn Kỳ Đạo — không cần tài khoản. Bấm Ghép
              trận nhanh để gặp đối thủ ngay, vào phòng công khai ở sảnh, hoặc
              thách đấu trực tiếp bạn bè đang online.
            </p>
          </div>
          <div className="play-hero-actions">
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => handleQuickMatch(activeKind)}
            >
              <Lightning size={18} weight="fill" aria-hidden="true" />
              Ghép trận {gameNameFor(activeKind)}
              {waitingCountForActive > 0 ? ` (${waitingCountForActive} đang chờ)` : ''}
            </button>
            <a className="btn btn-secondary" href="#/tro-choi">
              <GameController size={18} aria-hidden="true" />
              Chơi với máy
            </a>
          </div>
        </div>

        {social.incomingInvites.length > 0 && (
          <div className="container online-invites-wrap" aria-live="polite">
            {social.incomingInvites.map((invite) => (
              <div className="card online-invite-banner" key={invite.id}>
                <div className="online-invite-copy">
                  <span className="pill pill-accent">Lời mời trực tiếp</span>
                  <strong>
                    {invite.fromName} mời bạn đấu {gameNameFor(invite.gameKind)}
                  </strong>
                  <span>Phòng {invite.roomCode}</span>
                </div>
                <div className="online-invite-actions">
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => {
                      const trimmed =
                        nameDraft.trim() || effectiveName || 'Kỳ thủ'
                      writeString('covy.online.name.v1', trimmed)
                      setName(trimmed)
                      social.dismissInvite(invite.id)
                      navigate(`#/online/${invite.roomCode}`)
                    }}
                  >
                    Chấp nhận &amp; vào bàn
                  </button>
                  <button
                    type="button"
                    className="icon-btn"
                    onClick={() => social.dismissInvite(invite.id)}
                    aria-label="Bỏ qua lời mời"
                  >
                    <X size={16} aria-hidden="true" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        <section className="container online-matchmaking-section" aria-labelledby="public-lobby-title">
          <div className="card online-public-lobby">
            <div className="online-public-head">
              <div>
                <span className="eyebrow">
                  <Broadcast size={14} weight="bold" aria-hidden="true" />
                  Sảnh ghép trận trực tiếp
                </span>
                <h2 id="public-lobby-title">
                  Phòng công khai đang chờ ({social.lobbyRooms.length})
                </h2>
              </div>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => handleQuickMatch(activeKind)}
              >
                <Lightning size={15} weight="fill" aria-hidden="true" />
                Ghép nhanh {gameNameFor(activeKind)}
              </button>
            </div>

            <div className="online-lobby-filters" role="tablist" aria-label="Lọc phòng theo bộ môn">
              <button
                type="button"
                role="tab"
                aria-selected={lobbyFilter === 'all'}
                className={`path-tab ${lobbyFilter === 'all' ? 'is-active' : ''}`}
                onClick={() => setLobbyFilter('all')}
              >
                Tất cả ({social.lobbyRooms.length})
              </button>
              {ONLINE_GAME_OPTIONS.map((opt) => {
                const count = social.lobbyRooms.filter((r) => r.kind === opt.kind).length
                return (
                  <button
                    key={opt.kind}
                    type="button"
                    role="tab"
                    aria-selected={lobbyFilter === opt.kind}
                    className={`path-tab ${lobbyFilter === opt.kind ? 'is-active' : ''}`}
                    onClick={() => setLobbyFilter(opt.kind)}
                  >
                    {opt.label}
                    {count > 0 ? ` (${count})` : ''}
                  </button>
                )
              })}
            </div>

            {visibleLobbyRooms.length === 0 ? (
              <div className="online-public-empty">
                <p>
                  Hiện chưa có phòng công khai nào đang chờ
                  {lobbyFilter !== 'all' ? ` cho ${gameNameFor(lobbyFilter)}` : ''}.
                </p>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() =>
                    handleQuickMatch(lobbyFilter === 'all' ? activeKind : lobbyFilter)
                  }
                >
                  <Lightning size={15} aria-hidden="true" />
                  Mở phòng ghép trận ngay
                </button>
              </div>
            ) : (
              <ul className="online-public-list">
                {visibleLobbyRooms.map((item) => (
                  <li className="online-public-row" key={item.code}>
                    <div className="online-public-info">
                      <span className="pill pill-jade">
                        {gameNameFor(item.kind)}
                        {item.kind === 'go' && item.size ? ` ${item.size}×${item.size}` : ''}
                      </span>
                      <strong>{item.hostName}</strong>
                      <code className="online-public-code">{item.code}</code>
                    </div>
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() => handleJoinLobbyRoom(item.code, item.kind)}
                    >
                      Vào đấu ngay
                      <ArrowRight size={14} aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>

        <div className="container online-lobby">
          <form className="card online-card" onSubmit={handleCreate}>
            <div className="online-card-head">
              <span className="online-icon">
                <UsersThree size={22} weight="duotone" aria-hidden="true" />
              </span>
              <div>
                <h2>Tạo phòng mới</h2>
                <p>
                  {gameKind
                    ? `Bạn cầm ${
                        gameKind === 'go'
                          ? 'Đen'
                          : BOARD_GAME_INFO[gameKind].hostSide
                      } và đi trước.`
                    : 'Chọn một trong chín bàn cờ để bắt đầu.'}
                </p>
              </div>
            </div>
            <fieldset className="field">
              <legend className="field-label">Chọn bàn cờ (9 môn)</legend>
              <div className="online-game-grid">
                {ONLINE_GAME_OPTIONS.map((option) => (
                  <label
                    key={option.kind}
                    className={`online-game-option ${
                      gameKind === option.kind ? 'is-selected' : ''
                    }`}
                  >
                    <input
                      type="radio"
                      name="online-game"
                      value={option.kind}
                      checked={gameKind === option.kind}
                      onChange={() => {
                        setGameKind(option.kind)
                        setLastGame(option.kind)
                      }}
                    />
                    <strong>{option.label}</strong>
                    <small>{option.board}</small>
                    <span>{option.side}</span>
                  </label>
                ))}
              </div>
            </fieldset>
            <label className="field">
              <span>Tên của bạn</span>
              <input
                className="online-input"
                type="text"
                value={nameDraft}
                onChange={(event) => setNameDraft(event.target.value)}
                placeholder="VD: Kỳ thủ"
                maxLength={24}
              />
            </label>
            {gameKind === 'go' ? (
              <fieldset className="field">
                <legend className="field-label">Kích thước bàn cờ</legend>
                <div className="segmented">
                  {[9, 13, 19].map((value) => (
                    <label key={value} className={size === value ? 'is-selected' : ''}>
                      <input
                        type="radio"
                        name="online-size"
                        value={value}
                        checked={size === value}
                        onChange={() => setSize(value as 9 | 13 | 19)}
                      />
                      <span>
                        {value}×{value}
                      </span>
                    </label>
                  ))}
                </div>
              </fieldset>
            ) : gameKind ? (
              <p className="field-hint online-game-note">
                Bàn {BOARD_GAME_INFO[gameKind].board} ·{' '}
                {BOARD_GAME_INFO[gameKind].note}. Chủ phòng cầm{' '}
                {BOARD_GAME_INFO[gameKind].hostSide}.
              </p>
            ) : null}
            <div className="online-room-toggles">
              <label className="online-toggle">
                <input
                  type="checkbox"
                  checked={isPublicRoom}
                  onChange={(ev) => setIsPublicRoom(ev.target.checked)}
                />
                <span>
                  {isPublicRoom ? (
                    <GlobeHemisphereWest size={15} aria-hidden="true" />
                  ) : (
                    <Lock size={15} aria-hidden="true" />
                  )}
                  Phòng công khai (hiện trên sảnh ghép trận)
                </span>
              </label>
              <label className="online-toggle">
                <input
                  type="checkbox"
                  checked={autoStartRoom}
                  onChange={(ev) => setAutoStartRoom(ev.target.checked)}
                />
                <span>Tự động bắt đầu ngay khi đối thủ vào phòng</span>
              </label>
            </div>
            <button type="submit" className="btn btn-primary">
              <GameController size={18} aria-hidden="true" />
              Tạo phòng
            </button>
          </form>

          <form className="card online-card" onSubmit={handleJoin}>
            <div className="online-card-head">
              <span className="online-icon">
                <ArrowRight size={22} weight="duotone" aria-hidden="true" />
              </span>
              <div>
                <h2>Vào phòng bằng mã</h2>
                <p>Nhập mã phòng hoặc dán link bạn bè gửi.</p>
              </div>
            </div>
            <label className="field">
              <span>Mã phòng</span>
              <input
                className="online-input online-code-input"
                type="text"
                value={codeDraft}
                onChange={(event) => setCodeDraft(event.target.value.toUpperCase())}
                placeholder={`VD: ${gameKind ? SAMPLE_CODES[gameKind] : 'V7KQ2M9'}`}
                maxLength={12}
              />
            </label>
            <label className="field">
              <span>Tên của bạn</span>
              <input
                className="online-input"
                type="text"
                value={nameDraft}
                onChange={(event) => setNameDraft(event.target.value)}
                placeholder="VD: Kỳ thủ"
                maxLength={24}
              />
            </label>
            <button type="submit" className="btn btn-primary">
              Vào phòng
            </button>
            <p className="field-hint">
              Hỗ trợ đủ 9 tiền tố: H (Cờ vây), C (Caro), V (Cờ vua), T (Cờ tướng),
              S (Shogi), U (Cờ Úp), O (Othello), D (Cờ Đam), J (Janggi).
            </p>
          </form>

          <aside className="card online-guide">
            <h2>Cách ghép trận &amp; kết bạn</h2>
            <ol>
              <li>
                <strong>Ghép nhanh:</strong> Bấm “Ghép trận” để vào thẳng phòng
                đang chờ hoặc tự mở phòng công khai.
              </li>
              <li>
                <strong>Thách đấu bạn bè:</strong> Thêm bạn bằng mã hoặc link 1
                chạm — bạn đang online sẽ thấy chấm xanh và nhận lời mời trực tiếp.
              </li>
              <li>
                <strong>Tự động bắt đầu:</strong> Khi đối thủ vào phòng ghép
                nhanh, ván cờ tự khởi tranh ngay lập tức.
              </li>
              <li>
                <strong>Tái đấu:</strong> Sau khi kết thúc, cả chủ phòng lẫn khách
                đều có thể yêu cầu tái đấu ngay.
              </li>
            </ol>
          </aside>
        </div>

        <div className="container friends-section">
          <FriendsCard
            displayName={nameDraft.trim() || effectiveName}
            gameKind={activeKind}
            isFriendOnline={social.isFriendOnline}
            onChallengeFriend={handleChallengeFriend}
            onToast={showToast}
          />
        </div>

        {toast && (
          <div className={`toast is-${toast.type}`} role="status" aria-live="polite">
            {toast.type === 'success' ? (
              <CheckCircle size={19} weight="fill" aria-hidden="true" />
            ) : toast.type === 'error' ? (
              <WarningCircle size={19} weight="fill" aria-hidden="true" />
            ) : (
              <Info size={19} weight="fill" aria-hidden="true" />
            )}
            <p>{toast.message}</p>
          </div>
        )}
      </div>
    )
  }

  // Connecting / not found
  if (!room) {
    const displayCode = normalizeRoomCode(code) ?? code
    return (
      <div className="play-page online-page">
        <div className="container online-state">
          <div className="card online-state-card">
            {roomApi.connection === 'error' ? (
              <WarningCircle size={30} weight="duotone" aria-hidden="true" />
            ) : (
              <span className="thinking-dots" aria-hidden="true">
                <span />
                <span />
                <span />
              </span>
            )}
            <h1>Đang kết nối phòng {displayCode}...</h1>
            <p>
              {roomApi.connection === 'reconnecting'
                ? 'Mất kết nối, đang thử lại...'
                : 'Đang tìm phòng trên máy chủ.'}
            </p>
            {roomApi.error && <p className="online-error">{roomApi.error}</p>}
            <div className="online-state-actions">
              <button type="button" className="btn btn-secondary" onClick={roomApi.retry}>
                Thử lại
              </button>
              <a className="btn btn-ghost" href="#/online">
                Về sảnh
              </a>
            </div>
          </div>
        </div>
      </div>
    )
  }

  const myColor: Player = isHost ? BLACK : WHITE
  const showScore = room.game.phase === 'scoring' || (room.game.phase === 'finished' && room.game.result?.reason === 'score')
  const score = computeScore(board, room.size, deadStones, room.game.komi)
  const opponentOnline = roomApi.peerOnline

  const blackActive = room.game.phase === 'playing' && room.game.toPlay === BLACK
  const whiteActive = room.game.phase === 'playing' && room.game.toPlay === WHITE
  const winner = room.game.result?.winner

  const statusText = () => {
    if (!opponentOnline) return 'Đối thủ mất kết nối. Đang chờ...'
    if (room.game.phase === 'scoring') return 'Hai bên đã bỏ lượt — đang đếm điểm.'
    if (room.game.phase === 'finished') return 'Ván đấu đã kết thúc.'
    if (roomApi.pending) return 'Đang gửi nước đi...'
    if (room.game.toPlay === myColor) return 'Lượt của bạn.'
    return isHost ? 'Lượt của khách.' : 'Lượt của chủ phòng.'
  }

  const resultSubtitle = () => {
    if (!room.game.result) return ''
    if (room.game.result.reason === 'resign') {
      const loser = room.game.result.winner === BLACK ? 'Trắng' : 'Đen'
      return `${loser} đã đầu hàng.`
    }
    return `Kết quả sau khi đếm điểm · komi ${scoreText(room.game.komi)}.`
  }

  const canPlay = isHost ? room.game.toPlay === BLACK : room.game.toPlay === WHITE

  const boardDisabled =
    room.status !== 'playing' ||
    roomApi.pending ||
    room.game.phase !== 'playing' ||
    !opponentOnline ||
    !canPlay

  // Waiting room
  if (room.status === 'waiting') {
    return (
      <div className="play-page online-page">
        <div className="container play-hero online-room-hero">
          <div>
            <span className="eyebrow">Phòng {room.code}</span>
            <h1>Đã mở bàn cờ.</h1>
            <p>
              Gửi mã hoặc link cho bạn để vào phòng. Chủ phòng cầm Đen và đi
              trước.
            </p>
          </div>
          <div className="online-code-card">
            <span>Mã phòng</span>
            <strong>{room.code}</strong>
            <div className="online-code-actions">
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => handleCopyCode(room.code)}
              >
                {copied ? 'Đã sao chép' : 'Sao chép mã'}
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => handleShare(room.code)}
              >
                <ShareNetwork size={16} aria-hidden="true" />
                Chia sẻ link
              </button>
            </div>
          </div>
        </div>

        <div className="container online-waiting-grid">
          <section className="card online-seat is-black">
            <span className="stone stone-black" aria-hidden="true" />
            <div>
              <span className="online-seat-label">Đen · đi trước</span>
              <h2>
                {room.hostName}
                {isHost && <span className="online-you">Bạn</span>}
              </h2>
              <p>{opponentOnline || isHost ? 'đang trực tuyến' : 'mất kết nối'}</p>
            </div>
          </section>
          <section className="card online-seat is-white">
            <span className="stone stone-white" aria-hidden="true" />
            <div>
              <span className="online-seat-label">Trắng · đi sau</span>
              {room.guestId ? (
                <>
                  <h2>
                    {room.guestName ?? 'Khách'}
                    {!isHost && <span className="online-you">Bạn</span>}
                  </h2>
                  <p>{room.guestOnline ? 'đang trực tuyến' : 'mất kết nối'}</p>
                </>
              ) : (
                <>
                  <h2>Đang chờ người chơi...</h2>
                  <p>Gửi mã phòng để mời bạn.</p>
                </>
              )}
            </div>
          </section>
        </div>

        <div className="container online-waiting-actions">
          {isHost ? (
            <>
              <button
                type="button"
                className="btn btn-primary"
                onClick={roomApi.startGame}
                disabled={!room.guestOnline}
              >
                <GameController size={18} aria-hidden="true" />
                Bắt đầu ván
              </button>
              <button
                type="button"
                className="btn btn-ghost danger-text"
                onClick={() => setConfirmClose(true)}
              >
                Đóng phòng
              </button>
            </>
          ) : (
            <>
              <p className="online-waiting-note">Chờ chủ phòng bắt đầu ván.</p>
              <button type="button" className="btn btn-ghost" onClick={handleLeave}>
                Rời phòng
              </button>
            </>
          )}
        </div>

        <div className="container friends-section">
          <FriendsCard
            roomCode={room.code}
            displayName={effectiveName}
            gameKind="go"
            isFriendOnline={social.isFriendOnline}
            onSendDirectInvite={(friend) =>
              social.sendDirectInvite(friend.code, room.code, 'go')
            }
            onToast={showToast}
          />
        </div>

        {confirmClose && (
          <dialog
            className="modal"
            open
            aria-labelledby="close-room-title"
            onClick={(event) => {
              if (event.target === event.currentTarget) setConfirmClose(false)
            }}
          >
            <div className="modal-inner">
              <h2 id="close-room-title">Đóng phòng?</h2>
              <p>Khách sẽ mất kết nối và ván đấu kết thúc.</p>
              <div className="modal-actions">
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => setConfirmClose(false)}
                >
                  Hủy
                </button>
                <button
                  type="button"
                  className="btn btn-danger"
                  onClick={handleConfirmClose}
                >
                  Đóng phòng
                </button>
              </div>
            </div>
          </dialog>
        )}

        {toast && (
          <div className={`toast is-${toast.type}`} role="status" aria-live="polite">
            {toast.type === 'success' ? (
              <CheckCircle size={19} weight="fill" aria-hidden="true" />
            ) : toast.type === 'error' ? (
              <WarningCircle size={19} weight="fill" aria-hidden="true" />
            ) : (
              <Info size={19} weight="fill" aria-hidden="true" />
            )}
            <p>{toast.message}</p>
          </div>
        )}
      </div>
    )
  }

  return (
    <div className="play-page online-page">
      <div className="container play-hero online-room-hero">
        <div>
          <span className="eyebrow">Phòng {room.code}</span>
          <h1>Chơi online.</h1>
          <p>
            {isHost ? 'Bạn cầm Đen và đi trước.' : 'Bạn cầm Trắng và đi sau.'}{' '}
            {opponentOnline ? 'Đối thủ đang trực tuyến.' : 'Đối thủ mất kết nối.'}
          </p>
        </div>
        <div className="play-hero-actions">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => handleCopyCode(room.code)}
          >
            {copied ? 'Đã sao chép' : 'Sao chép mã'}
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => handleShare(room.code)}
          >
            <ShareNetwork size={16} aria-hidden="true" />
            Chia sẻ
          </button>
          <button
            type="button"
            className="btn btn-ghost danger-text"
            onClick={isHost ? () => setConfirmClose(true) : handleLeave}
          >
            {isHost ? 'Đóng phòng' : 'Rời phòng'}
          </button>
        </div>
      </div>

      <div className="container play-layout">
        <section className="play-board-panel" aria-label="Bàn cờ ván đấu">
          <div className="play-board-top">
            <div className="play-pills">
              <span className="pill">Phòng {room.code}</span>
              <span className="pill">
                Bàn {room.size}×{room.size}
              </span>
              <span className="pill">
                <span
                  className={`turn-dot ${room.game.toPlay === BLACK ? 'is-black' : 'is-white'}`}
                  aria-hidden="true"
                />
                Lượt {room.game.toPlay === BLACK ? 'Đen' : 'Trắng'}
              </span>
              {room.game.phase === 'scoring' && (
                <span className="pill pill-accent">Đang đếm điểm</span>
              )}
              {room.game.phase === 'finished' && (
                <span className="pill pill-jade">Đã kết thúc</span>
              )}
              {roomApi.pending && <span className="pill pill-accent">Đang gửi...</span>}
            </div>
            <div className="play-board-actions">
              <button
                type="button"
                className="icon-btn"
                onClick={() => setSound(!sound)}
                aria-pressed={sound}
                aria-label={sound ? 'Tắt âm thanh' : 'Bật âm thanh'}
                title={sound ? 'Tắt âm thanh' : 'Bật âm thanh'}
              >
                {sound ? (
                  <SpeakerHigh size={18} aria-hidden="true" />
                ) : (
                  <SpeakerSlash size={18} aria-hidden="true" />
                )}
              </button>
            </div>
          </div>

          {room.game.phase === 'scoring' && (
            <div className="scoring-banner" role="status">
              <div className="scoring-copy">
                <span className="scoring-label">Đếm điểm</span>
                <p>
                  Nhấn vào một quân để đánh dấu cả nhóm là quân chết. Khi đã đồng
                  ý, chốt kết quả.
                </p>
                {deadStones.size > 0 && (
                  <span className="scoring-dead-count">
                    Đã đánh dấu {deadStones.size} quân chết
                  </span>
                )}
              </div>
              <div className="scoring-actions">
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={roomApi.finishScoring}
                  disabled={!opponentOnline}
                >
                  Chốt kết quả
                </button>
              </div>
            </div>
          )}

          <Board
            size={room.game.size}
            board={board}
            toPlay={room.game.toPlay}
            lastMove={room.game.lastMove}
            ko={room.game.ko}
            deadStones={deadStones}
            scoring={showScore}
            disabled={boardDisabled}
            isLegal={(index) =>
              simulateMove(board, room.game.size, room.game.toPlay, index, room.game.ko).legal
            }
            onPlay={roomApi.play}
            onToggleDead={room.game.phase === 'scoring' ? roomApi.toggleDead : undefined}
          />

          <div className="play-board-foot">
            <span>
              Mã phòng {room.code} · {room.size}×{room.size}
            </span>
            <span className="board-shortcuts">
              <kbd>←↑→↓</kbd> di chuyển · <kbd>Enter</kbd> đặt quân ·{' '}
              <kbd>P</kbd> bỏ lượt
            </span>
          </div>
        </section>

        <aside className="play-sidebar" aria-label="Thông tin ván đấu">
          <section className="player-panel card" aria-label="Người chơi">
            <div
              className={`player-row ${blackActive ? 'is-active' : ''} ${
                winner === BLACK ? 'is-winner' : ''
              }`}
            >
              <span className="stone stone-black" aria-hidden="true" />
              <div className="player-info">
                <div className="player-name">
                  {room.hostName}
                  <span>{isHost ? 'Bạn' : 'Chủ phòng'}</span>
                </div>
                <div className="player-meta">
                  Đen · Bắt được {room.game.captures[0]} quân
                </div>
              </div>
              {blackActive && <span className="turn-badge">Lượt</span>}
              {winner === BLACK && <Trophy size={18} weight="fill" aria-label="Thắng" />}
            </div>
            <div
              className={`player-row ${whiteActive ? 'is-active' : ''} ${
                winner === WHITE ? 'is-winner' : ''
              }`}
            >
              <span className="stone stone-white" aria-hidden="true" />
              <div className="player-info">
                <div className="player-name">
                  {room.guestName ?? 'Khách'}
                  <span>{isHost ? 'Khách' : 'Bạn'}</span>
                </div>
                <div className="player-meta">
                  Trắng · Bắt được {room.game.captures[1]} quân · komi{' '}
                  {scoreText(room.game.komi)}
                </div>
              </div>
              {whiteActive && <span className="turn-badge">Lượt</span>}
              {winner === WHITE && <Trophy size={18} weight="fill" aria-label="Thắng" />}
            </div>
            {(() => {
              const oppCode = isHost ? room.guestFriendCode : room.hostFriendCode
              const oppName = isHost ? room.guestName : room.hostName
              if (!oppCode || !oppName || hasFriend(oppCode)) return null
              return (
                <button
                  type="button"
                  className="btn btn-secondary btn-sm online-add-opp-btn"
                  onClick={() => {
                    const res = addFriend(oppName, oppCode)
                    if (res.ok) showToast(`Đã kết bạn với ${res.friend.name}!`, 'success')
                  }}
                >
                  <UserPlus size={15} aria-hidden="true" />
                  Kết bạn với {oppName}
                </button>
              )
            })()}
          </section>

          <section className="play-status card" aria-label="Điều khiển ván đấu">
            <div className="status-line">
              <span
                className={`status-dot ${room.game.phase === 'playing' && opponentOnline ? 'is-live' : 'is-idle'}`}
                aria-hidden="true"
              />
              <p>{statusText()}</p>
            </div>

            {!opponentOnline && (
              <p className="online-opponent-offline">
                Đợi đối thủ kết nối lại. Nước đi tạm khóa.
              </p>
            )}

            {confirmResign && (
              <div className="resign-confirm" role="alert">
                <p>Đầu hàng sẽ kết thúc ván ngay. Chắc chắn chứ?</p>
                <div className="resign-actions">
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => setConfirmResign(false)}
                  >
                    Hủy
                  </button>
                  <button
                    type="button"
                    className="btn btn-danger btn-sm"
                    onClick={() => {
                      setConfirmResign(false)
                      roomApi.resign()
                    }}
                  >
                    Đầu hàng
                  </button>
                </div>
              </div>
            )}

            <div className="control-grid">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={roomApi.pass}
                disabled={
                  room.status !== 'playing' ||
                  room.game.phase !== 'playing' ||
                  roomApi.pending ||
                  !opponentOnline ||
                  !canPlay
                }
              >
                <HandPointing size={17} aria-hidden="true" />
                Bỏ lượt
                <kbd>P</kbd>
              </button>
              <button
                type="button"
                className="btn btn-ghost danger-text"
                onClick={() => setConfirmResign(true)}
                disabled={
                  room.status !== 'playing' ||
                  room.game.phase !== 'playing' ||
                  roomApi.pending ||
                  !opponentOnline ||
                  !canPlay
                }
              >
                <Flag size={16} aria-hidden="true" />
                Đầu hàng
              </button>
            </div>
          </section>

          {showScore && (
            <section className="score-panel card" aria-labelledby="score-title">
              <div className="panel-heading">
                <span id="score-title">
                  {room.game.phase === 'finished' ? 'Kết quả' : 'Điểm tạm tính'}
                </span>
                <span className="pill pill-accent">
                  {room.game.phase === 'finished' ? 'Chung cuộc' : 'Đang đếm'}
                </span>
              </div>
              <table className="score-table">
                <caption className="sr-only">Bảng điểm của Đen và Trắng</caption>
                <thead>
                  <tr>
                    <th scope="col">Hạng mục</th>
                    <th scope="col" className={score.winner === BLACK ? 'is-winner' : ''}>
                      Đen
                    </th>
                    <th scope="col" className={score.winner === WHITE ? 'is-winner' : ''}>
                      Trắng
                    </th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <th scope="row">Quân trên bàn</th>
                    <td>{score.blackStones}</td>
                    <td>{score.whiteStones}</td>
                  </tr>
                  <tr>
                    <th scope="row">Lãnh thổ</th>
                    <td>{score.blackTerritory}</td>
                    <td>{score.whiteTerritory}</td>
                  </tr>
                  <tr>
                    <th scope="row">Komi</th>
                    <td>—</td>
                    <td>{scoreText(score.komi)}</td>
                  </tr>
                  <tr className="score-total">
                    <th scope="row">Tổng</th>
                    <td>{scoreText(score.blackScore)}</td>
                    <td>{scoreText(score.whiteScore)}</td>
                  </tr>
                </tbody>
              </table>
              <p className="score-note">
                {room.game.phase === 'scoring'
                  ? 'Điểm sẽ thay đổi khi bạn đánh dấu thêm quân chết.'
                  : score.winner === 'draw'
                    ? 'Hòa sau khi đếm điểm.'
                    : `${resultLabel(score.winner)} với cách biệt ${scoreText(score.margin)} điểm.`}
              </p>
            </section>
          )}

          {room.game.phase === 'finished' && room.game.result && (
            <section className="result-summary card" aria-label="Kết quả ván đấu">
              <div className="result-summary-icon">
                <Trophy size={22} weight="duotone" aria-hidden="true" />
              </div>
              <div className="result-summary-text">
                <h2>{resultLabel(room.game.result.winner)}</h2>
                <p>{resultSubtitle()}</p>
              </div>
              <div className="modal-actions">
                {isHost && (
                  <button type="button" className="btn btn-primary btn-sm" onClick={roomApi.rematch}>
                    Tái đấu
                  </button>
                )}
                <button type="button" className="btn btn-secondary btn-sm" onClick={handleLeave}>
                  Rời phòng
                </button>
              </div>
            </section>
          )}

          <section className="history-panel card" aria-labelledby="history-title">
            <div className="panel-heading">
              <span id="history-title">Diễn biến</span>
              <span>{room.game.moveNumber} nước</span>
            </div>
            {room.game.history.length === 0 ? (
              <p className="history-empty">Đen đi trước. Hãy đặt quân đầu tiên.</p>
            ) : (
              <ol className="history-list">
                {[...room.game.history]
                  .reverse()
                  .slice(0, 24)
                  .map((move) => (
                    <li key={move.n}>
                      <span className="history-number">{move.n}</span>
                      <span
                        className={`history-stone ${move.c === BLACK ? 'is-black' : 'is-white'}`}
                        aria-hidden="true"
                      />
                      <span className="history-move">
                        {move.p ? 'Bỏ lượt' : pointLabel(room.game.size, move.i ?? -1)}
                      </span>
                      {move.k > 0 && <span className="history-capture">+{move.k}</span>}
                    </li>
                  ))}
              </ol>
            )}
          </section>

          <section className="settings-summary card" aria-label="Thông tin phòng">
            <div>
              <span className="settings-label">Phòng</span>
              <p>
                Mã {room.code} · Bàn {room.size}×{room.size} ·{' '}
                {isHost ? 'Bạn là chủ phòng' : 'Bạn là khách'}
              </p>
            </div>
            <div className="online-room-meta">
              <span
                className={`status-dot ${opponentOnline ? 'is-live' : 'is-idle'}`}
                aria-hidden="true"
              />
              <span>{opponentOnline ? 'Đối thủ trực tuyến' : 'Đối thủ mất kết nối'}</span>
            </div>
          </section>

          <div className="play-tip">
            <Info size={19} weight="duotone" aria-hidden="true" />
            <p>
              <strong>Mẹo:</strong> Gửi link mời thay vì chỉ gửi mã để bạn bè vào
              phòng nhanh hơn.
            </p>
          </div>
        </aside>
      </div>

      {confirmClose && (
        <dialog
          className="modal"
          open
          aria-labelledby="close-room-title"
          onClick={(event) => {
            if (event.target === event.currentTarget) setConfirmClose(false)
          }}
        >
          <div className="modal-inner">
            <h2 id="close-room-title">Đóng phòng?</h2>
            <p>Khách sẽ mất kết nối và ván đấu kết thúc.</p>
            <div className="modal-actions">
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => setConfirmClose(false)}
              >
                Hủy
              </button>
              <button
                type="button"
                className="btn btn-danger"
                onClick={handleConfirmClose}
              >
                Đóng phòng
              </button>
            </div>
          </div>
        </dialog>
      )}

      {room.game.phase === 'finished' && room.game.result && (
        <dialog
          ref={resultDialogRef}
          className="modal result-modal"
          aria-labelledby="result-title"
          onClick={(event) => {
            if (event.target === event.currentTarget) resultDialogRef.current?.close()
          }}
        >
          <div className="modal-inner">
            <div className="result-hero">
              <span className="result-icon">
                <Trophy size={30} weight="duotone" aria-hidden="true" />
              </span>
              <span className="eyebrow">Kết thúc ván</span>
              <h2 id="result-title">{resultLabel(room.game.result.winner)}</h2>
              <p>{resultSubtitle()}</p>
            </div>
            {room.game.result.reason === 'score' &&
              room.game.result.blackScore !== null &&
              room.game.result.whiteScore !== null && (
                <div className="result-scores">
                  <div>
                    <span>Đen</span>
                    <strong>{scoreText(room.game.result.blackScore)}</strong>
                  </div>
                  <div>
                    <span>Trắng</span>
                    <strong>{scoreText(room.game.result.whiteScore)}</strong>
                  </div>
                </div>
              )}
            <div className="modal-actions">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => resultDialogRef.current?.close()}
              >
                Xem bàn cờ
              </button>
              {isHost ? (
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => {
                    resultDialogRef.current?.close()
                    roomApi.rematch()
                  }}
                >
                  Tái đấu
                </button>
              ) : (
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => {
                    resultDialogRef.current?.close()
                    roomApi.requestRematch()
                  }}
                >
                  Xin tái đấu
                </button>
              )}
            </div>
          </div>
        </dialog>
      )}

      {toast && (
        <div
          className={`toast is-${toast.type}`}
          role="status"
          aria-live="polite"
        >
          {toast.type === 'success' ? (
            <CheckCircle size={19} weight="fill" aria-hidden="true" />
          ) : toast.type === 'error' ? (
            <WarningCircle size={19} weight="fill" aria-hidden="true" />
          ) : (
            <Info size={19} weight="fill" aria-hidden="true" />
          )}
          <p>{toast.message}</p>
        </div>
      )}
    </div>
  )
}

