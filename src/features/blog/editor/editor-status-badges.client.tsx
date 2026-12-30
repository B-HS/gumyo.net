'use client'

import type { FC } from 'react'
import { Badge } from '@sharpening/core/components/badge'
import { POST_STATUS_LABEL, POST_STATUS_TONE } from '@entities/post/post-status.constant'
import { useEditorSession } from '@features/blog/editor/use-editor-session'

export const EditorStatusBadges: FC = () => {
    const { status, isPublicHidden } = useEditorSession().saved

    if (status === 'unsaved') return null

    return (
        <>
            <Badge data-slot='editor-status-badge' data-status={status} variant={POST_STATUS_TONE[status]} className='shrink-0'>
                {POST_STATUS_LABEL[status]}
            </Badge>
            {isPublicHidden ? (
                <Badge variant='outline' className='shrink-0'>
                    {POST_STATUS_LABEL.hidden}
                </Badge>
            ) : null}
        </>
    )
}
