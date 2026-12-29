'use client'

import { useQueryClient } from '@tanstack/react-query'
import { createContext, type FC, type PropsWithChildren, use, useEffect, useState, useSyncExternalStore } from 'react'
import { type AskRuns, createAskRuns } from '@features/memo/ask/ask-runs'

const AskRunsContext = createContext<AskRuns | null>(null)

/** Holds the running answers for every screen below it. */
export const AskRunsProvider: FC<PropsWithChildren> = ({ children }) => {
    const queryClient = useQueryClient()
    const [runs] = useState(() => createAskRuns(queryClient))

    useEffect(() => () => runs.cancelAll(), [runs])

    return <AskRunsContext value={runs}>{children}</AskRunsContext>
}

export const useAskRuns = () => {
    const runs = use(AskRunsContext)
    if (runs === null) throw new Error('AskRunsProvider is missing')
    return runs
}

/** The question of a conversation that waits for its answer, or `null`. */
export const useAskRun = (askId: string) => {
    const runs = useAskRuns()
    return useSyncExternalStore(
        runs.subscribe,
        () => runs.getRun(askId),
        () => null,
    )
}
