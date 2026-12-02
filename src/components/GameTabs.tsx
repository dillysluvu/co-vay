import { Books, GameController } from '@phosphor-icons/react'

interface GameTabsProps {
  active: 'choi' | 'hoc'
  playHref: string
  learnHref: string
  playLabel?: string
  learnLabel?: string
}

export function GameTabs({
  active,
  playHref,
  learnHref,
  playLabel = 'Chơi',
  learnLabel = 'Học luật',
}: GameTabsProps) {
  return (
    <nav className="game-tabs container" aria-label="Chế độ chơi và học">
      <a
        className={`game-tab ${active === 'choi' ? 'is-active' : ''}`}
        href={playHref}
        aria-current={active === 'choi' ? 'page' : undefined}
      >
        <GameController size={17} weight="duotone" aria-hidden="true" />
        {playLabel}
      </a>
      <a
        className={`game-tab ${active === 'hoc' ? 'is-active' : ''}`}
        href={learnHref}
        aria-current={active === 'hoc' ? 'page' : undefined}
      >
        <Books size={17} weight="duotone" aria-hidden="true" />
        {learnLabel}
      </a>
    </nav>
  )
}
