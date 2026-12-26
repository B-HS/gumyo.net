import { expect, test } from 'bun:test'
import { createLeaderboardHref, parsePlayerLeaderboard } from '@widgets/rbms/leaderboards/leaderboard-address'

test('순위의 조건을 읽고 같은 주소로 다시 쓴다', () => {
    const params = parsePlayerLeaderboard({ sort: 'rating', page: '2', include_scratch_auto: 'false' })

    expect(params).toEqual({ sort: 'rating', page: 2, limit: 20, include_scratch_auto: false })
    expect(createLeaderboardHref(params)).toBe('/leaderboards?sort=rating&page=2&include_scratch_auto=false')
})

test('전에 쓰던 정렬의 이름도 읽고 지금 이름으로 쓴다', () => {
    const params = parsePlayerLeaderboard({ sort: 'total_plays' })

    expect(params.sort).toBe('plays')
    expect(createLeaderboardHref(params)).toBe('/leaderboards?sort=plays')
    expect(parsePlayerLeaderboard({ sort: 'rank_points' }).sort).toBe('cleared')
})

test('모르는 값은 기본값이고 기본값은 주소에 쓰지 않는다', () => {
    const params = parsePlayerLeaderboard({ sort: 'name', page: '-3', include_scratch_auto: 'maybe' })

    expect(params).toEqual({ sort: 'cleared', page: 1, limit: 20, include_scratch_auto: true })
    expect(createLeaderboardHref(params)).toBe('/leaderboards')
})
