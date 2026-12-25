'use client'

import { type FC, type PropsWithChildren, useState } from 'react'
import { CommentCountContext } from '@features/blog/comment-count/comment-count-context.client'

export type CommentCountProviderProps = PropsWithChildren<{ initialCount: number }>

export const CommentCountProvider: FC<CommentCountProviderProps> = ({ initialCount, children }) => {
    const [count, setCount] = useState(initialCount)

    const changeCount = (delta: number) => setCount((previous) => Math.max(0, previous + delta))

    return <CommentCountContext value={{ count, changeCount, replaceCount: setCount }}>{children}</CommentCountContext>
}
