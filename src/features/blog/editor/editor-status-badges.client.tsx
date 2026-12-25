'use client'

import type { FC } from 'react'
import { Badge } from '@sharpening/core/components/badge'
import type { EditorPostStatus } from '@features/blog/editor/editor.type'
import { useEditorSession } from '@features/blog/editor/use-editor-session'

const STATUS_BADGE = {
    draft: { label: '초안', variant: 'warning' },
    scheduled: { label: '예약', variant: 'signal' },
    published: { label: '공개', variant: 'success' },
} as const satisfies Record<Exclude<EditorPostStatus, 'unsaved'>, { label: string; variant: string }>

export const EditorStatusBadges: FC = () => {
    const { status, isPublicHidden } = useEditorSession().saved

    if (status === 'unsaved') return null

    return (
        <>
            <Badge data-slot='editor-status-badge' data-status={status} variant={STATUS_BADGE[status].variant} className='shrink-0'>
                {STATUS_BADGE[status].label}
            </Badge>
            {isPublicHidden ? (
                <Badge variant='outline' className='shrink-0'>
                    숨김
                </Badge>
            ) : null}
        </>
    )
}
