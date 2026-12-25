import type { Draw } from '@entities/luck/draw'

export const getPrizeRank = ({ numbers, bonusNumber }: Draw, myNumbers: readonly number[]) => {
    const matchCount = numbers.filter((number) => myNumbers.includes(number)).length

    if (matchCount === 6) return 1
    if (matchCount === 5) return myNumbers.includes(bonusNumber) ? 2 : 3
    if (matchCount === 4) return 4
    if (matchCount === 3) return 5
    return null
}
