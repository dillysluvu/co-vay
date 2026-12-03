import { useEffect, useMemo, useRef, useState } from 'react'
import {
  CheckCircle,
  FastForward,
  Flag,
  GameController,
  Info,
  ShareNetwork,
  SpeakerHigh,
  SpeakerSlash,
  Trophy,
  UserPlus,
  WarningCircle,
} from '@phosphor-icons/react'
import { Chess, type PieceSymbol, type Square } from 'chess.js'
import { CaroBoard } from '../components/CaroBoard'
import { CheckersBoard } from '../components/CheckersBoard'
import { ChessBoard, type ChessPremove } from '../components/ChessBoard'
import { ChessPiece } from '../components/ChessPiece'
import { CoUpBoard } from '../components/CoUpBoard'
import { FriendsCard } from '../components/FriendsCard'
import { JanggiBoard } from '../components/JanggiBoard'
import { OthelloBoard } from '../components/OthelloBoard'
import { ShogiBoard } from '../components/ShogiBoard'
import { ShogiPiece } from '../components/ShogiPiece'
import { XiangqiBoard } from '../components/XiangqiBoard'
import { useBoardRoom, type BoardRoomSignal } from '../hooks/useBoardRoom'
import { useSocialNetwork } from '../hooks/useSocialNetwork'
import { addFriend, hasFriend, useFriends } from '../lib/friends'
import { isCoUpInCheck } from '../lib/coup'
import { isJanggiInCheck } from '../lib/janggi'
import { OTHELLO_BLACK, countDiscs } from '../lib/othello'
import {
  BLACK,
  WHITE,
  pointName as caroPointName,
} from '../lib/caro'
import {
  SHOGI_BASE_NAMES,
  SHOGI_HAND_TYPES,
  handCount,
  isInCheck as shogiInCheck,
  movesFrom,
  type ShogiColor,
  type ShogiHandType,
  type ShogiMove,
} from '../lib/shogi'
import {
  BOARD_GAME_INFO,
  actorForColor,
  boardFinished,
  boardKindForCode,
  boardResultText,
  turnActor,
  type BoardAction,
  type BoardKind,
  type BoardSnapshot,
} from '../lib/onlineBoard'
import { normalizeRoomCode, onlineLink } from '../lib/online'
import { navigate } from '../lib/router'
import { isInCheck as xqInCheck } from '../lib/xiangqi'
import {
  playCaptureSound,
  playInvalidSound,
  playStoneSound,
  playSuccessSound,
  setSoundEnabled,
} from '../lib/sound'
import { readString, writeString } from '../lib/storage'

type ToastType = 'info' | 'success' | 'error'
interface Toast {
  message: string
  type: ToastType
}

interface ChessPromotion {
  from: Square
  to: Square
}

interface ShogiPromotion {
  from: number
  to: number
  options: ShogiMove[]
}

const PROMOTION_PIECES: Array<Exclude<PieceSymbol, 'p' | 'k'>> = [
  'q',
  'r',
  'b',
  'n',
]

const PROMOTION_NAMES: Record<string, string> = {
  q: 'Hậu',
  r: 'Xe',
  b: 'Tượng',
  n: 'Mã',
}

function turnName(state: BoardSnapshot): string {
  if (state.kind === 'caro') return state.turn === BLACK ? 'Đen' : 'Trắng'
  if (state.kind === 'chess') return state.turn === 'w' ? 'Trắng' : 'Đen'
  if (state.kind === 'xiangqi' || state.kind === 'coup') {
    return state.turn === 'r' ? 'Đỏ' : 'Đen'
  }
  if (state.kind === 'othello') {
    return state.turn === OTHELLO_BLACK ? 'Đen' : 'Trắng'
  }
  if (state.kind === 'checkers') return state.turn === 'r' ? 'Đỏ' : 'Trắng'
  if (state.kind === 'janggi') return state.turn === 'c' ? 'Cho (Xanh)' : 'Han (Đỏ)'
  return state.position.turn === 'b' ? 'Đen' : 'Trắng'
}

function resultActor(state: BoardSnapshot): 'host' | 'guest' | null {
  if (state.kind === 'caro') {
    if (state.winner === BLACK) return 'host'
    if (state.winner === WHITE) return 'guest'
    return null
  }
  if (!state.result || state.result.winner === 'draw') return null
  return actorForColor(state.kind, state.result.winner as never)
}

export function BoardOnline({ code }: { code: string }) {
  const normalized = normalizeRoomCode(code)
  const kind: BoardKind | null = normalized
    ? boardKindForCode(normalized)
    : null
  const info = kind ? BOARD_GAME_INFO[kind] : null

  const [name, setName] = useState(() => readString('covy.online.name.v1', ''))
  const [nameDraft, setNameDraft] = useState(() =>
    readString('covy.online.name.v1', ''),
  )
  const [toast, setToast] = useState<Toast | null>(null)
  const [copied, setCopied] = useState(false)
  const [confirmResign, setConfirmResign] = useState(false)
  const [confirmClose, setConfirmClose] = useState(false)
  const [sound, setSound] = useState(
    () => readString('covy.sound.v1', 'true') === 'true',
  )
  const [chessPromotion, setChessPromotion] =
    useState<ChessPromotion | null>(null)
  const [chessPremove, setChessPremove] = useState<ChessPremove | null>(null)
  const [shogiPromotion, setShogiPromotion] =
    useState<ShogiPromotion | null>(null)
  const [dropType, setDropType] = useState<ShogiHandType | null>(null)
  const previousRoomRef = useRef<{
    seq: number
    state: BoardSnapshot
  } | null>(null)

  const effectiveName = name.trim()
  const { friends } = useFriends()
  const roomApi = useBoardRoom(
    normalized && effectiveName ? normalized : null,
    effectiveName,
  )
  const social = useSocialNetwork({
    enabled: Boolean(normalized && effectiveName && kind),
    displayName: effectiveName || 'Kỳ thủ',
    friends,
    activeRoomCode: normalized,
    activeGameKind: kind,
    subscribeLobby: false,
  })

  useEffect(() => {
    setSoundEnabled(sound)
    writeString('covy.sound.v1', String(sound))
  }, [sound])

  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => setToast(null), 3200)
    return () => window.clearTimeout(timer)
  }, [toast])

  useEffect(() => {
    if (!roomApi.signal) return
    const signal: BoardRoomSignal = roomApi.signal
    if (signal.type === 'error' || signal.type === 'full') {
      setToast({
        message: signal.message ?? 'Có lỗi xảy ra.',
        type: 'error',
      })
      playInvalidSound()
    } else if (signal.type === 'joined') {
      setToast({ message: signal.message ?? 'Đã vào phòng.', type: 'success' })
      playSuccessSound()
    } else if (signal.type === 'rematch-request') {
      setToast({
        message: signal.message ?? 'Đối thủ muốn tái đấu! Bấm “Ván mới” để bắt đầu.',
        type: 'info',
      })
      playSuccessSound()
    } else {
      setToast({ message: signal.message ?? 'Thông tin.', type: 'info' })
    }
  }, [roomApi.signal])

  useEffect(() => {
    if (!roomApi.error) return
    setToast({ message: roomApi.error, type: 'error' })
    playInvalidSound()
  }, [roomApi.error])

  useEffect(() => {
    if (!roomApi.notice) return
    setToast({ message: roomApi.notice, type: 'info' })
  }, [roomApi.notice])

  const room = roomApi.room
  const state = room?.state ?? null
  const isHost = roomApi.role === 'host'

  const chessFen = state?.kind === 'chess' ? state.fen : null
  const chessGame = useMemo(
    () => (chessFen ? new Chess(chessFen) : null),
    [chessFen],
  )
  const caroBoard = useMemo(
    () =>
      state?.kind === 'caro'
        ? Uint8Array.from(state.board)
        : new Uint8Array(0),
    [state],
  )
  const othelloBoard = useMemo(
    () =>
      state?.kind === 'othello'
        ? Int8Array.from(state.board)
        : new Int8Array(0),
    [state],
  )

  useEffect(() => {
    setChessPromotion(null)
    setShogiPromotion(null)
    setDropType(null)
  }, [room?.seq])

  useEffect(() => {
    const current = room ? { seq: room.seq, state: room.state } : null
    const previous = previousRoomRef.current
    if (previous && current && current.seq > previous.seq) {
      const before = previous.state
      const after = current.state
      if (after.history.length > before.history.length) {
        const captured =
          after.kind === 'chess'
            ? (after.history.at(-1)?.san.includes('x') ?? false)
            : after.kind === 'caro'
              ? false
              : (after.history.at(-1)?.captured ?? false)
        if (captured) playCaptureSound()
        else playStoneSound()

        if (!boardFinished(after)) {
          const checked =
            after.kind === 'chess'
              ? new Chess(after.fen).isCheck()
              : after.kind === 'xiangqi'
                ? xqInCheck(after.board, after.turn)
                : after.kind === 'coup'
                  ? isCoUpInCheck(after.board, after.turn)
                  : after.kind === 'janggi'
                    ? isJanggiInCheck(after.board, after.turn)
                    : after.kind === 'shogi'
                      ? shogiInCheck(after.position, after.position.turn)
                      : false
          if (checked) setToast({ message: 'Chiếu tướng!', type: 'error' })
        }
      }
      if (!boardFinished(before) && boardFinished(after)) {
        playSuccessSound()
      }
    }
    previousRoomRef.current = current
  }, [room])

  const peerOnline = roomApi.peerOnline
  const finished = state ? boardFinished(state) : false
  const actor = state ? turnActor(state) : null
  const myTurn = isHost ? actor === 'host' : actor === 'guest'
  const canAct =
    Boolean(room && state) &&
    room!.status === 'playing' &&
    !finished &&
    myTurn &&
    peerOnline &&
    !roomApi.pending

  const winner = state ? resultActor(state) : null
  const result = state ? boardResultText(state) : null

  useEffect(() => {
    if (finished && chessPremove) setChessPremove(null)
  }, [finished, chessPremove])

  useEffect(() => {
    if (!chessPremove || !canAct || !state || state.kind !== 'chess' || !chessGame) {
      return
    }
    const queued = chessPremove
    setChessPremove(null)

    const probe = new Chess(chessGame.fen())
    const piece = probe.get(queued.from)
    const isPromo =
      piece?.type === 'p' && (queued.to[1] === '8' || queued.to[1] === '1')
    try {
      probe.move(
        isPromo
          ? { from: queued.from, to: queued.to, promotion: 'q' }
          : { from: queued.from, to: queued.to },
      )
      roomApi.play({
        kind: 'chess-move',
        from: queued.from,
        to: queued.to,
        promotion: isPromo ? 'q' : undefined,
      })
    } catch {
      // Premove không còn hợp lệ sau nước của đối thủ
    }
  }, [chessPremove, canAct, state, chessGame, roomApi])

  function showToast(message: string, type: ToastType = 'info') {
    setToast({ message, type })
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
        await navigator.share({
          title: 'Kỳ Đạo online',
          text: `Mã phòng ${value} · ${info?.label ?? 'Kỳ Đạo'}`,
          url,
        })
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
    roomApi.leave()
    navigate('#/online')
  }

  function handleConfirmClose() {
    setConfirmClose(false)
    roomApi.closeRoom()
    navigate('#/online')
  }

  function handleChessMove(from: Square, to: Square) {
    if (!state || state.kind !== 'chess' || !chessGame) return
    const piece = chessGame.get(from)
    if (piece?.type === 'p' && (to[1] === '8' || to[1] === '1')) {
      setChessPromotion({ from, to })
      return
    }
    roomApi.play({ kind: 'chess-move', from, to })
  }

  function chooseChessPromotion(piece: Exclude<PieceSymbol, 'p' | 'k'>) {
    if (!chessPromotion) return
    roomApi.play({
      kind: 'chess-move',
      from: chessPromotion.from,
      to: chessPromotion.to,
      promotion: piece,
    })
    setChessPromotion(null)
  }

  function handleShogiMove(from: number, to: number) {
    if (!state || state.kind !== 'shogi') return
    const options = movesFrom(state.position, from).filter(
      (move) => move.drop === null && move.to === to,
    )
    if (options.length === 0) return
    const canPromote = options.some((move) => move.promote)
    const canStay = options.some((move) => !move.promote)
    if (canPromote && canStay) {
      setShogiPromotion({ from, to, options })
      return
    }
    roomApi.play({
      kind: 'shogi-move',
      from,
      to,
      promote: options[0].promote,
    })
  }

  function chooseShogiPromotion(promote: boolean) {
    if (!shogiPromotion) return
    roomApi.play({
      kind: 'shogi-move',
      from: shogiPromotion.from,
      to: shogiPromotion.to,
      promote,
    })
    setShogiPromotion(null)
  }

  function handleShogiDrop(type: ShogiHandType, to: number) {
    roomApi.play({ kind: 'shogi-drop', piece: type, to })
    setDropType(null)
  }

  function playAction(action: BoardAction) {
    if (!canAct) return
    roomApi.play(action)
  }

  if (!normalized || !kind || !info) {
    return (
      <div className="play-page online-page">
        <div className="container online-state">
          <div className="card online-state-card">
            <WarningCircle size={30} weight="duotone" aria-hidden="true" />
            <h1>Mã phòng không hợp lệ.</h1>
            <p>Mã phòng phải gồm 7 ký tự, bắt đầu bằng C, V, T hoặc S.</p>
            <div className="online-state-actions">
              <a className="btn btn-primary" href="#/online">
                Về sảnh online
              </a>
            </div>
          </div>
        </div>
      </div>
    )
  }

  if (!effectiveName) {
    return (
      <div className="play-page online-page">
        <div className="container online-state">
          <form className="card online-gate-card" onSubmit={handleJoinGate}>
            <span className="eyebrow">
              Phòng {normalized} · {info.label}
            </span>
            <h1>Vào bàn cờ</h1>
            <p>Nhập tên hiển thị để vào phòng {info.label.toLowerCase()}.</p>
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

  if (!room) {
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
            <h1>
              Đang kết nối phòng {normalized}...
            </h1>
            <p>
              {roomApi.connection === 'reconnecting'
                ? 'Mất kết nối, đang thử lại...'
                : `Đang tìm bàn ${info.label.toLowerCase()} trên máy chủ.`}
            </p>
            {roomApi.error && <p className="online-error">{roomApi.error}</p>}
            <div className="online-state-actions">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={roomApi.retry}
              >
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

  const toastView = toast && (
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
  )

  if (room.status === 'waiting') {
    return (
      <div className="play-page online-page">
        <div className="container play-hero online-room-hero">
          <div>
            <span className="eyebrow">
              Phòng {room.code} · {info.label}
            </span>
            <h1>Đã mở bàn cờ.</h1>
            <p>
              Gửi mã hoặc link cho bạn để vào phòng. {info.hostSide} đi trước.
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
            <span className="online-seat-mark" aria-hidden="true">
              {info.label.charAt(0)}
            </span>
            <div>
              <span className="online-seat-label">
                {info.hostSide} · đi trước
              </span>
              <h2>
                {room.hostName}
                {isHost && <span className="online-you">Bạn</span>}
              </h2>
              <p>đang trực tuyến</p>
            </div>
          </section>
          <section className="card online-seat is-white">
            <span className="online-seat-mark" aria-hidden="true">
              {info.label.charAt(0)}
            </span>
            <div>
              <span className="online-seat-label">{info.guestSide} · đi sau</span>
              {room.guestId ? (
                <>
                  <h2>
                    {room.guestName ?? 'Khách'}
                    {!isHost && <span className="online-you">Bạn</span>}
                  </h2>
                  <p>
                    {room.guestOnline ? 'đang trực tuyến' : 'mất kết nối'}
                  </p>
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
                disabled={!room.guestOnline && !peerOnline}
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
              <p className="online-waiting-note">
                Chờ chủ phòng bắt đầu ván.
              </p>
              <button
                type="button"
                className="btn btn-ghost"
                onClick={handleLeave}
              >
                Rời phòng
              </button>
            </>
          )}
        </div>

        <div className="container friends-section">
          <FriendsCard
            roomCode={room.code}
            displayName={effectiveName}
            gameKind={kind}
            isFriendOnline={social.isFriendOnline}
            onSendDirectInvite={(friend) =>
              kind ? social.sendDirectInvite(friend.code, room.code, kind) : false
            }
            onToast={showToast}
          />
        </div>

        {confirmClose && (
          <dialog
            className="modal"
            open
            aria-labelledby="board-close-title"
            onClick={(event) => {
              if (event.target === event.currentTarget) setConfirmClose(false)
            }}
          >
            <div className="modal-inner">
              <h2 id="board-close-title">Đóng phòng?</h2>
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

        {toastView}
      </div>
    )
  }

  if (!state) {
    return null
  }

  const activeActor = room.status === 'playing' && !finished ? turnActor(state) : null
  const hostActive = activeActor === 'host'
  const guestActive = activeActor === 'guest'

  function handRow(color: ShogiColor) {
    if (!state || state.kind !== 'shogi') return null
    const ownHand = color === (isHost ? 'b' : 'w')
    const canDrop = ownHand && canAct
    const pieces = SHOGI_HAND_TYPES.filter(
      (type) => handCount(state.position, color, type) > 0,
    )
    return (
      <div className={`shogi-hand-row is-${color}`} key={color}>
        <span className="shogi-hand-side">
          {color === 'b' ? 'Đen' : 'Trắng'}
          <small>{isHost === (color === 'b') ? 'Bạn' : 'Đối thủ'}</small>
        </span>
        <div className="shogi-hand-pieces">
          {pieces.length === 0 ? (
            <span className="shogi-hand-empty">—</span>
          ) : (
            pieces.map((type) => (
              <button
                key={type}
                type="button"
                className={`shogi-hand-button ${
                  dropType === type ? 'is-active' : ''
                }`}
                disabled={!canDrop}
                aria-pressed={dropType === type}
                title={`${SHOGI_BASE_NAMES[type]} ×${handCount(
                  state.position,
                  color,
                  type,
                )}`}
                onClick={() =>
                  setDropType((current) => (current === type ? null : type))
                }
              >
                <span className="shogi-hand-symbol" aria-hidden="true">
                  <ShogiPiece piece={{ color, type }} compact />
                </span>
                <span className="shogi-hand-count">
                  {handCount(state.position, color, type)}
                </span>
              </button>
            ))
          )}
        </div>
      </div>
    )
  }

  function renderBoard() {
    if (!state) return null
    if (state.kind === 'caro') {
      return (
        <CaroBoard
          board={caroBoard}
          onPlay={(index) => playAction({ kind: 'place', index })}
          disabled={!canAct}
          lastMove={
            state.history.length > 0
              ? state.history[state.history.length - 1].index
              : null
          }
          winLine={state.line}
        />
      )
    }
    if (state.kind === 'chess') {
      if (!chessGame) return null
      return (
        <ChessBoard
          game={chessGame}
          onMove={handleChessMove}
          disabled={!canAct}
          orientation={isHost ? 'w' : 'b'}
          lastMove={state.lastMove as { from: Square; to: Square } | null}
          playerColor={
            !finished && room?.status === 'playing'
              ? isHost
                ? 'w'
                : 'b'
              : null
          }
          premove={chessPremove}
          onPremove={setChessPremove}
        />
      )
    }
    if (state.kind === 'xiangqi') {
      return (
        <XiangqiBoard
          board={state.board}
          sideToMove={state.turn}
          onMove={(from, to) => playAction({ kind: 'xq-move', from, to })}
          disabled={!canAct}
          flipped={!isHost}
          lastMove={state.lastMove}
        />
      )
    }
    if (state.kind === 'coup') {
      return (
        <CoUpBoard
          board={state.board}
          sideToMove={state.turn}
          onMove={(from, to) => playAction({ kind: 'coup-move', from, to })}
          disabled={!canAct}
          flipped={!isHost}
          lastMove={state.lastMove}
        />
      )
    }
    if (state.kind === 'othello') {
      return (
        <OthelloBoard
          board={othelloBoard}
          turn={state.turn}
          onPlay={(index) => playAction({ kind: 'othello-place', index })}
          disabled={!canAct}
          lastMove={state.lastMove}
          lastFlipped={state.lastFlipped}
          showHints
        />
      )
    }
    if (state.kind === 'checkers') {
      return (
        <div className="chess-board-wrap">
          <CheckersBoard
            board={state.board}
            turn={state.turn}
            lockedPiece={state.lockedPiece}
            onStep={(from, to) => playAction({ kind: 'checkers-step', from, to })}
            disabled={!canAct}
            flipped={!isHost}
            lastMove={state.lastMove}
          />
        </div>
      )
    }
    if (state.kind === 'janggi') {
      return (
        <JanggiBoard
          board={state.board}
          sideToMove={state.turn}
          onMove={(from, to) => playAction({ kind: 'janggi-move', from, to })}
          disabled={!canAct}
          flipped={!isHost}
          lastMove={state.lastMove}
        />
      )
    }
    return (
      <ShogiBoard
        position={state.position}
        onMove={handleShogiMove}
        onDrop={handleShogiDrop}
        dropType={dropType}
        disabled={!canAct}
        flipped={!isHost}
        lastMove={state.lastMove}
      />
    )
  }

  function renderHistory() {
    if (!state) return null
    if (state.kind === 'caro') {
      return (
        <section className="history-panel card" aria-labelledby="online-history-title">
          <div className="panel-heading">
            <span id="online-history-title">Diễn biến</span>
            <span>{state.history.length} nước</span>
          </div>
          {state.history.length === 0 ? (
            <p className="history-empty">Đen đi trước. Hãy đặt quân đầu tiên.</p>
          ) : (
            <ol className="history-list">
              {[...state.history]
                .reverse()
                .slice(0, 24)
                .map((move, index) => (
                  <li key={`${move.index}-${index}`}>
                    <span className="history-number">
                      {state.history.length - index}
                    </span>
                    <span
                      className={`history-stone ${
                        move.player === BLACK ? 'is-black' : 'is-white'
                      }`}
                      aria-hidden="true"
                    />
                    <span className="history-move">
                      {caroPointName(move.index)}
                    </span>
                  </li>
                ))}
            </ol>
          )}
        </section>
      )
    }
    if (state.kind === 'chess') {
      return (
        <section className="history-panel card" aria-labelledby="online-history-title">
          <div className="panel-heading">
            <span id="online-history-title">Diễn biến</span>
            <span>{state.history.length} nước</span>
          </div>
          {state.history.length === 0 ? (
            <p className="history-empty">Trắng đi trước. Hãy đi nước đầu tiên.</p>
          ) : (
            <ol className="chess-history">
              {[...state.history]
                .reverse()
                .slice(0, 24)
                .map((move, index) => (
                  <li key={`${move.from}-${move.to}-${index}`}>
                    <span className="chess-history-number">
                      {state.history.length - index}
                    </span>
                    <span>{move.san}</span>
                  </li>
                ))}
            </ol>
          )}
        </section>
      )
    }
    if (
      state.kind === 'xiangqi' ||
      state.kind === 'coup' ||
      state.kind === 'othello' ||
      state.kind === 'checkers' ||
      state.kind === 'janggi'
    ) {
      return (
        <section className="history-panel card" aria-labelledby="online-history-title">
          <div className="panel-heading">
            <span id="online-history-title">Diễn biến</span>
            <span>{state.history.length} nước</span>
          </div>
          {state.history.length === 0 ? (
            <p className="history-empty">
              {info?.firstSide ?? 'Chủ phòng đi trước'}. Hãy đi nước đầu tiên.
            </p>
          ) : (
            <ol className="xq-history">
              {[...state.history]
                .reverse()
                .slice(0, 24)
                .map((move, index) => (
                  <li key={`${move.label}-${state.history.length - index}`}>
                    <span className="xq-history-number">
                      {state.history.length - index}
                    </span>
                    <span>{move.label}</span>
                    {move.captured && (
                      <span className="xq-history-capture">ăn quân</span>
                    )}
                  </li>
                ))}
            </ol>
          )}
        </section>
      )
    }
    return (
      <section className="history-panel card" aria-labelledby="online-history-title">
        <div className="panel-heading">
          <span id="online-history-title">Diễn biến</span>
          <span>{state.history.length} nước</span>
        </div>
        {state.history.length === 0 ? (
          <p className="history-empty">Tiên thủ đi trước. Hãy đi nước đầu tiên.</p>
        ) : (
          <ol className="shogi-history">
            {[...state.history]
              .reverse()
              .slice(0, 24)
              .map((move, index) => (
                <li key={`${move.from}-${move.to}-${index}`}>
                  <span className="shogi-history-number">
                    {state.history.length - index}
                  </span>
                  <span>{move.label}</span>
                  {move.captured && (
                    <span className="shogi-history-capture">ăn quân</span>
                  )}
                </li>
              ))}
          </ol>
        )}
      </section>
    )
  }

  return (
    <div className="play-page online-page">
      <div className="container play-hero online-room-hero">
        <div>
          <span className="eyebrow">
            Phòng {room.code} · {info.label}
          </span>
          <h1>Chơi online.</h1>
          <p>
            Bạn cầm {isHost ? info.hostSide : info.guestSide}.{' '}
            {peerOnline
              ? 'Đối thủ đang trực tuyến.'
              : 'Đối thủ mất kết nối.'}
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
        <section className="play-board-panel" aria-label={`Bàn ${info.label} online`}>
          <div className="play-board-top">
            <div className="play-pills">
              <span className="pill">{info.label}</span>
              <span className="pill">Phòng {room.code}</span>
              <span className="pill">
                <span
                  className={`turn-dot ${
                    hostActive ? 'is-black' : 'is-white'
                  }`}
                  aria-hidden="true"
                />
                Lượt {turnName(state)}
              </span>
              {state.kind === 'othello' && (() => {
                const c = countDiscs(othelloBoard)
                return (
                  <span className="pill">
                    Đen {c.black} – Trắng {c.white}
                  </span>
                )
              })()}
              {finished && <span className="pill pill-jade">Đã kết thúc</span>}
              {roomApi.pending && (
                <span className="pill pill-accent">Đang gửi...</span>
              )}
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

          {renderBoard()}

          {state.kind === 'shogi' && (
            <div className="shogi-hand-strip" aria-label="Quân trong tay">
              {handRow('w')}
              {handRow('b')}
              {dropType && (
                <button
                  type="button"
                  className="shogi-cancel-drop"
                  onClick={() => setDropType(null)}
                >
                  Hủy thả
                </button>
              )}
            </div>
          )}

          <div className="play-board-foot">
            <span>
              Mã phòng {room.code} · {info.board}
            </span>
            <span className="board-shortcuts">
              {state.kind === 'shogi'
                ? 'Chọn quân trong tay rồi nhấn ô để thả'
                : 'Nhấn quân, rồi nhấn ô đích để đi'}
            </span>
          </div>
        </section>

        <aside className="play-sidebar" aria-label={`Thông tin ván ${info.label}`}>
          <section className="player-panel card" aria-label="Người chơi">
            <div
              className={`player-row ${hostActive ? 'is-active' : ''} ${
                winner === 'host' ? 'is-winner' : ''
              }`}
            >
              <span className="online-side-mark is-host" aria-hidden="true">
                {info.hostSide.charAt(0)}
              </span>
              <div className="player-info">
                <div className="player-name">
                  {room.hostName}
                  <span>{isHost ? 'Bạn' : 'Chủ phòng'}</span>
                </div>
                <div className="player-meta">{info.hostSide}</div>
              </div>
              {hostActive && <span className="turn-badge">Lượt</span>}
              {winner === 'host' && (
                <Trophy size={18} weight="fill" aria-label="Thắng" />
              )}
            </div>
            <div
              className={`player-row ${guestActive ? 'is-active' : ''} ${
                winner === 'guest' ? 'is-winner' : ''
              }`}
            >
              <span className="online-side-mark is-guest" aria-hidden="true">
                {info.guestSide.charAt(0)}
              </span>
              <div className="player-info">
                <div className="player-name">
                  {room.guestName ?? 'Khách'}
                  <span>{isHost ? 'Khách' : 'Bạn'}</span>
                </div>
                <div className="player-meta">{info.guestSide}</div>
              </div>
              {guestActive && <span className="turn-badge">Lượt</span>}
              {winner === 'guest' && (
                <Trophy size={18} weight="fill" aria-label="Thắng" />
              )}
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
                className={`status-dot ${
                  room.status === 'playing' && peerOnline
                    ? 'is-live'
                    : 'is-idle'
                }`}
                aria-hidden="true"
              />
              <p>
                {!peerOnline
                  ? 'Đối thủ mất kết nối. Đang chờ...'
                  : finished
                    ? 'Ván đấu đã kết thúc.'
                    : roomApi.pending
                      ? 'Đang gửi nước đi...'
                      : myTurn
                        ? 'Lượt của bạn.'
                        : 'Lượt của đối thủ.'}
              </p>
            </div>

            {!peerOnline && (
              <p className="online-opponent-offline">
                Đợi đối thủ kết nối lại. Nước đi tạm khóa.
              </p>
            )}

            {result && (
              <div className="online-result">
                <Trophy size={22} weight="duotone" aria-hidden="true" />
                <div>
                  <strong>{result.title}</strong>
                  <p>{result.subtitle}</p>
                </div>
              </div>
            )}

            {finished ? (
              isHost ? (
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={roomApi.rematch}
                >
                  <GameController size={18} aria-hidden="true" />
                  Tái đấu (Ván mới)
                </button>
              ) : (
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={roomApi.requestRematch}
                  disabled={!peerOnline}
                >
                  <GameController size={18} aria-hidden="true" />
                  Xin tái đấu
                </button>
              )
            ) : (
              <div className="control-grid">
                {state.kind === 'janggi' && (
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => playAction({ kind: 'janggi-pass' })}
                    disabled={!canAct || isJanggiInCheck(state.board, state.turn)}
                  >
                    <FastForward size={17} aria-hidden="true" />
                    Bỏ lượt
                  </button>
                )}
                <button
                  type="button"
                  className="btn btn-ghost danger-text"
                  onClick={() => setConfirmResign(true)}
                  disabled={!peerOnline}
                >
                  <Flag size={17} aria-hidden="true" />
                  Đầu hàng
                </button>
              </div>
            )}

            {!isHost && (
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={handleLeave}
              >
                Rời phòng
              </button>
            )}
          </section>

          {renderHistory()}
        </aside>
      </div>

      {confirmResign && (
        <dialog
          className="modal"
          open
          aria-labelledby="online-resign-title"
          onClick={(event) => {
            if (event.target === event.currentTarget) setConfirmResign(false)
          }}
        >
          <div className="modal-inner">
            <h2 id="online-resign-title">Đầu hàng?</h2>
            <p>Bạn sẽ thua ván này và đối thủ được xử thắng.</p>
            <div className="modal-actions">
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => setConfirmResign(false)}
              >
                Hủy
              </button>
              <button
                type="button"
                className="btn btn-danger"
                onClick={() => {
                  setConfirmResign(false)
                  roomApi.resign()
                }}
              >
                Đầu hàng
              </button>
            </div>
          </div>
        </dialog>
      )}

      {confirmClose && (
        <dialog
          className="modal"
          open
          aria-labelledby="board-close-title"
          onClick={(event) => {
            if (event.target === event.currentTarget) setConfirmClose(false)
          }}
        >
          <div className="modal-inner">
            <h2 id="board-close-title">Đóng phòng?</h2>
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

      {chessPromotion && (
        <div
          className="modal chess-promotion"
          role="dialog"
          aria-modal="true"
          aria-labelledby="online-promotion-title"
        >
          <div className="modal-inner">
            <div className="modal-head">
              <div>
                <span className="eyebrow">Phong cấp</span>
                <h2 id="online-promotion-title">Chọn quân mới</h2>
              </div>
            </div>
            <div className="modal-body">
              <p className="promotion-note">
                Tốt đã đến hàng cuối. Hãy chọn quân để phong cấp.
              </p>
              <div className="promotion-grid">
                {PROMOTION_PIECES.map((piece) => (
                  <button
                    key={piece}
                    type="button"
                    className="promotion-option"
                    onClick={() => chooseChessPromotion(piece)}
                  >
                    <span className="promotion-symbol">
                      <ChessPiece type={piece} color={isHost ? 'w' : 'b'} />
                    </span>
                    <span>{PROMOTION_NAMES[piece]}</span>
                  </button>
                ))}
              </div>
            </div>
            <div className="modal-actions">
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => setChessPromotion(null)}
              >
                Hủy nước đi
              </button>
            </div>
          </div>
        </div>
      )}

      {shogiPromotion && state.kind === 'shogi' && (
        <div
          className="modal shogi-promotion"
          role="dialog"
          aria-modal="true"
          aria-labelledby="online-shogi-promotion-title"
        >
          <div className="modal-inner">
            <div className="modal-head">
              <div>
                <span className="eyebrow">Phong cấp</span>
                <h2 id="online-shogi-promotion-title">Lật quân?</h2>
              </div>
            </div>
            <div className="modal-body">
              <p className="promotion-note">
                Quân này có thể phong cấp khi vào vùng đối phương. Phong cấp
                tăng sức mạnh nhưng mất khả năng phong cấp lần nữa nếu bị bắt.
              </p>
              <div className="promotion-grid">
                <button
                  type="button"
                  className="promotion-option"
                  onClick={() => chooseShogiPromotion(true)}
                >
                  <span className="promotion-symbol is-shogi" aria-hidden="true">
                    {(() => {
                      const piece = state.position.board[shogiPromotion.from]
                      return piece ? (
                        <ShogiPiece piece={{ ...piece, promoted: true }} compact />
                      ) : (
                        '?'
                      )
                    })()}
                  </span>
                  <span>Phong cấp</span>
                </button>
                <button
                  type="button"
                  className="promotion-option"
                  onClick={() => chooseShogiPromotion(false)}
                >
                  <span className="promotion-symbol is-shogi" aria-hidden="true">
                    {(() => {
                      const piece = state.position.board[shogiPromotion.from]
                      return piece ? (
                        <ShogiPiece piece={{ ...piece, promoted: false }} compact />
                      ) : (
                        '?'
                      )
                    })()}
                  </span>
                  <span>Giữ nguyên</span>
                </button>
              </div>
            </div>
            <div className="modal-actions">
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => setShogiPromotion(null)}
              >
                Hủy nước đi
              </button>
            </div>
          </div>
        </div>
      )}

      {toastView}
    </div>
  )
}
