import { GAME_CATALOG, type GameId } from '../lib/catalog'

export function PlayBoardNav({ active }: { active: GameId }) {
  return (
    <nav
      className="learn-course-nav container"
      aria-label="Chuyển nhanh bàn cờ"
    >
      <a href="#/tro-choi" className="learn-course-pill">
        <span>Tất cả</span>
        <small>{GAME_CATALOG.length}</small>
      </a>
      {GAME_CATALOG.map((game) => {
        const isCurrent = active === game.id
        return (
          <a
            key={game.id}
            href={game.playHref}
            className={`learn-course-pill ${isCurrent ? 'is-active' : ''}`}
            aria-current={isCurrent ? 'page' : undefined}
          >
            <span>{game.name}</span>
            <small>{game.board.split(' ')[0]}</small>
          </a>
        )
      })}
    </nav>
  )
}
