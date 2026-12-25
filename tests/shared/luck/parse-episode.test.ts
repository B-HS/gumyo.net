import { expect, test } from 'bun:test'
import { parseEpisode } from '@shared/luck/lib/parse-episode'

test.each([
    ['1', 1],
    ['9999', 9999],
    ['01200', 1200],
    ['1e3', 1000],
    [' 1200', 1200],
])('%p 를 회차로 읽는다', (value, episode) => {
    expect(parseEpisode(value)).toBe(episode)
})

test.each(['', '0', '-1', '10000', '1.5', 'abc', 'NaN', 'Infinity', '%201200'])('%p 는 회차가 아니다', (value) => {
    expect(parseEpisode(value)).toBeNull()
})
