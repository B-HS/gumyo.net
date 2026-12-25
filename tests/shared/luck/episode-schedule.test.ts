import { expect, test } from 'bun:test'
import { getDrawDate, getLatestEpisode, hasDrawStarted } from '@shared/luck/lib/episode-schedule'

test.each([
    ['2002-12-07T22:00:00+09:00', 1],
    ['2026-12-19T21:59:59+09:00', 1254],
    ['2026-12-19T22:00:00+09:00', 1255],
    ['2026-12-20T00:00:00.000+09:00', 1255],
    ['2026-12-26T21:59:59+09:00', 1255],
])('%s 의 최신 회차는 %d회다', (now, episode) => {
    expect(getLatestEpisode(new Date(now))).toBe(episode)
})

test('판매가 끝난 토요일 20시부터 추첨한 것으로 본다', () => {
    expect(hasDrawStarted(1255, new Date('2026-12-19T19:59:59+09:00'))).toBe(false)
    expect(hasDrawStarted(1255, new Date('2026-12-19T20:00:00+09:00'))).toBe(true)
})

test.each(['America/Los_Angeles', 'Asia/Seoul', 'Pacific/Kiritimati'])('%s 에서도 추첨일이 같다', async (TZ) => {
    const code = "import { getDrawDate } from '@shared/luck/lib/episode-schedule'; console.log(getDrawDate(1), getDrawDate(1255))"
    const { stdout } = Bun.spawn([process.execPath, '-e', code], { env: { ...process.env, TZ }, stdout: 'pipe' })

    expect((await new Response(stdout).text()).trim()).toBe('20021207 20261219')
    expect(getDrawDate(1210)).toBe('20260207')
})
