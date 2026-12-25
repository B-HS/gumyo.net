'use client'

import { type FC, useEffect, useRef } from 'react'
import { useViewer } from '@entities/auth/session.query'
import { useMarkArticleViewed, useMarks } from '@entities/trender/mark/mark.query'

type ArticleViewedMarkProps = { articleId: number }

/** Marks the open article as read for a signed-in visitor, once per visit and only when it is not marked yet. */
export const ArticleViewedMark: FC<ArticleViewedMarkProps> = ({ articleId }) => {
    const sentKeyRef = useRef<string | null>(null)

    const { user } = useViewer()
    const userId = user?.id ?? null
    const { data: marks, isError } = useMarks(userId, { articleIds: [articleId] })
    const { mutate: markViewed } = useMarkArticleViewed()

    const isUnread = marks ? !marks.viewedArticleIds.includes(articleId) : isError

    useEffect(() => {
        const key = `${userId}:${articleId}`
        if (userId === null || !isUnread || sentKeyRef.current === key) return

        sentKeyRef.current = key
        markViewed({ userId, articleId })
    }, [userId, articleId, isUnread, markViewed])

    return null
}
