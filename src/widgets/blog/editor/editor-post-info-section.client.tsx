'use client'

import type { FC } from 'react'
import { FieldDescription } from '@sharpening/core/components/field'
import { useEditorSession } from '@features/blog/editor/use-editor-session'
import { createArticlePath, createPreviewPath } from '@shared/blog/constants/article-path'
import { CountText } from '@shared/ui/count-text'
import { FactList, type FactListItem } from '@shared/ui/fact-list'
import { Section } from '@shared/ui/section'
import { SectionMoreLink } from '@shared/ui/section-more-link'
import { Timestamp } from '@shared/ui/timestamp'
import { EditorPostDeleteButton } from '@widgets/blog/editor/editor-post-delete-button.client'

type EditorPostInfoSectionProps = { className?: string }

const FACT_STYLE = { isCode: true, isMono: true } as const satisfies Partial<FactListItem>

export const EditorPostInfoSection: FC<EditorPostInfoSectionProps> = ({ className }) => {
    const { saved, commentCount } = useEditorSession()
    const { postId, status, publishedAt, createdAt, updatedAt, isPublicHidden } = saved

    if (postId === null) return null

    const isPublicPage = status === 'published' && !isPublicHidden
    const publishedLabel = status === 'scheduled' ? 'SCHEDULED' : 'PUBLISHED'
    const facts: FactListItem[] = [
        { id: 'post', label: 'POST', value: `#${postId}`, ...FACT_STYLE },
        ...(createdAt ? [{ id: 'created', label: 'CREATED', value: <Timestamp value={createdAt} format='date' />, ...FACT_STYLE }] : []),
        ...(publishedAt ? [{ id: 'published', label: publishedLabel, value: <Timestamp value={publishedAt} />, ...FACT_STYLE }] : []),
        ...(updatedAt ? [{ id: 'updated', label: 'UPDATED', value: <Timestamp value={updatedAt} format='date' />, ...FACT_STYLE }] : []),
    ]

    return (
        <Section
            eyebrow='04'
            title='글 정보 · 위험 구역'
            className={className}
            end={
                <SectionMoreLink
                    variant='cell'
                    label={isPublicPage ? '글 보기' : '미리보기'}
                    href={isPublicPage ? createArticlePath(postId) : createPreviewPath(postId)}
                />
            }>
            <FactList items={facts} />
            <div className='flex flex-col gap-2.5 border-t border-border p-3.5'>
                <FieldDescription>
                    {commentCount > 0 ? (
                        <>
                            글을 삭제하면 달린 댓글 <CountText value={commentCount} unit='개' />도 함께 지워집니다.
                        </>
                    ) : (
                        '달린 댓글이 없는 글입니다.'
                    )}{' '}
                    삭제한 글은 되돌릴 수 없습니다.
                </FieldDescription>
                <EditorPostDeleteButton postId={postId} />
            </div>
        </Section>
    )
}
