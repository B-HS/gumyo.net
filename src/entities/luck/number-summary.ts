import type { Draw } from '@entities/luck/draw'

const COMPANION_COUNT = 3

const countNumbers = (numbers: readonly number[]) =>
    numbers.reduce((counts, number) => new Map(counts).set(number, (counts.get(number) ?? 0) + 1), new Map<number, number>())

/** Counts how often a number was drawn, ignoring bonus numbers, and lists the numbers most often drawn with it. */
export const summarizeNumber = (draws: readonly Draw[], number: number) => {
    const matchedDraws = draws.filter(({ numbers }) => numbers.includes(number))
    const companionCounts = countNumbers(matchedDraws.flatMap(({ numbers }) => numbers.filter((other) => other !== number)))

    return {
        count: matchedDraws.length,
        lastEpisode: matchedDraws.length > 0 ? Math.max(...matchedDraws.map(({ episode }) => episode)) : null,
        companions: [...companionCounts]
            .toSorted(([numberA, countA], [numberB, countB]) => countB - countA || numberA - numberB)
            .slice(0, COMPANION_COUNT)
            .map(([companion]) => companion),
    }
}
