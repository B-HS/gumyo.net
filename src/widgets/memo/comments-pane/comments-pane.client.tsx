'use client'

import { useInfiniteQuery } from '@tanstack/react-query'
import type { Editor } from '@tiptap/core'
import { MessageSquare } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { type FC, useState } from 'react'
import { canEdit, hasRole } from '@entities/memo/access/page-rights'
import { listProperties } from '@entities/memo/database/database-parts'
import { threadsQueryOptions } from '@entities/memo/comment/comment.query'
import type { MemoThread, NewSuggestion, ThreadPlace, ThreadState } from '@entities/memo/comment/comment.schema'
import type { MemoPage } from '@entities/memo/page/page.schema'
import { CommentBox } from '@features/memo/comment/comment-box'
import { NotifyMenu } from '@features/memo/comment/notify-menu'
import { ThreadItem } from '@features/memo/comment/thread-item'
import { findThreadRange, readBlockText } from '@features/memo/comment/thread-place'
import { useCommentCommands } from '@features/memo/comment/use-comment-commands'
import { ListEnd } from '@features/memo/list-end/list-end'
import { usePagePeople } from '@features/memo/people/use-page-people'
import { useMemoState } from '@features/memo/memo-store/use-memo-store'
import { hasComments, useLinkedThread } from '@features/memo/comment/use-threads'
import { SidePane } from '@features/memo/side-pane/side-pane'
import { useToday } from '@shared/hooks/use-today'
import { EmptyState } from '@shared/ui/empty-state'
import { ListSkeleton } from '@shared/ui/list-skeleton'
import { LoadError } from '@shared/ui/load-error'
import { ScrollFrame } from '@shared/ui/scroll-frame.client'
import { SegmentedControl } from '@shared/ui/segmented-control'

type CommentsPaneProps = {
    page: MemoPage
    /** The text beside it. `null` until it is there. */
    editor: Editor | null
    activeId: string | null
    /** What the user wants to talk about now. */
    draft: ThreadPlace | null
    onActiveChange: (threadId: string | null) => void
    onDraftEnd: () => void
    onClose: () => void
}

type DraftMode = 'comment' | 'edit' | 'insert' | 'delete'

const STATES: readonly ThreadState[] = ['open', 'resolved']
const SKELETON_COUNT = 3

const isAboutText = ({ blockId, anchor }: MemoThread) => blockId != null || anchor != null

/** What people say about the open memo, beside it. */
export const CommentsPane: FC<CommentsPaneProps> = ({ page, editor, activeId, draft, onActiveChange, onDraftEnd, onClose }) => {
    const [chosenState, setChosenState] = useState<ThreadState | null>(null)
    const [mode, setMode] = useState<DraftMode>('comment')

    const t = useTranslations('memo')
    const today = useToday() ?? ''
    const people = usePagePeople(page)
    const { sources } = useMemoState()
    const { start } = useCommentCommands(page.id)
    const linked = useLinkedThread(activeId)
    const state = chosenState ?? (linked === null || linked.resolvedAt === null ? 'open' : 'resolved')
    const { data, isError, refetch, hasNextPage, isFetchingNextPage, isFetchNextPageError, fetchNextPage } = useInfiniteQuery({
        ...threadsQueryOptions(page.id, state),
        enabled: hasComments(page),
    })

    const threads = data?.pages.flatMap(({ items }) => items)
    const canTalk = hasRole(page, 'commenter') && hasComments(page)
    const draftText = draft === null || editor === null ? null : readBlockText(editor, draft.blockId)
    const filesPageId = canEdit(page) ? page.id : null
    const source = page.sourceId === null ? undefined : sources.get(page.sourceId)
    const getPropertyName = (propertyId: string | null | undefined) =>
        propertyId == null || source === undefined ? null : (listProperties(source).find(({ id }) => id === propertyId)?.name ?? null)
    const placeholder = t(people.length > 0 ? 'comment.placeholderPeople' : 'comment.placeholder')

    const begin = async (place: ThreadPlace, text: string, suggestion: NewSuggestion | null) => {
        const id = crypto.randomUUID()
        const isDone = await start({ id, place, text, suggestion })
        if (!isDone) return false
        setChosenState('open')
        setMode('comment')
        onActiveChange(id)
        return true
    }

    const listModes = (): readonly { value: DraftMode; label: string }[] => [
        { value: 'comment', label: t('comment.title') },
        ...(draftText === null ? [] : [{ value: 'edit' as const, label: t('comment.suggestEdit') }]),
        { value: 'insert', label: t('comment.suggestInsert') },
        { value: 'delete', label: t('comment.suggestDelete') },
    ]

    const renderBox = (place: ThreadPlace) => {
        const { blockId } = place
        if (mode === 'edit' && draftText !== null)
            return (
                <CommentBox
                    key='edit'
                    isAutoFocused
                    label={t('comment.suggestEdit')}
                    placeholder={t('comment.suggestPlaceholder')}
                    submitLabel={t('comment.suggest')}
                    people={[]}
                    initialText={draftText}
                    onCancel={onDraftEnd}
                    onSubmit={(text) => begin({ blockId, anchor: null }, '', { type: 'edit', text })}
                />
            )
        if (mode === 'insert' && blockId !== null)
            return (
                <CommentBox
                    key='insert'
                    isAutoFocused
                    label={t('comment.suggestInsert')}
                    placeholder={t('comment.insertPlaceholder')}
                    submitLabel={t('comment.suggest')}
                    people={[]}
                    onCancel={onDraftEnd}
                    onSubmit={(markdown) => begin({ blockId: null, anchor: null }, '', { type: 'insert', markdown, position: { after: blockId } })}
                />
            )
        const isRemoval = mode === 'delete' && blockId !== null
        return (
            <CommentBox
                key='comment'
                isAutoFocused
                canBeEmpty={isRemoval}
                label={t('comment.field')}
                placeholder={isRemoval ? t('comment.reasonPlaceholder') : placeholder}
                submitLabel={t(isRemoval ? 'comment.suggest' : 'comment.submit')}
                people={people}
                filesPageId={filesPageId}
                onCancel={onDraftEnd}
                onSubmit={(text) => (isRemoval ? begin({ blockId, anchor: null }, text, { type: 'delete' }) : begin(place, text, null))}
            />
        )
    }

    const renderDraft = (place: ThreadPlace) => (
        <section
            aria-label={t('comment.add')}
            data-slot='comment-draft'
            className='flex shrink-0 flex-col gap-2 border-b border-border bg-foreground/5 p-3.5'>
            <p className='line-clamp-2 border-s-2 border-signal ps-2 text-2xs leading-4 wrap-anywhere text-muted-foreground'>
                {place.anchor?.quote ??
                    getPropertyName(place.propertyId) ??
                    (draftText || t(place.blockId === null ? 'comment.onPage' : 'comment.onBlock'))}
            </p>
            {place.blockId === null ? null : (
                <SegmentedControl
                    aria-label={t('comment.kind')}
                    isFullWidth
                    options={listModes()}
                    value={mode === 'edit' && draftText === null ? 'comment' : mode}
                    onChange={setMode}
                />
            )}
            {renderBox(place)}
        </section>
    )

    const renderThreads = () => {
        if (!hasComments(page))
            return <EmptyState title={t('comment.noneTitle')} description={t('comment.noneDescription')} icon={<MessageSquare />} />
        if (threads === undefined && isError)
            return (
                <LoadError
                    title={t('comment.loadFailed')}
                    description={t('publishLoadFailedDescription')}
                    retryLabel={t('retry')}
                    onRetry={() => void refetch()}
                />
            )
        if (threads === undefined) return <ListSkeleton label={t('comment.title')} variant='double' count={SKELETON_COUNT} />
        if (threads.length === 0 && draft === null)
            return (
                <EmptyState
                    title={t(state === 'open' ? 'comment.emptyTitle' : 'comment.emptyResolved')}
                    description={state === 'open' && canTalk ? t('comment.emptyDescription') : undefined}
                    icon={<MessageSquare />}
                />
            )
        return (
            <ul aria-label={t('comment.title')}>
                {threads.map((thread) => (
                    <ThreadItem
                        key={thread.id}
                        page={page}
                        thread={thread}
                        people={people}
                        today={today}
                        isActive={thread.id === activeId}
                        placeText={
                            thread.anchor?.quote ??
                            getPropertyName(thread.propertyId) ??
                            (editor === null ? null : readBlockText(editor, thread.blockId ?? null))
                        }
                        hasText={editor === null || !isAboutText(thread) || findThreadRange(editor.state, thread) !== null}
                        onOpen={() => onActiveChange(thread.id)}
                    />
                ))}
            </ul>
        )
    }

    return (
        <SidePane
            title={t('comment.title')}
            description={t('comment.description')}
            actions={hasComments(page) ? <NotifyMenu page={page} /> : undefined}
            onClose={onClose}>
            <SegmentedControl
                aria-label={t('comment.shelf')}
                variant='flush'
                isFullWidth
                options={STATES.map((value) => ({ value, label: t(`comment.state.${value}`) }))}
                value={state}
                onChange={setChosenState}
                className='h-9 shrink-0 border-s-0 border-b border-border'
            />
            <ScrollFrame data-slot='comment-list' className='flex-1' contentClassName='flex flex-col'>
                {draft === null || !canTalk ? null : renderDraft(draft)}
                {renderThreads()}
                <ListEnd
                    hasNextPage={hasNextPage}
                    isFetchingNextPage={isFetchingNextPage}
                    isFetchNextPageError={isFetchNextPageError}
                    onLoadMore={fetchNextPage}
                />
            </ScrollFrame>
            {canTalk && draft === null && state === 'open' ? (
                <div className='shrink-0 border-t border-border bg-card p-3.5'>
                    <CommentBox
                        label={t('comment.field')}
                        placeholder={placeholder}
                        submitLabel={t('comment.submit')}
                        people={people}
                        filesPageId={filesPageId}
                        onSubmit={(text) => begin({ blockId: null, anchor: null }, text, null)}
                    />
                </div>
            ) : null}
        </SidePane>
    )
}
