import { GAME_CATALOG, useAllProgress, type GameId } from '../lib/catalog'

export function LearnCourseNav({ active }: { active: GameId | 'hub' }) {
  const all = useAllProgress()

  return (
    <nav className="learn-course-nav container" aria-label="Chọn bộ môn học">
      <a
        href="#/hoc"
        className={`learn-course-pill ${active === 'hub' ? 'is-active' : ''}`}
        aria-current={active === 'hub' ? 'page' : undefined}
      >
        <span>Học viện</span>
        <small>
          {all.completed}/{all.total}
        </small>
      </a>
      {GAME_CATALOG.map((game) => {
        const stat = all.byGame[game.id]
        const isCurrent = active === game.id
        return (
          <a
            key={game.id}
            href={game.learnHref}
            className={`learn-course-pill ${isCurrent ? 'is-active' : ''}`}
            aria-current={isCurrent ? 'page' : undefined}
          >
            <span>{game.name}</span>
            <small>
              {stat.completed}/{stat.total}
            </small>
          </a>
        )
      })}
    </nav>
  )
}
