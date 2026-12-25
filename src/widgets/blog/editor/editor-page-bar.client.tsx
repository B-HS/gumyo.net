'use client'

import { Eye } from 'lucide-react'
import type { FC } from 'react'
import { EditorStatusBadges } from '@features/blog/editor/editor-status-badges.client'
import { useEditorSession } from '@features/blog/editor/use-editor-session'
import { BlogPageBar } from '@features/blog/page-bar/blog-page-bar'
import { ARTICLE_LIST_PATH, createArticlePath, createPreviewPath } from '@shared/blog/constants/article-path'
import { BarButton } from '@shared/ui/bar-button'
import { PageBarBack } from '@shared/ui/page-bar-back'

export const EditorPageBar: FC = () => {
    const { postId, status, isPublicHidden } = useEditorSession().saved
    const back = <PageBarBack href={ARTICLE_LIST_PATH} label='글 목록' />

    if (postId === null) return <BlogPageBar lead={back} title='새 글' />

    const isPublished = status === 'published'

    return (
        <BlogPageBar
            lead={back}
            title='글 수정'
            endActions={[
                <BarButton
                    key='view'
                    label={isPublished ? '글 보기' : '미리보기'}
                    icon={<Eye />}
                    href={isPublished && !isPublicHidden ? createArticlePath(postId) : createPreviewPath(postId)}
                    line='none'
                    isCollapsible
                />,
            ]}>
            <span className='shrink-0 font-mono text-2xs leading-4 text-muted-foreground tabular-nums'>#{postId}</span>
            <EditorStatusBadges />
        </BlogPageBar>
    )
}
