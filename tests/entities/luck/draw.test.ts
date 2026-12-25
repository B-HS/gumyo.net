import { expect, test } from 'bun:test'
import { getWinningNumbers, toDraw } from '@entities/luck/draw'
import { createLottoResult } from '@tests/support/luck/create-lotto-result'

test('당첨번호 여섯 개를 보너스 없이 꺼낸다', () => {
    expect(getWinningNumbers(createLottoResult())).toEqual([1, 7, 9, 17, 27, 38])
})

test('화면이 쓰는 값만 남긴다', () => {
    expect(toDraw(createLottoResult())).toEqual({
        episode: 1210,
        numbers: [1, 7, 9, 17, 27, 38],
        bonusNumber: 31,
        firstPrizeWinners: 24,
    })
})
