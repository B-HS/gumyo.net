'use client'

import { FileText } from 'lucide-react'
import { type FC, useDeferredValue } from 'react'
import { useFormContext, useWatch } from 'react-hook-form'
import { Skeleton } from '@sharpening/core/components/skeleton'
import { VirtualScroll } from '@sharpening/core/components/virtual-scroll'
import { cn } from '@sharpening/core/lib/cn'
import type { EditorFormValues } from '@features/blog/editor/editor-form.schema'
import { EDITOR_LAYOUT_CLASS } from '@features/blog/editor/editor-layout-class.constant'
import { EditorPreviewBoundary } from '@features/blog/editor/editor-preview-boundary.client'
import { useEditorSession } from '@features/blog/editor/use-editor-session'
import { validateSchedule } from '@features/blog/editor/validate-schedule'
import { EDITOR_SCROLL_CLASS } from '@features/blog/markdown-editor/markdown-editor.constant'
import { PostHead } from '@features/blog/post/post-head'
import { TagList } from '@features/blog/tag-list/tag-list'
import { KOREAN_MARKDOWN_LABELS } from '@features/markdown/korean-markdown-labels.constant'
import { renderMarkdown } from '@features/markdown/render-markdown'
import { useIsHydrated } from '@shared/hooks/use-is-hydrated'
import { createKstIso } from '@shared/lib/date'
import { EmptyState } from '@shared/ui/empty-state'
import { Prose } from '@shared/ui/prose'
import { SectionBar } from '@shared/ui/section-bar'

const PROSE_LINE_WIDTHS = ['w-full', 'w-11/12', 'w-4/5', 'w-full', 'w-2/3'] as const
const READING_CHARS_PER_MINUTE = 500
const CODE_FENCE_PATTERN = /```[\s\S]*?```/g
const URL_PATTERN = /https?:\/\/\S+/g
const WHITESPACE_PATTERN = /\s/g

const countReadingMinutes = (markdown: string) =>
    Math.max(
        1,
        Math.ceil(
            markdown.replace(CODE_FENCE_PATTERN, '').replace(URL_PATTERN, '').replace(WHITESPACE_PATTERN, '').length / READING_CHARS_PER_MINUTE,
        ),
    )

export const EditorPreview: FC = () => {
    const { control } = useFormContext<EditorFormValues>()
    const [title, description, categoryId, tagIds, isNotice, isHide] = useWatch({
        control,
        name: ['title', 'description', 'categoryId', 'tagIds', 'isNotice', 'isHide'],
    })
    const { categoryOptions, tagOptions, saved, schedule, previewNow, bodyImages, images } = useEditorSession()
    const deferredDescription = useDeferredValue(description)
    const isHydrated = useIsHydrated()

    const category = categoryOptions.find((item) => item.categoryId === categoryId)
    const tags = tagIds.flatMap((tagId) => tagOptions.filter((tag) => tag.tagId === tagId))
    const imageMeta = [...bodyImages, ...images.flatMap(({ url, width, height }) => (width && height ? [{ url, width, height }] : []))]
    const hasBody = deferredDescription.trim().length > 0
    const isSchedulePreview =
        saved.status !== 'published' && schedule.mode === 'schedule' && validateSchedule(schedule, Date.parse(previewNow)) === null
    const previewPublishedAt = isSchedulePreview ? createKstIso(schedule.date, schedule.time) : saved.publishedAt

    return (
        <>
            <SectionBar eyebrow='PREVIEW' title='미리보기' headingTag='p' className={EDITOR_LAYOUT_CLASS.PANE_BAR_VISIBILITY} />
            <VirtualScroll mode='container' className={cn('flex-1', EDITOR_SCROLL_CLASS.ROOT)} viewportClassName={EDITOR_SCROLL_CLASS.VIEWPORT}>
                <div data-slot='editor-preview' className='flex flex-1 flex-col'>
                    <PostHead
                        titleTag='h2'
                        isPreview
                        post={{
                            title: title.trim(),
                            categoryId,
                            categoryName: category?.category ?? null,
                            publishedAt: previewPublishedAt,
                            updatedAt: saved.updatedAt ?? previewNow,
                            isNotice,
                            isHide,
                            isPublished: saved.status === 'published' || saved.status === 'scheduled' || isSchedulePreview,
                            readingMinutes: countReadingMinutes(deferredDescription),
                        }}
                    />
                    <article className='flex min-w-0 flex-1 flex-col border-t border-border bg-card p-4 sm:p-6'>
                        {hasBody && isHydrated ? (
                            <EditorPreviewBoundary resetKey={deferredDescription}>
                                <Prose>{renderMarkdown(deferredDescription, { labels: KOREAN_MARKDOWN_LABELS, imageMeta }).content}</Prose>
                            </EditorPreviewBoundary>
                        ) : null}
                        {hasBody && !isHydrated ? (
                            <div aria-hidden='true' className='flex flex-col gap-3'>
                                {PROSE_LINE_WIDTHS.map((width, index) => (
                                    <Skeleton key={`${width}-${index}`} className={cn('h-3.5', width)} />
                                ))}
                            </div>
                        ) : null}
                        {hasBody ? null : (
                            <EmptyState
                                title='본문이 비어 있습니다'
                                description='본문을 쓰면 여기에 결과가 보입니다.'
                                icon={<FileText />}
                                className='p-0'
                            />
                        )}
                        {tags.length > 0 ? <TagList tags={tags.map(({ tagId, tag }) => ({ tagId, tag }))} isPreview className='mt-10' /> : null}
                    </article>
                </div>
            </VirtualScroll>
        </>
    )
}
