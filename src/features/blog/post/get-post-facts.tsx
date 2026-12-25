import type { ReactNode } from 'react'
import type { PostDetail } from '@entities/post/post.schema'
import { formatUpdatedDate } from '@features/blog/post/format-updated-date'
import { CountText } from '@shared/ui/count-text'
import { Timestamp } from '@shared/ui/timestamp'

export type PostFactsSource = Pick<PostDetail, 'publishedAt'> & Partial<Pick<PostDetail, 'updatedAt' | 'readingMinutes' | 'commentCount'>>

type PostFactKey = 'written' | 'updated' | 'reading' | 'comments'

export const getPostFacts = ({ publishedAt, updatedAt, readingMinutes, commentCount }: PostFactsSource, commentCountValue?: ReactNode) => {
    const writtenAt = publishedAt ?? updatedAt
    const isUpdatedShown = formatUpdatedDate(publishedAt, updatedAt) !== undefined
    const facts: { key: PostFactKey; value: ReactNode }[] = [
        { key: 'written', value: writtenAt ? <Timestamp value={writtenAt} format='date' /> : null },
        { key: 'updated', value: isUpdatedShown && updatedAt ? <Timestamp value={updatedAt} format='date' /> : null },
        { key: 'reading', value: readingMinutes === undefined ? null : <CountText value={readingMinutes} unit='분' /> },
        { key: 'comments', value: commentCount === undefined ? null : (commentCountValue ?? <CountText value={commentCount} />) },
    ]

    return facts.filter(({ value }) => value !== null)
}
