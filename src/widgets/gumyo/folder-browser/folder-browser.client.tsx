'use client'

import { useQuery } from '@tanstack/react-query'
import { Ellipsis, Files, Folder, FolderPlus } from 'lucide-react'
import Link from 'next/link'
import { type FC, useRef, useState } from 'react'
import { Button } from '@sharpening/core/components/button'
import { DRIVE_ROOT_FOLDER_ID } from '@entities/drive/drive.constant'
import { getFolderPath, listChildFolders, sumFolderContents } from '@entities/drive/drive.folder'
import { folderTreeQueryOptions } from '@entities/drive/drive.query'
import type { DriveFolderContent } from '@entities/drive/drive.type'
import { ListFooter } from '@features/gumyo/list-footer/list-footer'
import { RecordMissing } from '@features/gumyo/record-detail/record-missing'
import { ResourceTable } from '@features/gumyo/resource-table/resource-table'
import type { ResourceTableColumn } from '@features/gumyo/resource-table/resource-table.type'
import { createListHref } from '@shared/gumyo/lib/list-query'
import { formatFileSize } from '@shared/lib/format-file-size'
import { ActionMenu } from '@shared/ui/action-menu'
import { BarButton } from '@shared/ui/bar-button'
import { FilterBar } from '@shared/ui/filter-bar'
import { formatCount } from '@shared/ui/format-count'
import { PageBarTrail } from '@shared/ui/page-bar-trail'
import { Timestamp } from '@shared/ui/timestamp'
import { ConsolePage } from '@widgets/gumyo/console-page/console-page'
import { type FolderAction, FolderActions } from '@widgets/gumyo/folder-browser/folder-actions.client'

type FolderBrowserProps = {
    userId: string
    /** Folder in the address. Without it the top level is open. */
    folderId: string | undefined
}

const PATHNAME = '/manage/drive/folders'
const ASSETS_PATHNAME = '/manage/drive/assets'
const ROOT_NAME = '맨 위'
const NUMBER_CLASS_NAME = 'font-mono text-2xs whitespace-nowrap tabular-nums'

const createFolderHref = (folderId: string) => createListHref(PATHNAME, { folderId }, {})
const createAssetsHref = (folderId: string) => createListHref(ASSETS_PATHNAME, { folderId }, {})

export const FolderBrowser: FC<FolderBrowserProps> = ({ userId, folderId }) => {
    const contentRef = useRef<HTMLDivElement>(null)

    const [action, setAction] = useState<FolderAction | null>(null)
    const [actionKey, setActionKey] = useState(0)
    const [isActionOpen, setIsActionOpen] = useState(false)

    const { data: folders, isError, refetch } = useQuery(folderTreeQueryOptions(userId))

    const parentId = folderId ?? null
    const path = getFolderPath(folders ?? [], parentId)
    const rows = folders ? listChildFolders(folders, parentId) : undefined
    const isMissing = folders !== undefined && parentId !== null && path.length === 0
    const trailItems = [
        { label: ROOT_NAME, href: parentId === null ? undefined : PATHNAME },
        ...path.map(({ id, name }) => ({ label: name, href: id === parentId ? undefined : createFolderHref(id) })),
    ]

    const openAction = (nextAction: FolderAction) => {
        setAction(nextAction)
        setActionKey((key) => key + 1)
        setIsActionOpen(true)
    }

    const handleRemovedCloseFocus = (event: Event) => {
        if (action === null || action.kind === 'create') return

        event.preventDefault()
        const button = contentRef.current?.querySelector<HTMLElement>(`[data-folder-menu='${CSS.escape(action.folder.id)}']`)
        const table = contentRef.current?.querySelector<HTMLElement>('[data-slot=resource-table]')
        ;(button ?? table)?.focus()
    }

    const columns: readonly ResourceTableColumn<DriveFolderContent>[] = [
        {
            key: 'name',
            label: '이름',
            isPriority: true,
            render: ({ id, name }) => (
                <Link
                    href={createFolderHref(id)}
                    title={name}
                    prefetch={false}
                    className='block max-w-40 truncate leading-normal font-medium whitespace-pre underline-offset-4 hover:underline md:max-w-lg'>
                    {name}
                </Link>
            ),
        },
        {
            key: 'assets',
            label: '파일 수',
            align: 'end',
            isPriority: true,
            className: NUMBER_CLASS_NAME,
            render: ({ id, name, assetCount }) => (
                <Link
                    href={createAssetsHref(id)}
                    prefetch={false}
                    aria-label={`${name} 파일 ${formatCount(assetCount)}개 보기`}
                    className='underline-offset-4 hover:underline'>
                    {formatCount(assetCount)}
                </Link>
            ),
        },
        {
            key: 'totalAssets',
            label: '하위까지 파일 수',
            align: 'end',
            className: NUMBER_CLASS_NAME,
            render: ({ id }) => formatCount(sumFolderContents(folders ?? [], [id]).assetCount),
        },
        {
            key: 'totalSize',
            label: '하위까지 크기',
            align: 'end',
            className: NUMBER_CLASS_NAME,
            render: ({ id }) => formatFileSize(sumFolderContents(folders ?? [], [id]).sizeBytes),
        },
        { key: 'createdAt', label: '만든 날', render: ({ createdAt }) => <Timestamp value={createdAt} format='date' /> },
        {
            key: 'menu',
            label: '메뉴',
            isPriority: true,
            className: 'w-10 px-0! text-center',
            render: (folder) => (
                <ActionMenu
                    trigger={
                        <Button
                            variant='ghost'
                            size='bar-icon'
                            aria-label={`${folder.name} 메뉴`}
                            data-folder-menu={folder.id}
                            className='w-10 text-muted-foreground hover:text-foreground'>
                            <Ellipsis aria-hidden='true' />
                        </Button>
                    }
                    items={[
                        { key: 'rename', label: '이름 바꾸기', onSelect: () => openAction({ kind: 'rename', folder }) },
                        { key: 'move', label: '이동', onSelect: () => openAction({ kind: 'move', folder }) },
                        { key: 'delete', label: '삭제', isDestructive: true, onSelect: () => openAction({ kind: 'delete', folder }) },
                    ]}
                />
            ),
        },
    ]

    return (
        <>
            <ConsolePage
                title='폴더'
                scrollKey={folderId}
                end={
                    isMissing ? null : (
                        <>
                            <BarButton
                                label='이 폴더의 파일'
                                icon={<Files />}
                                isCollapsible
                                href={createAssetsHref(folderId ?? DRIVE_ROOT_FOLDER_ID)}
                            />
                            <BarButton
                                label='새 폴더'
                                icon={<FolderPlus />}
                                tone='primary'
                                disabled={folders === undefined}
                                onClick={() => openAction({ kind: 'create' })}
                            />
                        </>
                    )
                }
                toolbar={
                    isMissing ? null : (
                        <FilterBar>
                            <PageBarTrail
                                label='폴더 경로'
                                items={trailItems}
                                className='flex shrink-0 items-center px-3.5 max-md:flex [&_li]:max-w-60 [&_li]:shrink-0'
                            />
                        </FilterBar>
                    )
                }
                bottom={
                    isMissing ? null : (
                        <ListFooter pathname={PATHNAME} query={{ folderId }} pagination={rows && { total: rows.length }} hasFailed={isError} />
                    )
                }>
                {isMissing ? (
                    <RecordMissing title='없는 폴더입니다' listHref={PATHNAME} listLabel='맨 위로' headingTag='h2' />
                ) : (
                    <div ref={contentRef} className='flex grow flex-col'>
                        <ResourceTable
                            pathname={PATHNAME}
                            query={{}}
                            label='폴더 목록'
                            columns={columns}
                            rows={rows}
                            getRowId={({ id }) => id}
                            getRowName={({ name }) => name}
                            empty={{ title: '폴더가 없습니다', icon: <Folder /> }}
                            hasFailed={isError}
                            onRetry={() => refetch()}
                        />
                    </div>
                )}
            </ConsolePage>
            {action && folders ? (
                <FolderActions
                    key={actionKey}
                    userId={userId}
                    folders={folders}
                    parentId={parentId}
                    rootName={ROOT_NAME}
                    action={action}
                    open={isActionOpen}
                    onOpenChange={setIsActionOpen}
                    onRemovedCloseAutoFocus={handleRemovedCloseFocus}
                />
            ) : null}
        </>
    )
}
