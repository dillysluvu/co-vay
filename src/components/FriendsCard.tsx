import { useState } from 'react'
import {
  Check,
  Copy,
  LinkSimple,
  PaperPlaneTilt,
  PencilSimple,
  Sword,
  Trash,
  UserPlus,
  UsersThree,
  X,
} from '@phosphor-icons/react'
import {
  friendAddLink,
  friendInviteText,
  genericInviteText,
  useFriends,
  type Friend,
} from '../lib/friends'
import type { FriendPresence } from '../hooks/useSocialNetwork'
import { GAME_BY_ID } from '../lib/catalog'
import type { OnlineGameKind } from '../lib/online'

type ToastType = 'info' | 'success' | 'error'

interface FriendsCardProps {
  roomCode?: string
  displayName?: string
  gameKind?: OnlineGameKind | null
  isFriendOnline?: (code: string) => FriendPresence | null
  onChallengeFriend?: (friend: Friend) => void
  onSendDirectInvite?: (friend: Friend) => boolean
  onToast?: (message: string, type?: ToastType) => void
}

async function copyText(value: string): Promise<void> {
  try {
    await navigator.clipboard.writeText(value)
  } catch {
    window.prompt('Sao chép nội dung:', value)
  }
}

export function FriendsCard({
  roomCode,
  displayName,
  isFriendOnline,
  onChallengeFriend,
  onSendDirectInvite,
  onToast,
}: FriendsCardProps) {
  const { friends, myCode, add, remove, rename } = useFriends()
  const [nameDraft, setNameDraft] = useState('')
  const [codeDraft, setCodeDraft] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [copiedCode, setCopiedCode] = useState(false)
  const [copiedLink, setCopiedLink] = useState(false)
  const [invitedCode, setInvitedCode] = useState<string | null>(null)
  const [editingCode, setEditingCode] = useState<string | null>(null)
  const [editDraft, setEditDraft] = useState('')

  const onlineCount = isFriendOnline
    ? friends.filter((f) => Boolean(isFriendOnline(f.code))).length
    : 0

  const sortedFriends = [...friends].sort((a, b) => {
    const ao = isFriendOnline?.(a.code) ? 1 : 0
    const bo = isFriendOnline?.(b.code) ? 1 : 0
    if (ao !== bo) return bo - ao
    return a.name.localeCompare(b.name, 'vi')
  })

  async function handleCopyCode() {
    await copyText(myCode)
    setCopiedCode(true)
    window.setTimeout(() => setCopiedCode(false), 1600)
    onToast?.('Đã sao chép mã kết bạn của bạn.', 'success')
  }

  async function handleCopyLink() {
    await copyText(friendAddLink(myCode, displayName))
    setCopiedLink(true)
    window.setTimeout(() => setCopiedLink(false), 1600)
    onToast?.('Đã sao chép link kết bạn 1 chạm.', 'success')
  }

  function handleAdd(event: React.FormEvent) {
    event.preventDefault()
    const result = add(nameDraft, codeDraft)
    if (!result.ok) {
      setError(result.error)
      return
    }
    setError(null)
    setNameDraft('')
    setCodeDraft('')
    onToast?.(`Đã thêm ${result.friend.name} vào danh sách bạn bè.`, 'success')
  }

  async function invite(friend: Friend) {
    if (!roomCode) return
    const sentLive = onSendDirectInvite?.(friend) ?? false
    if (!sentLive) {
      await copyText(friendInviteText(friend, roomCode))
    }
    setInvitedCode(friend.code)
    window.setTimeout(() => setInvitedCode(null), 1800)
    onToast?.(
      sentLive
        ? `Đã gửi lời mời trực tiếp tới ${friend.name}!`
        : `Đã sao chép lời mời cho ${friend.name}.`,
      'success',
    )
  }

  async function inviteAll() {
    if (!roomCode) return
    let liveCount = 0
    if (onSendDirectInvite && isFriendOnline) {
      for (const f of friends) {
        if (isFriendOnline(f.code) && onSendDirectInvite(f)) {
          liveCount += 1
        }
      }
    }
    await copyText(genericInviteText(roomCode))
    onToast?.(
      liveCount > 0
        ? `Đã gửi mời trực tiếp tới ${liveCount} bạn đang online và sao chép link phòng.`
        : 'Đã sao chép link mời cho bạn bè.',
      'success',
    )
  }

  function saveRename(code: string) {
    if (rename(code, editDraft)) {
      onToast?.('Đã cập nhật tên bạn bè.', 'success')
    }
    setEditingCode(null)
  }

  return (
    <section className="card friends-card" aria-labelledby="friends-title">
      <div className="friends-head">
        <div>
          <span className="eyebrow">
            Bạn bè{onlineCount > 0 ? ` · ${onlineCount} đang online` : ''}
          </span>
          <h2 id="friends-title">
            {roomCode ? 'Mời bạn vào phòng' : 'Danh sách bạn bè & Thách đấu'}
          </h2>
          <p>
            {roomCode
              ? 'Gửi lời mời trực tiếp tới bạn đang online hoặc sao chép link vào phòng.'
              : 'Theo dõi bạn bè đang trực tuyến và bấm Thách đấu để mở phòng ngay.'}
          </p>
        </div>
        <span className="friends-icon">
          <UsersThree size={21} weight="duotone" aria-hidden="true" />
        </span>
      </div>

      <div className="friends-body">
        <div>
          <div className="friends-code-box">
            <span className="friends-code-label">Mã kết bạn của bạn</span>
            <div className="friends-code-row">
              <code className="friends-code">{myCode}</code>
              <button
                type="button"
                className="icon-btn"
                onClick={handleCopyCode}
                aria-label="Sao chép mã kết bạn"
                title="Sao chép mã"
              >
                {copiedCode ? (
                  <Check size={17} weight="bold" aria-hidden="true" />
                ) : (
                  <Copy size={17} aria-hidden="true" />
                )}
              </button>
              <button
                type="button"
                className="icon-btn"
                onClick={handleCopyLink}
                aria-label="Sao chép link kết bạn 1 chạm"
                title="Sao chép link kết bạn"
              >
                {copiedLink ? (
                  <Check size={17} weight="bold" aria-hidden="true" />
                ) : (
                  <LinkSimple size={17} aria-hidden="true" />
                )}
              </button>
            </div>
            <p className="friends-hint">
              Gửi mã hoặc link kết bạn — bạn bè mở link sẽ kết bạn chỉ với 1 chạm,
              không cần tài khoản.
            </p>
          </div>

          <form className="friend-form" onSubmit={handleAdd}>
            <span className="friends-code-label">Thêm bạn bè</span>
            <div className="friend-form-row">
              <input
                type="text"
                value={nameDraft}
                onChange={(event) => setNameDraft(event.target.value)}
                placeholder="Tên bạn bè"
                maxLength={24}
                aria-label="Tên bạn bè"
              />
              <input
                type="text"
                value={codeDraft}
                onChange={(event) => setCodeDraft(event.target.value.toUpperCase())}
                placeholder="Mã KD-XXXX-XXXX"
                maxLength={16}
                aria-label="Mã kết bạn"
              />
            </div>
            {error && <p className="friend-error">{error}</p>}
            <button type="submit" className="btn btn-secondary btn-sm">
              <UserPlus size={16} aria-hidden="true" />
              Thêm vào danh sách
            </button>
          </form>
        </div>

        <div>
          <div className="friend-list-head">
            <span>
              Bạn bè · {friends.length}
              {onlineCount > 0 ? ` (${onlineCount} online)` : ''}
            </span>
            {roomCode && friends.length > 0 && (
              <button type="button" className="text-link" onClick={inviteAll}>
                <PaperPlaneTilt size={14} aria-hidden="true" />
                Mời tất cả
              </button>
            )}
          </div>
          {sortedFriends.length === 0 ? (
            <p className="friend-empty">
              Chưa có ai trong danh sách. Thêm bạn bằng mã ở bên cạnh hoặc nhấn
              “Kết bạn” sau khi đấu online cùng nhau.
            </p>
          ) : (
            <ul className="friend-list">
              {sortedFriends.map((friend) => {
                const presence = isFriendOnline?.(friend.code) ?? null
                const isEditing = editingCode === friend.code
                const playingLabel = presence?.gameKind
                  ? GAME_BY_ID[presence.gameKind]?.name
                  : null

                return (
                  <li
                    className={`friend-row ${presence ? 'is-online' : ''}`}
                    key={friend.code}
                  >
                    <span className="friend-avatar" aria-hidden="true">
                      {friend.name.charAt(0).toUpperCase()}
                      <span
                        className={`friend-status-dot ${presence ? 'is-online' : ''}`}
                      />
                    </span>
                    <div className="friend-info">
                      {isEditing ? (
                        <form
                          className="friend-rename-form"
                          onSubmit={(ev) => {
                            ev.preventDefault()
                            saveRename(friend.code)
                          }}
                        >
                          <input
                            type="text"
                            value={editDraft}
                            onChange={(ev) => setEditDraft(ev.target.value)}
                            maxLength={24}
                            autoFocus
                          />
                          <button
                            type="submit"
                            className="icon-btn"
                            aria-label="Lưu tên"
                          >
                            <Check size={14} aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            className="icon-btn"
                            onClick={() => setEditingCode(null)}
                            aria-label="Hủy sửa"
                          >
                            <X size={14} aria-hidden="true" />
                          </button>
                        </form>
                      ) : (
                        <>
                          <div className="friend-name">{friend.name}</div>
                          <div className="friend-code-small">
                            {presence ? (
                              <span className="friend-live-text">
                                {playingLabel
                                  ? `Đang ở bàn ${playingLabel}`
                                  : 'Đang trực tuyến'}
                              </span>
                            ) : (
                              friend.code
                            )}
                          </div>
                        </>
                      )}
                    </div>
                    {!isEditing && (
                      <div className="friend-actions">
                        {roomCode ? (
                          <button
                            type="button"
                            className={`btn btn-sm ${presence ? 'btn-primary' : 'btn-secondary'}`}
                            onClick={() => invite(friend)}
                            title={
                              presence
                                ? `Gửi lời mời trực tiếp tới ${friend.name}`
                                : `Sao chép lời mời cho ${friend.name}`
                            }
                          >
                            {invitedCode === friend.code ? (
                              <Check size={14} weight="bold" aria-hidden="true" />
                            ) : (
                              <PaperPlaneTilt size={14} aria-hidden="true" />
                            )}
                            {presence ? 'Mời ngay' : 'Copy mời'}
                          </button>
                        ) : (
                          onChallengeFriend && (
                            <button
                              type="button"
                              className={`btn btn-sm ${presence ? 'btn-primary' : 'btn-secondary'}`}
                              onClick={() => onChallengeFriend(friend)}
                              title={`Tạo phòng & thách đấu ${friend.name}`}
                            >
                              <Sword size={14} aria-hidden="true" />
                              Thách đấu
                            </button>
                          )
                        )}
                        <button
                          type="button"
                          className="icon-btn"
                          onClick={() => {
                            setEditingCode(friend.code)
                            setEditDraft(friend.name)
                          }}
                          aria-label={`Đổi tên ${friend.name}`}
                          title="Đổi biệt danh"
                        >
                          <PencilSimple size={15} aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          className="icon-btn danger-text"
                          onClick={() => {
                            remove(friend.code)
                            onToast?.(`Đã xóa ${friend.name} khỏi danh sách.`, 'info')
                          }}
                          aria-label={`Xóa ${friend.name}`}
                          title={`Xóa ${friend.name}`}
                        >
                          <Trash size={15} aria-hidden="true" />
                        </button>
                      </div>
                    )}
                  </li>
                )
              })}
            </ul>
          )}

          {roomCode ? (
            <p className="friend-invite-note">
              Bạn đang online sẽ nhận thông báo vào thẳng phòng{' '}
              <strong>{roomCode}</strong> ngay lập tức.
            </p>
          ) : (
            <p className="friend-invite-note">
              Bấm <strong>Thách đấu</strong> để mở phòng ngay cho bộ môn đang chọn
              và gửi lời mời trực tiếp tới bạn bè.
            </p>
          )}
        </div>
      </div>
    </section>
  )
}
