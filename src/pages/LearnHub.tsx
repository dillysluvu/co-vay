import { useState } from 'react'
import {
  ArrowRight,
  Books,
  CheckCircle,
  GameController,
} from '@phosphor-icons/react'
import { GameThumb } from '../components/GameThumb'
import { GAME_CATALOG, useAllProgress, type GameId } from '../lib/catalog'

type FilterId = 'all' | GameId

export function LearnHub() {
  const [filter, setFilter] = useState<FilterId>('all')
  const all = useAllProgress()

  const visibleGames =
    filter === 'all'
      ? GAME_CATALOG
      : GAME_CATALOG.filter((game) => game.id === filter)

  return (
    <div className="learn-page learn-hub-page">
      <div className="container learn-hero">
        <div>
          <span className="eyebrow">Học viện Kỳ Đạo</span>
          <h1>Học luật qua thế cờ thật.</h1>
          <p className="learn-intro">
            {all.total} bài học tương tác chia đều cho {GAME_CATALOG.length} bàn cờ. Không cần
            đọc sách dày — chọn một bộ môn và đặt nước đầu tiên.
          </p>
        </div>

        <div className="learn-progress-card">
          <div className="learn-progress-top">
            <span>Tiến độ tổng hợp</span>
            <strong>
              {all.completed}/{all.total}
            </strong>
          </div>
          <div
            className="progress"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={all.percent}
            aria-label={`Tiến độ học trên cả ${GAME_CATALOG.length} bàn cờ`}
          >
            <span style={{ width: `${all.percent}%` }} />
          </div>
          <p>
            {all.completed === all.total
              ? 'Bạn đã đi hết tất cả bài học của Kỳ Đạo.'
              : all.completed > 0
                ? `Đã hoàn thành ${all.percent}% trên cả ${GAME_CATALOG.length} bộ môn.`
                : 'Tiến độ được lưu riêng trên trình duyệt của bạn.'}
          </p>
        </div>
      </div>

      <div className="container">
        <div
          className="path-tabs"
          role="tablist"
          aria-label="Lọc bài học theo bộ môn"
        >
          <button
            type="button"
            role="tab"
            aria-selected={filter === 'all'}
            className={`path-tab ${filter === 'all' ? 'is-active' : ''}`}
            onClick={() => setFilter('all')}
          >
            Tất cả ({GAME_CATALOG.length})
          </button>
          {GAME_CATALOG.map((game) => {
            const stat = all.byGame[game.id]
            return (
              <button
                key={game.id}
                type="button"
                role="tab"
                aria-selected={filter === game.id}
                className={`path-tab ${filter === game.id ? 'is-active' : ''}`}
                onClick={() => setFilter(game.id)}
              >
                <span>{game.name}</span>
                <small>
                  {stat.completed}/{stat.total}
                </small>
              </button>
            )
          })}
        </div>

        <div className="learn-hub-courses">
          {visibleGames.map((game) => {
            const stat = all.byGame[game.id]
            const doneSet = new Set(stat.completedIds)
            const Icon = game.icon

            return (
              <section
                key={game.id}
                className={`learn-hub-card is-${game.accent}`}
                aria-labelledby={`course-${game.id}`}
              >
                <div className="learn-hub-card-head">
                  <div className="learn-hub-identity">
                    <GameThumb kind={game.id} className="learn-hub-thumb" />
                    <div>
                      <div className="learn-hub-title-row">
                        <span className="game-card-icon">
                          <Icon size={18} weight="duotone" aria-hidden="true" />
                        </span>
                        <h2 id={`course-${game.id}`}>{game.name}</h2>
                        <span className="learn-hub-han" aria-hidden="true">
                          {game.hanTu}
                        </span>
                      </div>
                      <p className="learn-hub-tagline">
                        {game.tagline} · Bàn {game.board}
                      </p>
                    </div>
                  </div>

                  <div className="learn-hub-head-right">
                    <div className="learn-hub-stat">
                      <span>
                        {stat.completed}/{stat.total} bài
                      </span>
                      <div
                        className="progress"
                        role="progressbar"
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-valuenow={stat.percent}
                        aria-label={`Tiến độ ${game.name}`}
                      >
                        <span style={{ width: `${stat.percent}%` }} />
                      </div>
                    </div>
                    <div className="learn-hub-actions">
                      <a
                        className="btn btn-primary btn-sm"
                        href={stat.nextHref}
                      >
                        <Books size={16} aria-hidden="true" />
                        {stat.allDone
                          ? 'Ôn lại'
                          : stat.completed > 0
                            ? 'Học tiếp'
                            : 'Bắt đầu'}
                      </a>
                      <a
                        className="btn btn-secondary btn-sm"
                        href={game.playHref}
                      >
                        <GameController size={16} aria-hidden="true" />
                        Chơi ngay
                      </a>
                    </div>
                  </div>
                </div>

                <ol className="learn-hub-lessons">
                  {game.lessons.map((lesson) => {
                    const done = doneSet.has(lesson.id)
                    return (
                      <li key={lesson.id}>
                        <a
                          href={lesson.href}
                          className={`learn-hub-lesson ${done ? 'is-done' : ''}`}
                        >
                          <span className="learn-hub-lesson-num">
                            {String(lesson.number).padStart(2, '0')}
                          </span>
                          <span className="learn-hub-lesson-body">
                            <strong>{lesson.title}</strong>
                            <small>{lesson.summary}</small>
                          </span>
                          <span className="learn-hub-lesson-meta">
                            {done ? (
                              <span
                                className="lesson-check"
                                aria-label="Đã hoàn thành"
                              >
                                <CheckCircle
                                  size={18}
                                  weight="fill"
                                  aria-hidden="true"
                                />
                              </span>
                            ) : (
                              <span>{lesson.duration}</span>
                            )}
                            <ArrowRight size={14} aria-hidden="true" />
                          </span>
                        </a>
                      </li>
                    )
                  })}
                </ol>
              </section>
            )
          })}
        </div>
      </div>
    </div>
  )
}
