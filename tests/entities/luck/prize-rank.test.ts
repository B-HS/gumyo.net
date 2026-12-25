import { expect, test } from 'bun:test'
import { getPrizeRank } from '@entities/luck/prize-rank'

const DRAW = { episode: 1210, numbers: [1, 7, 9, 17, 27, 38], bonusNumber: 31, firstPrizeWinners: 24 }

test.each([
    ['6개', [38, 27, 17, 9, 7, 1], 1],
    ['5개와 보너스', [1, 7, 9, 17, 27, 31], 2],
    ['5개', [1, 7, 9, 17, 27, 45], 3],
    ['4개와 보너스', [1, 7, 9, 17, 31, 45], 4],
    ['3개', [1, 7, 9, 43, 44, 45], 5],
    ['2개와 보너스', [1, 7, 31, 43, 44, 45], null],
    ['고르지 않음', [], null],
])('%s 일치', (_, myNumbers, rank) => {
    expect(getPrizeRank(DRAW, myNumbers)).toBe(rank)
})
