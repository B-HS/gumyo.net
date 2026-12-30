'use client'

import { useInfiniteQuery } from '@tanstack/react-query'
import { Download, Paperclip, PencilLine, Trash2 } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { badgeVariants } from '@sharpening/core/components/badge'
import { memoFilesQueryOptions } from '@entities/memo/file/file.query'
import type { MemoFile, MemoFileKind } from '@entities/memo/file/file.schema'
import { FileTile } from '@features/memo/attachment/file-tile'
import { useFileActions } from '@features/memo/attachment/use-file-actions'
import { ListEnd } from '@features/memo/list-end/list-end'
import { ActionContextMenu } from '@features/memo/memo-action/action-context-menu'
import type { MemoAction } from '@features/memo/memo-action/memo-action.type'
import { MemoLink } from '@features/memo/memo-link/memo-link'
import { openHref } from '@features/memo/memo-link/open-href'
import { MemoPane } from '@features/memo/memo-pane/memo-pane'
import { useMemoState } from '@features/memo/memo-store/use-memo-store'
import { usePageName } from '@features/memo/memo-store/use-page-name'
import { formatFileSize } from '@shared/lib/format-file-size'
import { APP_PATH } from '@shared/memo/constants/site'
import { createFileHref, createListHref, type MemoFilesView } from '@shared/memo/lib/memo-route'
import { EmptyState } from '@shared/ui/empty-state'
import { ListSkeleton } from '@shared/ui/list-skeleton'
import { LoadError } from '@shared/ui/load-error'
import { PageBarBack } from '@shared/ui/page-bar-back'
import { ConnectionStatus } from '@widgets/memo/list-pane/connection-status'
import type { MemoDialog } from '@widgets/memo/memo-dialogs/memo-dialog.type'

type FilesPaneProps = { view: MemoFilesView; selectedId: string | null; onDialogOpen: (dialog: MemoDialog) => void }

/** Scans only come from other apps so far, so they are only among all files. */
const SHOWN_KINDS = ['image', 'drawing', 'video', 'audio', 'pdf', 'file'] as const satisfies readonly MemoFileKind[]
const PICTURE_TYPE_PREFIX = 'image/'
const SKELETON_COUNT = 8

/** The strokes of a drawing are a file of their own, which means nothing to the user. */
const isShown = ({ kind, mimeType }: MemoFile) => kind !== 'drawing' || mimeType === null || mimeType.startsWith(PICTURE_TYPE_PREFIX)

/** The files of all memos, in the place of the list. The hub knows them, so they need a connection. */
export const FilesPane: FC<FilesPaneProps> = ({ view, selectedId, onDialogOpen }) => {
    const t = useTranslations('memo')
    const { pages, connection } = useMemoState()
    const getName = usePageName()
    const { download } = useFileActions()

    const kind = SHOWN_KINDS.find((shown) => shown === view.kind) ?? null
    const { data, isError, isFetchingNextPage, isFetchNextPageError, hasNextPage, refetch, fetchNextPage } = useInfiniteQuery(
        memoFilesQueryOptions(kind),
    )

    const files = (data?.pages ?? []).flatMap(({ items }) => items).filter(isShown)

    const listActions = (file: MemoFile): readonly MemoAction[] => [
        { key: 'download', label: t('fileDownload'), icon: <Download />, onSelect: () => void download(file.id, file.name) },
        { key: 'rename', label: t('rename'), icon: <PencilLine />, onSelect: () => onDialogOpen({ type: 'rename-file', file }) },
        {
            key: 'remove',
            label: t('fileRemoveEverywhere'),
            icon: <Trash2 />,
            isDestructive: true,
            onSelect: () => onDialogOpen({ type: 'remove-file', file }),
        },
    ]

    const renderContent = () => {
        if (data === undefined && isError)
            return <LoadError title={t('filesFailed')} description={t('filesFailedDescription')} retryLabel={t('retry')} onRetry={() => refetch()} />
        if (data === undefined) return <ListSkeleton label={t('files')} variant='double' count={SKELETON_COUNT} />
        if (files.length === 0 && !hasNextPage)
            return <EmptyState title={t('filesEmptyTitle')} description={t('filesEmptyDescription')} icon={<Paperclip />} />
        return (
            <div className='shrink-0 overflow-hidden'>
                <ul aria-label={t('files')} className='-me-px grid grid-cols-3 sm:max-md:grid-cols-5'>
                    {files.map((file) => {
                        const page = file.pageIds.map((id) => pages.get(id)).find((found) => found !== undefined)
                        const size = file.sizeBytes === null ? '' : formatFileSize(file.sizeBytes)

                        return (
                            <ActionContextMenu key={file.id} actions={listActions(file)}>
                                <li data-slot='file-tile' className='flex min-w-0 border-e border-b border-border bg-card'>
                                    <FileTile
                                        file={page === undefined || page.encryption === null ? file : { ...file, name: t('lock.file') }}
                                        href={createFileHref(file.pageIds[0] ?? '', view, file.id)}
                                        description={page === undefined ? size : getName(page)}
                                        isSelected={file.id === selectedId}
                                    />
                                </li>
                            </ActionContextMenu>
                        )
                    })}
                </ul>
            </div>
        )
    }

    return (
        <MemoPane
            label={t('files')}
            title={t('files')}
            lead={
                <div className='flex shrink-0 items-stretch md:hidden'>
                    <PageBarBack variant='icon' href={APP_PATH} label={t('backToFolders')} linkComponent={MemoLink} />
                </div>
            }
            status={
                connection === 'online' ? (
                    <span className='truncate text-2xs leading-normal text-muted-foreground tabular-nums'>
                        {data === undefined || hasNextPage ? null : t('countItem', { count: files.length })}
                    </span>
                ) : (
                    <ConnectionStatus />
                )
            }>
            <ul aria-label={t('fileKinds')} className='flex shrink-0 flex-wrap gap-1.5 border-b border-border bg-muted/20 px-3.5 py-2'>
                {[null, ...SHOWN_KINDS].map((value) => (
                    <li key={value ?? 'all'} className='flex'>
                        <button
                            type='button'
                            aria-pressed={value === kind}
                            onClick={() => openHref(createListHref({ type: 'files', kind: value }), 'replaceState')}
                            className={badgeVariants({ variant: value === kind ? 'default' : 'outline' })}>
                            {value === null ? t('fileKindAll') : t(`condition.attachmentKind.${value}`)}
                        </button>
                    </li>
                ))}
            </ul>
            {renderContent()}
            <ListEnd
                hasNextPage={hasNextPage}
                isFetchingNextPage={isFetchingNextPage}
                isFetchNextPageError={isFetchNextPageError}
                onLoadMore={fetchNextPage}
            />
        </MemoPane>
    )
}
