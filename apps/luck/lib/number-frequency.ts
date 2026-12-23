import type { LottoResult } from '@services/lotto-service'

export const LOTTO_NUMBER_COUNT = 45

export const getWinningNumbers = (result: LottoResult) => [result.num1, result.num2, result.num3, result.num4, result.num5, result.num6]

export const countNumberFrequency = (results: LottoResult[]) => {
    const drawnNumbers = results.flatMap(getWinningNumbers)
    return Array.from({ length: LOTTO_NUMBER_COUNT }, (_, index) => ({
        number: index + 1,
        count: drawnNumbers.filter((drawnNumber) => drawnNumber === index + 1).length,
    }))
}
