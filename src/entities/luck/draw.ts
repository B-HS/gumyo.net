import type { LottoResult } from '@entities/luck/lotto-result.schema'

export type Draw = { episode: number; numbers: readonly number[]; bonusNumber: number; firstPrizeWinners: number }

export const getWinningNumbers = ({ num1, num2, num3, num4, num5, num6 }: LottoResult) => [num1, num2, num3, num4, num5, num6]

export const toDraw = (result: LottoResult): Draw => ({
    episode: result.episodeId,
    numbers: getWinningNumbers(result),
    bonusNumber: result.bonusNum,
    firstPrizeWinners: result.rank1Winners,
})
