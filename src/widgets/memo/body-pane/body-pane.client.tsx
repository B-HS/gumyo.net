'use client'

import type { Editor } from '@tiptap/core'
import {
    ArchiveRestore,
    Ellipsis,
    FileText,
    Globe,
    History,
    LockOpen,
    Maximize2,
    MessageSquare,
    Palette,
    Sparkles,
    Star,
    TextSearch,
    UserPlus,
    Users,
} from 'lucide-react'
import { useTranslations } from 'next-intl'
import dynamic from 'next/dynamic'
import { Popover as PopoverParts } from 'radix-ui'
import { type FC, type KeyboardEvent, type MouseEvent, type ReactNode, useEffect, useState } from 'react'
import { Button } from '@sharpening/core/components/button'
import { Popover, PopoverContent } from '@sharpening/core/components/popover'
import { cn } from '@sharpening/core/lib/cn'
import { canEdit as mayEdit, canShare, hasRole } from '@entities/memo/access/page-rights'
import type { ThreadPlace } from '@entities/memo/comment/comment.schema'
import { getPageLayout } from '@entities/memo/database/page-layout'
import type { MemoPage } from '@entities/memo/page/page.schema'
import { getPageHref } from '@entities/memo/page/page-href'
import { isMemoTemplate, isOwn, listWayUp } from '@entities/memo/page/page-tree'
import { ShareNotice } from '@features/memo/access/share-notice'
import { type QuotedPart, showQuotedPart } from '@features/memo/ask/quoted-part'
import { PageBacklinks } from '@features/memo/backlink/page-backlinks'
import { PageConnections } from '@features/memo/connection/page-connections'
import { readPressedThread } from '@features/memo/comment/thread-element'
import type { MarkedThreads } from '@features/memo/comment/thread-marks'
import { hasComments } from '@features/memo/comment/use-threads'
import { PinnedProperties } from '@features/memo/database/pinned-properties'
import { RowProperties } from '@features/memo/database/row-properties'
import type { InsertKind } from '@features/memo/attachment/insert-kind'
import { EmbeddedDatabaseContext } from '@features/memo/embedded-database/embedded-database-context'
import { FindBar } from '@features/memo/find/find-bar'
import { useMemoCommands } from '@features/memo/memo-commands/use-memo-commands'
import { MemoLink } from '@features/memo/memo-link/memo-link'
import { useAddressedBlock } from '@features/memo/memo-link/use-addressed-block'
import { openHref } from '@features/memo/memo-link/open-href'
import { MemoPane } from '@features/memo/memo-pane/memo-pane'
import { useMemoState, useMemoStore } from '@features/memo/memo-store/use-memo-store'
import { usePageName } from '@features/memo/memo-store/use-page-name'
import { PageIcon } from '@features/memo/page-icon/page-icon'
import { PageContents } from '@features/memo/page-look/page-contents'
import { PageCover } from '@features/memo/page-look/page-cover'
import { PageLookForm } from '@features/memo/page-look/page-look-form'
import { PagePaper } from '@features/memo/page-look/page-paper'
import { PeopleProvider } from '@features/memo/people/people-context'
import { PeerFaces } from '@features/memo/presence/peer-faces'
import { usePeers } from '@features/memo/presence/use-peers'
import { PublicationNotice } from '@features/memo/publication/publication-notice'
import { startText } from '@features/memo/body-editor/start-text'
import { TitleField } from '@features/memo/title-field/title-field'
import { createEventChannel } from '@features/rich-text/create-event-channel'
import { useToday } from '@shared/hooks/use-today'
import { createDatabaseHref, createListHref, createPageHref, type MemoListView } from '@shared/memo/lib/memo-route'
import { ActionMenu } from '@shared/ui/action-menu'
import { BarButton } from '@shared/ui/bar-button'
import { BarIconButton } from '@shared/ui/bar-icon-button'
import { CloseBarButton } from '@shared/ui/close-bar-button'
import { EmptyState } from '@shared/ui/empty-state'
import { ListSkeleton } from '@shared/ui/list-skeleton'
import { PageBarBack } from '@shared/ui/page-bar-back'
import { PageBarTrail } from '@shared/ui/page-bar-trail'
import { ScrollFrame } from '@shared/ui/scroll-frame.client'
import { useMemoTemplates } from '@features/memo/memo-commands/use-memo-templates'
import { MemoBody } from '@widgets/memo/body-pane/memo-body.client'
import { PageCheckLine } from '@widgets/memo/body-pane/page-check-line.client'
import { PageTimes } from '@widgets/memo/body-pane/page-times.client'
import { SaveStatus } from '@widgets/memo/body-pane/save-status'
import { SiblingMenu } from '@widgets/memo/body-pane/sibling-menu.client'
import type { MemoDialog } from '@widgets/memo/memo-dialogs/memo-dialog.type'
import { usePageActions } from '@widgets/memo/memo-dialogs/use-page-actions'

/** The database that a row is open from, and whether the database is still there beside it. */
export type RowPlace = { databaseHref: string; isBeside: boolean }

/** What people say about the page, which stands beside it. */
export type PageTalk = MarkedThreads & {
    isOpen: boolean
    onToggle: () => void
    onOpen: (threadId: string) => void
    onStart: (place: ThreadPlace) => void
    onEditorChange: (editor: Editor | null) => void
}

type BodyPaneProps = {
    view: MemoListView
    pageId: string | null
    /** The text shows this file first. */
    openedFileId: string | null
    /** The part that an answer is from, which the text shows first and in color. */
    quotedPart: QuotedPart | null
    /** Where the page is a row that is open without the list of memos. */
    rowPlace: RowPlace | null
    /** `null` where there is no room for comments. */
    talk: PageTalk | null
    isAsking: boolean
    /** `null` where the button for questions is in the header of the app. */
    onAskToggle: (() => void) | null
    onDialogOpen: (dialog: MemoDialog) => void
}

const FIND_KEY = 'f'

const ToolbarSpace: FC = () => <div className='h-9 shrink-0 border-b border-border bg-muted/30' />

const BodyToolbar = dynamic(() => import('@features/memo/body-editor/body-toolbar').then((module) => module.BodyToolbar), {
    loading: () => <ToolbarSpace />,
})
const EmbeddedDatabase = dynamic(() => import('@widgets/memo/database-pane/embedded-database.client').then((module) => module.EmbeddedDatabase))
const BodyKeyboardBar = dynamic(() => import('@features/memo/body-editor/body-keyboard-bar').then((module) => module.BodyKeyboardBar))
const InsertTools = dynamic(() => import('@features/memo/attachment/insert-tools').then((module) => module.InsertTools))
const BodyCount = dynamic(() => import('@features/memo/body-editor/body-count').then((module) => module.BodyCount))

/** The memo that is open, or a word on why there is none. */
export const BodyPane: FC<BodyPaneProps> = ({ view, pageId, openedFileId, quotedPart, rowPlace, talk, isAsking, onAskToggle, onDialogOpen }) => {
    const [editor, setEditor] = useState<Editor | null>(null)
    const [syncedEditor, setSyncedEditor] = useState<Editor | null>(null)
    const [isLinkOpen, setIsLinkOpen] = useState(false)
    const [isLookOpen, setIsLookOpen] = useState(false)
    /** The memo that is searched. Each new object starts over with the words that are chosen in the text. */
    const [search, setSearch] = useState<{ pageId: string; count: number } | null>(null)
    const [insertRequests] = useState(() => createEventChannel<InsertKind>())

    const t = useTranslations('memo')
    const { vault } = useMemoStore()
    const {
        status,
        isComplete,
        pages,
        sources,
        settings: { client, firstLine },
        vault: { openIds },
    } = useMemoState()
    const { rename, toggleFavorite, toggleReadOnly, restore } = useMemoCommands()
    const { listBodyActions, listTrashActions } = usePageActions(onDialogOpen)
    const { createFrom } = useMemoTemplates()
    const getName = usePageName()
    const today = useToday() ?? ''
    const page = pageId === null ? undefined : pages.get(pageId)
    const peers = usePeers(page)
    const blockId = useAddressedBlock()

    useEffect(() => {
        if (editor === null || openedFileId === null) return
        const element = editor.view.dom.querySelector(`[data-file-id="${openedFileId}"]`)
        element?.scrollIntoView({ block: 'center' })
    }, [editor, openedFileId])

    useEffect(() => {
        if (editor === null || quotedPart === null || quotedPart.pageId !== pageId) return
        return showQuotedPart(editor.view.dom, quotedPart)
    }, [editor, pageId, quotedPart])

    useEffect(() => {
        if (editor === null || pageId === null || blockId === null) return
        return showQuotedPart(editor.view.dom, { pageId, blockId, quote: null })
    }, [editor, pageId, blockId])

    const isBeside = rowPlace?.isBeside === true
    const lead = isBeside ? null : (
        <div className={cn('flex shrink-0 items-stretch', rowPlace === null && 'min-[53rem]:hidden')}>
            <PageBarBack
                variant='icon'
                href={rowPlace?.databaseHref ?? createListHref(view)}
                label={t(rowPlace === null ? 'backToList' : 'database.back')}
                linkComponent={MemoLink}
            />
        </div>
    )

    if (page === undefined) {
        const isPending = status === 'loading' || (status === 'ready' && !isComplete)
        const createNotice = (): ReactNode => {
            if (pageId === null) return <EmptyState title={t('notChosenTitle')} description={t('notChosenDescription')} icon={<FileText />} />
            if (isPending) return <ListSkeleton label={t('bodyLabel')} />
            return (
                <EmptyState
                    title={t('memoUnknownTitle')}
                    description={t('memoUnknownDescription')}
                    icon={<FileText />}
                    action={
                        <Button type='button' variant='outline' onClick={() => onDialogOpen({ type: 'request-access', pageId })}>
                            <UserPlus aria-hidden='true' />
                            {t('share.request')}
                        </Button>
                    }
                />
            )
        }

        return (
            <MemoPane label={t('bodyLabel')} lead={lead}>
                {createNotice()}
            </MemoPane>
        )
    }

    const isTrashed = page.trashedAt !== null
    const isLocked = page.encryption !== null
    const isFavorite = page.favoritePosition !== null
    const historyHref = createPageHref(page.id, view, '')
    const canEdit = !isTrashed && !page.isReadOnly && mayEdit(page)
    /** The hub shows what was done with a page only to those who can change it. */
    const hasHistory = !isLocked && mayEdit(page)
    const isClosed = page.encryption !== null && !openIds.has(page.encryption.keyId)
    const canWrite = canEdit && !isClosed

    /** The text that the cursor is in, which is that of another memo in a copy of a synced block. */
    const writtenEditor = syncedEditor ?? editor
    const canTalk = talk !== null && hasComments(page) && hasRole(page, 'commenter')
    /** What is said about a synced copy belongs to the memo of the original. */
    const toolProps = {
        isLinkOpen,
        onLinkOpenChange: setIsLinkOpen,
        onInsertRequest: insertRequests.emit,
        onCommentRequest: canTalk && syncedEditor === null ? talk.onStart : undefined,
    }

    const handleEditorChange = (next: Editor | null) => {
        setEditor(next)
        talk?.onEditorChange(next)
    }

    /** A press below the text goes on writing at its end. */
    const handleSpacePress = (event: MouseEvent<HTMLElement>) => {
        if (event.target !== event.currentTarget || editor === null || !editor.isEditable) return
        event.preventDefault()
        const last = editor.state.doc.lastChild
        if (last?.type.name === 'paragraph') editor.commands.focus('end')
        else editor.chain().insertContentAt(editor.state.doc.content.size, { type: 'paragraph' }).focus('end').run()
    }

    const handleThreadPress = ({ target }: MouseEvent<HTMLElement>) => {
        const threadId = readPressedThread(target)
        if (threadId !== null) talk?.onOpen(threadId)
    }

    const openFind = () => setSearch({ pageId: page.id, count: (search?.count ?? 0) + 1 })

    /** The browser itself finds nothing in what is folded, and replaces nothing. */
    const handleKeyDown = (event: KeyboardEvent<HTMLElement>) => {
        const { metaKey, ctrlKey, shiftKey, altKey, key } = event
        if (editor === null || !(metaKey || ctrlKey) || shiftKey || altKey || key.toLowerCase() !== FIND_KEY) return
        event.preventDefault()
        openFind()
    }

    const source = page.sourceId === null ? undefined : sources.get(page.sourceId)
    const database = source === undefined ? undefined : pages.get(source.databaseId)
    const isStructureLocked = !canEdit || database === undefined || database.isReadOnly || !mayEdit(database)
    const hasSideProperties = source !== undefined && !isBeside && getPageLayout(source).place === 'side'
    const propertyTalk = talk === null || !hasComments(page) ? null : { ...talk, onStart: canTalk ? talk.onStart : undefined }
    const toCrumb = (crumb: MemoPage) => ({ label: getName(crumb), href: getPageHref(crumb, view) })
    const crumbs = isTrashed
        ? [{ label: t('trash'), href: createListHref({ type: 'trash' }) }]
        : listWayUp(pages, page.parentId).toReversed().map(toCrumb)

    const lookAction = { key: 'look', label: t('look.title'), icon: <Palette />, onSelect: () => setIsLookOpen(true) }
    const openIconDialog = () => onDialogOpen({ type: 'page-icon', page })
    const findActions = editor === null ? [] : [{ key: 'find', label: t('find.open'), icon: <TextSearch />, onSelect: openFind }]

    return (
        <MemoPane
            label={t('bodyLabel')}
            lead={lead}
            scrollKey={page.id}
            toolbar={
                <>
                    {canWrite ? (
                        <div className='max-md:hidden print:hidden'>
                            {writtenEditor === null ? <ToolbarSpace /> : <BodyToolbar editor={writtenEditor} {...toolProps} />}
                        </div>
                    ) : null}
                    {editor === null || search?.pageId !== page.id ? null : (
                        <FindBar key={search.count} editor={editor} onClose={() => setSearch(null)} />
                    )}
                </>
            }
            phoneBar={canWrite && writtenEditor !== null ? <BodyKeyboardBar editor={writtenEditor} {...toolProps} /> : null}
            trail={
                <>
                    <PageBarTrail
                        label={t('bodyLabel')}
                        items={isBeside ? [{ label: getName(page) }] : [...crumbs, { label: getName(page) }]}
                        linkComponent={MemoLink}
                        className='max-md:flex'
                    />
                    {isBeside ? null : <SiblingMenu page={page} view={view} />}
                </>
            }
            end={
                isTrashed ? (
                    <>
                        <ActionMenu
                            trigger={
                                <BarIconButton isWide label={t('more')}>
                                    <Ellipsis aria-hidden='true' />
                                </BarIconButton>
                            }
                            items={listTrashActions(page).slice(1)}
                        />
                        <BarButton label={t('restore')} icon={<ArchiveRestore />} onClick={() => restore(page)} />
                    </>
                ) : (
                    <>
                        <PeerFaces peers={peers} className='flex shrink-0 items-center gap-1 px-2.5 print:hidden' />
                        {isLocked && !isClosed ? (
                            <BarIconButton isWide label={t('lock.close')} onClick={() => void vault.close()}>
                                <LockOpen aria-hidden='true' />
                            </BarIconButton>
                        ) : null}
                        {onAskToggle === null || isBeside || isLocked || !isOwn(page) ? null : (
                            <BarIconButton isWide label={t('ask')} isActive={isAsking} shortcut={{ shortcutKey: 'J' }} onClick={onAskToggle}>
                                <Sparkles aria-hidden='true' />
                            </BarIconButton>
                        )}
                        {talk === null || !hasComments(page) ? null : (
                            <BarIconButton
                                isWide
                                label={t('comment.title')}
                                text={
                                    talk.threads.length === 0 ? undefined : (
                                        <span className='font-mono text-2xs tabular-nums'>{talk.threads.length}</span>
                                    )
                                }
                                isActive={talk.isOpen}
                                onClick={talk.onToggle}>
                                <MessageSquare aria-hidden='true' />
                            </BarIconButton>
                        )}
                        {isBeside ? (
                            <BarIconButton isWide label={t('database.openWhole')} href={createDatabaseHref(page.id)} linkComponent={MemoLink}>
                                <Maximize2 aria-hidden='true' />
                            </BarIconButton>
                        ) : (
                            <BarIconButton
                                isWide
                                label={t('history')}
                                href={historyHref}
                                linkComponent={MemoLink}
                                className={cn('max-md:hidden', !hasHistory && 'hidden')}>
                                <History aria-hidden='true' />
                            </BarIconButton>
                        )}
                        <BarIconButton
                            isWide
                            label={t(isFavorite ? 'favoriteRemove' : 'favoriteAdd')}
                            onClick={() => toggleFavorite(page)}
                            className={cn(isFavorite && 'text-foreground')}>
                            <Star aria-hidden='true' className={cn(isFavorite && 'fill-current')} />
                        </BarIconButton>
                        <Popover open={isLookOpen} onOpenChange={setIsLookOpen}>
                            <PopoverParts.Anchor asChild>
                                <div className='flex items-stretch'>
                                    <ActionMenu
                                        trigger={
                                            <BarIconButton isWide label={t('more')}>
                                                <Ellipsis aria-hidden='true' />
                                            </BarIconButton>
                                        }
                                        items={[...findActions, lookAction, ...listBodyActions(page, view)]}
                                    />
                                </div>
                            </PopoverParts.Anchor>
                            <PopoverContent
                                align='end'
                                aria-label={t('look.title')}
                                onFocusOutside={(event) => event.preventDefault()}
                                className='flex max-h-(--radix-popover-content-available-height) w-80 max-w-[calc(100vw-1rem)] flex-col p-0'>
                                <ScrollFrame>
                                    <PageLookForm page={page} isEditable={canEdit} onIconPress={openIconDialog} />
                                </ScrollFrame>
                            </PopoverContent>
                        </Popover>
                        <BarButton
                            label={t(page.isPublished ? 'published' : 'share.title')}
                            icon={page.isPublished ? <Globe /> : <Users />}
                            onClick={() => onDialogOpen({ type: 'share', page, tab: page.isPublished ? 'web' : 'people' })}
                            className={cn('max-md:hidden', (isBeside || !canShare(page)) && 'hidden')}
                        />
                        {isBeside ? <CloseBarButton label={t('close')} onClick={() => openHref(rowPlace.databaseHref)} /> : null}
                    </>
                )
            }
            status={
                <>
                    {editor === null ? null : <BodyCount editor={editor} />}
                    <SaveStatus>
                        <PageTimes page={page} today={today} />
                    </SaveStatus>
                </>
            }>
            <PagePaper page={page}>
                <PageCover cover={page.cover} />
                {editor === null || client.showsContents !== true ? null : <PageContents editor={editor} />}
                <article
                    onMouseDown={handleSpacePress}
                    onClick={handleThreadPress}
                    onKeyDown={handleKeyDown}
                    className={cn(
                        'mx-auto flex w-full max-w-3xl flex-1 flex-col gap-4 px-4 py-6 md:px-8 md:py-8',
                        hasSideProperties && 'xl:relative xl:max-w-5xl xl:pe-88',
                        page.style?.isWide === true && 'max-w-none xl:max-w-none',
                    )}>
                    <header className='flex flex-col gap-2'>
                        {isTrashed ? null : <PublicationNotice page={page} />}
                        {isTrashed ? null : <ShareNotice page={page} onOpen={() => onDialogOpen({ type: 'share', page, tab: 'people' })} />}
                        {page.icon === null ? null : (
                            <Button
                                type='button'
                                variant='ghost'
                                aria-label={t('icon.choose')}
                                disabled={!canEdit}
                                onClick={openIconDialog}
                                className='-ms-1.5 size-12 self-start p-0 disabled:opacity-100'>
                                <PageIcon icon={page.icon} className='size-9' />
                            </Button>
                        )}
                        {canEdit ? (
                            <TitleField
                                key={page.id}
                                title={page.title}
                                label={t('titleLabel')}
                                placeholder={t('nameless')}
                                isNew={page.seq === 0 && page.title === ''}
                                onSave={(title) => rename(page, title)}
                                onEnter={() => editor !== null && startText(editor, firstLine)}
                            />
                        ) : (
                            <h1 className='text-xl leading-snug font-semibold tracking-tight wrap-anywhere md:text-2xl'>{getName(page)}</h1>
                        )}
                        {page.isReadOnly && !isTrashed && !isLocked && page.kind === 'page' ? (
                            <p className='flex flex-wrap items-center gap-x-3 gap-y-1 text-2xs leading-normal text-muted-foreground'>
                                {t('readOnly.notice')}
                                {mayEdit(page) ? (
                                    <Button type='button' variant='link' size='xs' className='px-0' onClick={() => toggleReadOnly(page)}>
                                        {t('readOnly.take')}
                                    </Button>
                                ) : null}
                            </p>
                        ) : null}
                        {page.archivedAt !== null && !isTrashed ? (
                            <p className='text-2xs leading-normal text-muted-foreground'>{t('archiveNotice')}</p>
                        ) : null}
                        {isTrashed ? <p className='text-2xs leading-normal text-muted-foreground'>{t('trashNotice')}</p> : null}
                        <PageCheckLine
                            page={page}
                            today={today}
                            onOpen={isTrashed || !mayEdit(page) ? undefined : () => onDialogOpen({ type: 'page-check', page })}
                        />
                        {page.isTemplate ? (
                            <p className='flex flex-wrap items-center gap-x-3 gap-y-1 border-s border-signal ps-2.5 text-2xs leading-normal text-muted-foreground'>
                                {t(isMemoTemplate(page) ? 'template.notice' : 'database.templateNotice')}
                                {isMemoTemplate(page) ? (
                                    <Button
                                        type='button'
                                        variant='link'
                                        size='xs'
                                        className='px-0'
                                        onClick={() => void createFrom(page, null, { type: 'all' })}>
                                        {t('template.use')}
                                    </Button>
                                ) : null}
                            </p>
                        ) : null}
                    </header>
                    {source === undefined ? null : (
                        <PeopleProvider page={database}>
                            <PinnedProperties page={page} source={source} isEditable={canEdit} isLocked={isStructureLocked} talk={propertyTalk} />
                            <RowProperties
                                page={page}
                                source={source}
                                isEditable={canEdit}
                                isLocked={isStructureLocked}
                                talk={propertyTalk}
                                onLayoutOpen={() => onDialogOpen({ type: 'page-layout', source })}
                                className={cn(hasSideProperties && 'xl:absolute xl:end-8 xl:top-8 xl:w-72')}
                                onPropertyOpen={(property) => onDialogOpen({ type: 'property', source, property, view: null })}
                            />
                        </PeopleProvider>
                    )}
                    {isTrashed ? null : <PageConnections page={page} onFileOpen={(file) => onDialogOpen({ type: 'stored-file', file })} />}
                    <EmbeddedDatabaseContext value={(place) => <EmbeddedDatabase {...place} key={place.blockId} onDialogOpen={onDialogOpen} />}>
                        <MemoBody
                            key={`${page.id}:${isLocked}`}
                            page={page}
                            isEditable={canEdit}
                            onEditorChange={handleEditorChange}
                            onSyncedEditorChange={setSyncedEditor}
                            onLinkRequest={() => setIsLinkOpen(true)}
                            onInsertRequest={insertRequests.emit}
                            onMoveRequest={(blockIds) => onDialogOpen({ type: 'move-blocks', page, blockIds })}
                            onEventRequest={(day) => onDialogOpen({ type: 'new-event', day, page: isLocked ? null : page })}
                            onCommentRequest={canTalk ? talk.onStart : undefined}
                            marked={talk}
                            peers={peers}
                        />
                    </EmbeddedDatabaseContext>
                    {isTrashed || page.seq === 0 ? null : <PageBacklinks key={page.id} page={page} />}
                    {canWrite && writtenEditor !== null ? <InsertTools editor={writtenEditor} pageId={page.id} requests={insertRequests} /> : null}
                </article>
            </PagePaper>
        </MemoPane>
    )
}
