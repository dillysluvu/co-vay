import { describe, expect, it } from 'vitest'
import { GAME_BY_ID, GAME_CATALOG, TOTAL_LESSONS } from '../src/lib/catalog'
import { parseHash } from '../src/lib/router'

describe('catalog và router đa bộ môn', () => {
  it('có đủ 5 bộ môn với URL đối xứng và đúng tổng số 28 bài học', () => {
    expect(GAME_CATALOG.map((item) => item.id)).toEqual([
      'go',
      'caro',
      'chess',
      'xiangqi',
      'shogi',
    ])
    expect(GAME_BY_ID.go.playHref).toBe('#/co-vay')
    expect(GAME_BY_ID.go.learnHref).toBe('#/co-vay/hoc')
    expect(TOTAL_LESSONS).toBe(28)
  })

  it('phân tích đúng các route chuẩn, deep-link bài học và alias cũ', () => {
    expect(parseHash('')).toEqual({ name: 'home' })
    expect(parseHash('#/')).toEqual({ name: 'home' })
    expect(parseHash('#/hoc')).toEqual({ name: 'learn-hub' })
    expect(parseHash('#/co-vay')).toEqual({ name: 'play' })
    expect(parseHash('#/co-vay/hoc')).toEqual({
      name: 'learn',
      lessonId: 'ban-co',
    })
    expect(parseHash('#/co-vay/hoc/khi')).toEqual({
      name: 'learn',
      lessonId: 'khi',
    })
    // Tương thích ngược các đường dẫn cũ của cờ vây
    expect(parseHash('#/choi')).toEqual({ name: 'play' })
    expect(parseHash('#/hoc/ban-co')).toEqual({
      name: 'learn',
      lessonId: 'ban-co',
    })
    expect(parseHash('#/caro/hoc/caro:five')).toEqual({
      name: 'caro',
      tab: 'hoc',
      lessonId: 'caro:five',
    })
    expect(parseHash('#/chess/hoc/chess:pieces')).toEqual({
      name: 'chess',
      tab: 'hoc',
      lessonId: 'chess:pieces',
    })
    expect(parseHash('#/xiangqi/hoc/xiangqi:board')).toEqual({
      name: 'xiangqi',
      tab: 'hoc',
      lessonId: 'xiangqi:board',
    })
    expect(parseHash('#/shogi/hoc/shogi:board')).toEqual({
      name: 'shogi',
      tab: 'hoc',
      lessonId: 'shogi:board',
    })
  })

  it('mọi link bài học trong GAME_CATALOG đều trỏ tới route hợp lệ', () => {
    for (const game of GAME_CATALOG) {
      expect(game.lessons.length).toBeGreaterThan(0)
      for (const lesson of game.lessons) {
        const parsed = parseHash(lesson.href)
        if (game.id === 'go') {
          expect(parsed).toEqual({ name: 'learn', lessonId: lesson.id })
        } else {
          expect(parsed).toEqual({
            name: game.id,
            tab: 'hoc',
            lessonId: lesson.id,
          })
        }
      }
    }
  })
})
