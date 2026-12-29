import type { NewOption, OptionChanges } from '@entities/memo/database/database.api'
import { type MemoOption, OPTION_COLORS, type StatusGroup } from '@entities/memo/database/database.schema'
import { createPositionAfter, createPositionBetween } from '@entities/memo/page/page-position'

/** An option while the user writes it. */
export type OptionDraft = Pick<MemoOption, 'id' | 'name' | 'color' | 'group' | 'position'> & { isNew: boolean }

export type OptionStep = { type: 'remove'; id: string } | { type: 'change'; id: string; changes: OptionChanges } | { type: 'add'; option: NewOption }

export const createOptionDrafts = (options: readonly MemoOption[]): readonly OptionDraft[] =>
    options.map(({ id, name, color, group, position }) => ({ id, name, color, group, position, isNew: false }))

/** A new option comes last, in the color that follows the last one. */
export const addOptionDraft = (drafts: readonly OptionDraft[], group: StatusGroup | null): readonly OptionDraft[] => {
    const last = drafts.at(-1)
    const color = OPTION_COLORS[last?.color ? (OPTION_COLORS.indexOf(last.color) + 1) % OPTION_COLORS.length : 0] ?? null
    return [...drafts, { id: crypto.randomUUID(), name: '', color, group, position: createPositionAfter(last?.position ?? null), isNew: true }]
}

/** Puts one option somewhere else. Only that one gets another place. */
export const moveOptionDraft = (drafts: readonly OptionDraft[], from: number, to: number): readonly OptionDraft[] => {
    const moved = drafts[from]
    if (moved === undefined) return drafts
    const rest = drafts.toSpliced(from, 1)
    const position = createPositionBetween(rest[to - 1]?.position ?? null, rest[to]?.position ?? null)
    return rest.toSpliced(to, 0, { ...moved, position })
}

const toKey = (name: string) => name.trim().toLowerCase()

/** Whether an earlier option has the same name, so that the two become one. */
export const hasEarlierNamesake = (drafts: readonly OptionDraft[], index: number) =>
    drafts.slice(0, index).some(({ name }) => toKey(name) !== '' && toKey(name) === toKey(drafts[index]?.name ?? ''))

const findChanges = (draft: OptionDraft, option: MemoOption): OptionChanges => ({
    ...(draft.name.trim() === option.name ? {} : { name: draft.name.trim() }),
    ...(draft.color === option.color ? {} : { color: draft.color }),
    ...(draft.group === option.group || draft.group === null ? {} : { group: draft.group }),
    ...(draft.position === option.position ? {} : { position: draft.position }),
})

/** What the hub has to do for the options to become what the user has written, in an order that lets a name change hands. */
export const listOptionSteps = (options: readonly MemoOption[], drafts: readonly OptionDraft[]): readonly OptionStep[] => {
    const removed = options.filter(({ id }) => !drafts.some((draft) => draft.id === id)).map(({ id }): OptionStep => ({ type: 'remove', id }))
    const changed = drafts.flatMap((draft): readonly OptionStep[] => {
        const option = options.find(({ id }) => id === draft.id)
        const changes = option === undefined ? {} : findChanges(draft, option)
        return Object.keys(changes).length === 0 ? [] : [{ type: 'change', id: draft.id, changes }]
    })
    return [...removed, ...changed, ...listNewOptions(drafts).map((option): OptionStep => ({ type: 'add', option }))]
}

/** The options that are new and have a name of their own. */
export const listNewOptions = (drafts: readonly OptionDraft[]): readonly NewOption[] =>
    drafts
        .filter(({ isNew, name }, index) => isNew && name.trim() !== '' && !hasEarlierNamesake(drafts, index))
        .map(({ id, name, color, group, position }) => ({ id, name: name.trim(), color, group, position }))
