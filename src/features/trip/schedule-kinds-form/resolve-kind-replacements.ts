export type KindReplacements = Readonly<Record<string, string>>

export type KindUsage = Readonly<Record<string, number>>

type RemoveKindInput = {
    removedId: string
    /** `null` when no schedule item uses the removed kind. */
    replacementId: string | null
    replacements: KindReplacements
    keptIds: readonly string[]
}

const NO_USAGE = 0

const pickRemovedKinds = (replacements: KindReplacements, keptIds: readonly string[]) =>
    Object.entries(replacements).filter(([removedId]) => !keptIds.includes(removedId))

/**
 * Counts the schedule items that use a kind once the removals so far are saved.
 * @param usageByKindId - counts of the saved trip, without the removals that are not saved yet
 * @param keptIds - ids of the kinds still in the form. A replacement for one of them is from a removal that was undone, so it does not count.
 */
export const countKindUsage = (kindId: string, usageByKindId: KindUsage, replacements: KindReplacements, keptIds: readonly string[]) => {
    const savedCount = usageByKindId[kindId] ?? NO_USAGE
    const movedCount = pickRemovedKinds(replacements, keptIds)
        .filter(([, replacementId]) => replacementId === kindId)
        .reduce((count, [removedId]) => count + (usageByKindId[removedId] ?? NO_USAGE), NO_USAGE)

    return { total: savedCount + movedCount, moved: movedCount }
}

/**
 * Adds a removal. Kinds that were replaced by the removed one move on to its replacement, so every value is a kind that is kept.
 * @param keptIds - ids of the kinds still in the form, without the removed one
 */
export const resolveKindReplacements = ({ removedId, replacementId, replacements, keptIds }: RemoveKindInput): KindReplacements => {
    const previous = pickRemovedKinds(replacements, [...keptIds, removedId])
    if (replacementId === null) return Object.fromEntries(previous.filter(([, id]) => id !== removedId))

    return Object.fromEntries([
        ...previous.map(([id, currentId]) => [id, currentId === removedId ? replacementId : currentId]),
        [removedId, replacementId],
    ])
}
