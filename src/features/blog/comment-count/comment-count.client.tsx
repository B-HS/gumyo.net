'use client'

import { type FC, use } from 'react'
import { CommentCountContext } from '@features/blog/comment-count/comment-count-context.client'
import { CountText, type CountTextProps } from '@shared/ui/count-text'

export type CommentCountProps = Pick<CountTextProps, 'unit' | 'className'>

export const CommentCount: FC<CommentCountProps> = ({ unit, className }) => {
    const { count } = use(CommentCountContext)

    if (count === undefined) return null

    return <CountText value={count} unit={unit} className={className} />
}
