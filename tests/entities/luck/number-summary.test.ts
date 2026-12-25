import { expect, test } from 'bun:test'
import { summarizeNumber } from '@entities/luck/number-summary'

const createDraw = (episode: number, numbers: number[], bonusNumber: number) => ({ episode, numbers, bonusNumber, firstPrizeWinners: 1 })

const DRAWS = [
    createDraw(12, [2, 3, 4, 5, 6, 7], 13),
    createDraw(11, [9, 13, 24, 25, 31, 40], 1),
    createDraw(10, [8, 13, 24, 25, 31, 41], 2),
    createDraw(9, [7, 13, 31, 42, 43, 44], 24),
]

test('보너스를 빼고 횟수와 마지막 회차를 센다', () => {
    expect(summarizeNumber(DRAWS, 13)).toMatchObject({ count: 3, lastEpisode: 11 })
})

test('함께 나온 번호는 많은 순, 같으면 작은 수로 세 개까지다', () => {
    expect(summarizeNumber(DRAWS, 13).companions).toEqual([31, 24, 25])
    expect(summarizeNumber(DRAWS, 42).companions).toEqual([7, 13, 31])
})

test('나오지 않은 번호는 비어 있다', () => {
    expect(summarizeNumber(DRAWS, 45)).toEqual({ count: 0, lastEpisode: null, companions: [] })
    expect(summarizeNumber([], 13)).toEqual({ count: 0, lastEpisode: null, companions: [] })
})
