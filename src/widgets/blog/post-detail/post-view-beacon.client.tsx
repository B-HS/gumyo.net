'use client'

import { type FC, useEffect, useRef } from 'react'
import { reportPostView } from '@entities/post/post.client'

export type PostViewBeaconProps = { postId: number }

/**
 * Reports one view when a public post is opened. A failed report is ignored.
 */
export const PostViewBeacon: FC<PostViewBeaconProps> = ({ postId }) => {
    const reportedPostIdRef = useRef<number>(null)

    useEffect(() => {
        if (reportedPostIdRef.current === postId) return

        reportedPostIdRef.current = postId
        void Promise.allSettled([reportPostView(postId)])
    }, [postId])

    return null
}
