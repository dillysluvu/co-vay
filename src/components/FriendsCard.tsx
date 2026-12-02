import { useState } from 'react'
import {
  Check,
  Copy,
  PaperPlaneTilt,
  Trash,
  UserPlus,
  UsersThree,
} from '@phosphor-icons/react'
import {
  friendInviteText,
  genericInviteText,
  useFriends,
  type Friend,
} from '../lib/friends'

type ToastType = 'info' | 'success' | 'error'

interface FriendsCardProps {
  roomCode?: string
  onToast?: (message: string, type?: ToastType) => void
}

async function copyText(value: string): Promise<void> {
  try {
    await navigator.clipboard.writeText(value)
  } catch {
    window.prompt('Sao chép nội dung:', value)
  }
}

export function FriendsCard({ roomCode, onToast }: FriendsCardProps) {
  const { friends, myCode, add, remove } = useFriends()
  const [nameDraft, setNameDraft] = useState('')
  const [codeDraft, setCodeDraft] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [copiedCode, setCopiedCode] = useState(false)
  const [invitedCode, setInvitedCode] = useState<string | null>(null)

  async function handleCopyCode() {
    await copyText(myCode)
    setCopiedCode(true)
    window.setTimeout(() => setCopiedCode(false), 1600)
    onToast?.('Đã sao chép mã kết bạn của bạn.', 'success')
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
    await copyText(friendInviteText(friend, roomCode))
    setInvitedCode(friend.code)
    window.setTimeout(() => setInvitedCode(null), 1800)
    onToast?.(`Đã sao chép lời mời cho ${friend.name}.`, 'success')
  }

  async function inviteAll() {
    if (!roomCode) return
    await copyText(genericInviteText(roomCode))
    onToast?.('Đã sao chép link mời cho bạn bè.', 'success')
  }

  return (
    <section className="card friends-card" aria-labelledby="friends-title">
      <div className="friends-head">
        <div>
          <span className="eyebrow">Bạn bè</span>
          <h2 id="friends-title">
            {roomCode ? 'Mời bạn vào phòng' : 'Danh sách bạn bè'}
          </h2>
          <p>
            {roomCode
              ? 'Chọn một người để sao chép lời mời kèm mã phòng.'
              : 'Lưu mã kết bạn để lần sau mời bạn nhanh hơn.'}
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
                title="Sao chép mã kết bạn"
              >
                {copiedCode ? (
                  <Check size={17} weight="bold" aria-hidden="true" />
                ) : (
                  <Copy size={17} aria-hidden="true" />
                )}
              </button>
            </div>
            <p className="friends-hint">
              Gửi mã này cho bạn qua tin nhắn. Mã chỉ dùng để lưu vào danh sách
              trên trình duyệt — không cần đăng ký.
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
            <span>Bạn bè · {friends.length}</span>
            {roomCode && friends.length > 0 && (
              <button type="button" className="text-link" onClick={inviteAll}>
                <PaperPlaneTilt size={14} aria-hidden="true" />
                Mời tất cả
              </button>
            )}
          </div>
          {friends.length === 0 ? (
            <p className="friend-empty">
              Chưa có ai trong danh sách. Thêm bạn bằng mã ở bên cạnh, rồi mời
              họ khi mở phòng.
            </p>
          ) : (
            <ul className="friend-list">
              {friends.map((friend) => (
                <li className="friend-row" key={friend.code}>
                  <span className="friend-avatar" aria-hidden="true">
                    {friend.name.charAt(0).toUpperCase()}
                  </span>
                  <div className="friend-info">
                    <div className="friend-name">{friend.name}</div>
                    <div className="friend-code-small">{friend.code}</div>
                  </div>
                  <div className="friend-actions">
                    {roomCode && (
                      <button
                        type="button"
                        className="icon-btn"
                        onClick={() => invite(friend)}
                        aria-label={`Mời ${friend.name}`}
                        title={`Mời ${friend.name}`}
                      >
                        {invitedCode === friend.code ? (
                          <Check size={16} weight="bold" aria-hidden="true" />
                        ) : (
                          <PaperPlaneTilt size={16} aria-hidden="true" />
                        )}
                      </button>
                    )}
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
                </li>
              ))}
            </ul>
          )}

          {roomCode ? (
            <p className="friend-invite-note">
              Lời mời sẽ kèm mã phòng <strong>{roomCode}</strong> và đường link
              vào thẳng bàn cờ.
            </p>
          ) : (
            <p className="friend-invite-note">
              Khi tạo phòng online, danh sách này sẽ hiện nút mời kèm mã phòng
              để bạn chỉ cần một lần bấm.
            </p>
          )}
        </div>
      </div>
    </section>
  )
}
