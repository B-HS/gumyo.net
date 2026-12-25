'use client'

import type { FC } from 'react'
import { Badge } from '@sharpening/core/components/badge'
import { FieldDescription } from '@sharpening/core/components/field'
import { KST_LABEL } from '@features/blog/editor/editor.constant'
import { useEditorSession } from '@features/blog/editor/use-editor-session'
import { Timestamp } from '@shared/ui/timestamp'

const BADGE_CLASS_NAME = 'me-1.5 align-middle'

export const EditorPublishStatus: FC = () => {
    const { saved, lastSavedAt } = useEditorSession()
    const { status, publishedAt, hasDraft, draftSavedAt } = saved
    const draftSavedTime = lastSavedAt ?? draftSavedAt

    if (status === 'published') {
        return (
            <div data-slot='editor-publish-status' data-status={status} className='flex flex-col gap-1.5'>
                <FieldDescription>
                    <Badge variant='success' className={BADGE_CLASS_NAME}>
                        공개
                    </Badge>
                    {publishedAt ? (
                        <>
                            <Timestamp value={publishedAt} className='text-foreground' /> {KST_LABEL} 에 공개된 글입니다.{' '}
                        </>
                    ) : null}
                    여기서 고친 내용은 작업본에만 저장되고, 변경 발행을 누르기 전까지 공개된 글은 바뀌지 않습니다.
                </FieldDescription>
                {hasDraft && draftSavedTime ? (
                    <FieldDescription data-slot='editor-draft-saved'>
                        작업본 저장됨 <Timestamp value={draftSavedTime} className='text-foreground' />
                    </FieldDescription>
                ) : null}
            </div>
        )
    }

    if (status === 'scheduled' && publishedAt) {
        return (
            <FieldDescription data-slot='editor-publish-status' data-status={status}>
                <Badge variant='signal' className={BADGE_CLASS_NAME}>
                    예약
                </Badge>
                <Timestamp value={publishedAt} className='text-foreground' /> {KST_LABEL} 에 공개됩니다. 그때까지는 독자와 검색 엔진에 보이지 않고,
                고친 내용은 이 글에 바로 저장됩니다.
            </FieldDescription>
        )
    }

    if (status === 'draft') {
        return (
            <FieldDescription data-slot='editor-publish-status' data-status={status}>
                <Badge variant='warning' className={BADGE_CLASS_NAME}>
                    초안
                </Badge>
                {publishedAt
                    ? '발행을 취소한 글입니다. 다시 발행하면 처음 공개한 시각을 그대로 씁니다.'
                    : '발행하기 전까지 독자에게 보이지 않습니다.'}{' '}
                즉시 발행하거나 시각을 정해 예약할 수 있습니다.
            </FieldDescription>
        )
    }

    return (
        <FieldDescription data-slot='editor-publish-status' data-status={status}>
            제목이나 본문을 쓰면 초안으로 자동 저장됩니다. 즉시 발행하거나 시각을 정해 예약할 수 있습니다.
        </FieldDescription>
    )
}
