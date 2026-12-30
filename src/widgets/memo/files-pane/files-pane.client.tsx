'use client'

import { useInfiniteQuery } from '@tanstack/react-query'
import { Download, Paperclip, PencilLine, Trash2 } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { memoFilesQueryOptions } from '@entities/memo/file/file.query'
import type { MemoFile, MemoFileKind } from '@entities/memo/file/file.schema'
import { FileTile } from '@features/memo/attachment/file-tile'
import { useFileActions } from '@features/memo/attachment/use-file-actions'
import { ListEnd } from '@features/memo/list-end/list-end'
import { ActionContextMenu } from '@features/memo/memo-action/action-context-menu'
import type { MemoAction } from '@features/memo/memo-action/memo-action.type'
import { openHref } from '@features/memo/memo-link/open-href'
import { FilterChips } from '@features/memo/memo-pane/filter-chips'
import { MemoPane } from '@features/memo/memo-pane/memo-pane'
import { PaneBack } from '@features/memo/memo-pane/pane-back'
import { PaneStatus } from '@features/memo/memo-pane/pane-status'
import { UnloadedList } from '@features/memo/memo-pane/unloaded-list'
import { useMemoState } from '@features/memo/memo-store/use-memo-store'
import { usePageName } from '@features/memo/memo-store/use-page-name'
import { formatFileSize } from '@shared/lib/format-file-size'
import { createFileHref, createListHref, type MemoFilesView } from '@shared/memo/lib/memo-route'
import { EmptyState } from '@shared/ui/empty-state'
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
    const { pages } = useMemoState()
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
        if (data === undefined)
            return (
                <UnloadedList
                    label={t('files')}
                    variant='double'
                    count={SKELETON_COUNT}
                    isError={isError}
                    failure={{ title: t('filesFailed'), description: t('filesFailedDescription') }}
                    onRetry={refetch}
                />
            )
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
            lead={<PaneBack />}
            status={<PaneStatus>{data === undefined || hasNextPage ? null : t('countItem', { count: files.length })}</PaneStatus>}>
            <FilterChips
                label={t('fileKinds')}
                options={[
                    { value: null, label: t('fileKindAll') },
                    ...SHOWN_KINDS.map((value) => ({ value, label: t(`condition.attachmentKind.${value}`) })),
                ]}
                value={kind}
                onChange={(value) => openHref(createListHref({ type: 'files', kind: value }), 'replaceState')}
            />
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
