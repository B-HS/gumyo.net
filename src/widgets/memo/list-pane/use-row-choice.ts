'use client'

import { useState } from 'react'
import type { MemoPage } from '@entities/memo/page/page.schema'

type Choice = { ids: ReadonlySet<string>; lastId: string | null }

const listRange = (shown: readonly MemoPage[], fromId: string | null, toId: string) => {
    const [from, to] = [shown.findIndex(({ id }) => id === fromId), shown.findIndex(({ id }) => id === toId)]
    if (from === -1 || to === -1) return [toId]
    return shown.slice(Math.min(from, to), Math.max(from, to) + 1).map(({ id }) => id)
}

/** The rows of a list that are chosen. `shown` is every row in its order. What is not in the list anymore is not chosen either. */
export const useRowChoice = (shown: readonly MemoPage[]) => {
    const [choice, setChoice] = useState<Choice | null>(null)

    const chosen = choice === null ? [] : shown.filter(({ id }) => choice.ids.has(id))

    /** From the row that is open to the one that was pressed. */
    const startRange = (fromId: string | null, toId: string) => setChoice({ ids: new Set(listRange(shown, fromId, toId)), lastId: toId })

    const toggle = (pageId: string, isRange: boolean) => {
        if (choice === null) return
        const ids = isRange ? listRange(shown, choice.lastId, pageId) : [pageId]
        const isOn = !choice.ids.has(pageId)
        const next = isOn ? [...choice.ids, ...ids] : [...choice.ids].filter((id) => !ids.includes(id))
        setChoice({ ids: new Set(next), lastId: pageId })
    }

    return {
        isChoosing: choice !== null,
        chosen,
        start: () => setChoice({ ids: new Set(), lastId: null }),
        startRange,
        toggle,
        chooseAll: (isOn: boolean) => setChoice({ ids: new Set(isOn ? shown.map(({ id }) => id) : []), lastId: null }),
        finish: () => setChoice(null),
    }
}
