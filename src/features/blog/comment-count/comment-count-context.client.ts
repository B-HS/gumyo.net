'use client'

import { createContext } from 'react'

type CommentCountContextValue = {
    count: number | undefined
    changeCount: (delta: number) => void
    replaceCount: (count: number) => void
}

export const CommentCountContext = createContext<CommentCountContextValue>({
    count: undefined,
    changeCount: () => undefined,
    replaceCount: () => undefined,
})
