'use client'

import { useQuery } from '@tanstack/react-query'
import { FolderOpen, FolderPlus, RotateCw } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { type ComponentProps, type FC, useRef, useState } from 'react'
import { toast } from 'sonner'
import {
    DropdownMenu,
    DropdownMenuCheckboxItem,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@sharpening/core/components/dropdown-menu'
import { useAddFolderItems, useCreateFolder, useRemoveFolderItems } from '@entities/rbms/folder/folder.query'
import { foldersContainingQueryOptions, foldersQueryOptions } from '@entities/rbms/folder/folder.query-options'
import { FOLDER_LIMIT, type FolderItemInput, type FolderMetaInput, type FolderSummary } from '@entities/rbms/folder/folder.schema'
import { useFolderErrorMessage } from '@entities/rbms/folder/use-folder-error-message'
import { FolderMetaDialog } from '@features/rbms/folder/folder-meta-dialog'
import { Link } from '@shared/i18n/navigation'
import { FOLDERS_PATH } from '@shared/rbms/constants/route'
import { ScrollFrame } from '@shared/ui/scroll-frame.client'
import { FolderMenuButton } from '@widgets/rbms/add-to-folder-menu/folder-menu-button'

type FolderChoiceMenuProps = Pick<ComponentProps<typeof FolderMenuButton>, 'placement'> & {
    chart: FolderItemInput
    chartLabel: string
    level?: string
}

const EMPTY_META: FolderMetaInput = { name: '', description: '' }

/** The folders of the player with a check for those that hold the chart. The menu stays open, so that several can be changed. */
export const FolderChoiceMenu: FC<FolderChoiceMenuProps> = ({ placement, chart, chartLabel, level }) => {
    const triggerRef = useRef<HTMLButtonElement>(null)

    const [isOpen, setIsOpen] = useState(false)
    const [isCreateOpen, setIsCreateOpen] = useState(false)
    const [isToggling, setIsToggling] = useState(false)

    const t = useTranslations('browse.folder.addMenu')
    const tUi = useTranslations('ui')
    const getFolderErrorMessage = useFolderErrorMessage()
    const folderList = useQuery({ ...foldersQueryOptions(), enabled: isOpen })
    const containing = useQuery({ ...foldersContainingQueryOptions(chart.md5), enabled: isOpen })
    const addItems = useAddFolderItems()
    const removeItems = useRemoveFolderItems()
    const createFolder = useCreateFolder()

    const folders = folderList.data ?? []
    const containingIds = new Set(containing.data)
    const isReady = folderList.data !== undefined && containing.data !== undefined
    const isFailed = folderList.isLoadingError || containing.isLoadingError
    const isChanging = isToggling || addItems.isPending

    const toggleFolder = async ({ id: folderId, name }: FolderSummary, shouldContain: boolean) => {
        setIsToggling(true)
        const [changed] = await Promise.allSettled([
            shouldContain ? addItems.mutateAsync({ folderId, items: [chart] }) : removeItems.mutateAsync({ folderId, md5s: [chart.md5] }),
        ])
        setIsToggling(false)

        if (changed.status === 'rejected') toast.error(getFolderErrorMessage(changed.reason))
        else toast.success(t(shouldContain ? 'added' : 'removed', { name }))
    }

    const openCreate = () => {
        createFolder.reset()
        triggerRef.current?.focus({ preventScroll: true })
        setIsCreateOpen(true)
    }

    const handleCreate = async (input: FolderMetaInput) => {
        const [created] = await Promise.allSettled([createFolder.mutateAsync(input)])
        if (created.status === 'rejected') return false

        const { id: folderId, name } = created.value
        const [added] = await Promise.allSettled([addItems.mutateAsync({ folderId, items: [chart] })])
        if (added.status === 'rejected') toast.error(t('createdButNotAdded', { reason: getFolderErrorMessage(added.reason) }))
        else toast.success(t('createdAndAdded', { name }))
        return true
    }

    return (
        <>
            <DropdownMenu modal={false} open={isOpen} onOpenChange={setIsOpen}>
                <DropdownMenuTrigger ref={triggerRef} asChild>
                    <FolderMenuButton placement={placement} icon={<FolderPlus />} label={t('trigger')} />
                </DropdownMenuTrigger>
                <DropdownMenuContent
                    data-slot='add-to-folder-menu'
                    align='end'
                    className='flex max-h-(--radix-dropdown-menu-content-available-height) w-72 max-w-(--radix-dropdown-menu-content-available-width) flex-col p-0'>
                    <ScrollFrame contentClassName='p-1'>
                        <DropdownMenuLabel className='flex min-w-0 flex-col gap-1'>
                            <span>{t('title')}</span>
                            <span className='truncate text-xs leading-normal font-normal tracking-normal text-foreground normal-case'>
                                {level ? <span className='me-1.5 font-mono font-semibold'>{level}</span> : null}
                                {chartLabel}
                            </span>
                        </DropdownMenuLabel>
                        <DropdownMenuSeparator />
                        {!isReady && !isFailed ? (
                            <DropdownMenuItem disabled role='status'>
                                {tUi('loading')}
                            </DropdownMenuItem>
                        ) : null}
                        {!isReady && isFailed ? (
                            <DropdownMenuItem
                                onSelect={(event) => {
                                    event.preventDefault()
                                    void folderList.refetch()
                                    void containing.refetch()
                                }}>
                                <RotateCw aria-hidden='true' />
                                {t('retry')}
                            </DropdownMenuItem>
                        ) : null}
                        {isReady && folders.length === 0 ? <DropdownMenuItem disabled>{t('noFolders')}</DropdownMenuItem> : null}
                        {isReady
                            ? folders.map((folder) => {
                                  const isContained = containingIds.has(folder.id)
                                  const isFull = !isContained && folder.item_count >= FOLDER_LIMIT.ITEMS_PER_FOLDER

                                  return (
                                      <DropdownMenuCheckboxItem
                                          key={folder.id}
                                          checked={isContained}
                                          disabled={isChanging || isFull}
                                          onSelect={(event) => event.preventDefault()}
                                          onCheckedChange={(checked) => void toggleFolder(folder, checked)}>
                                          <span className='min-w-0 flex-1 truncate leading-normal'>{folder.name}</span>
                                          <span className='shrink-0 text-2xs text-muted-foreground tabular-nums'>
                                              {isFull ? t('full') : t('itemCount', { count: folder.item_count })}
                                          </span>
                                      </DropdownMenuCheckboxItem>
                                  )
                              })
                            : null}
                        <DropdownMenuSeparator />
                        <DropdownMenuItem disabled={isReady && folders.length >= FOLDER_LIMIT.FOLDERS_PER_USER} onSelect={openCreate}>
                            <FolderPlus aria-hidden='true' />
                            {t('createAndAdd')}
                        </DropdownMenuItem>
                        <DropdownMenuItem asChild>
                            <Link href={FOLDERS_PATH}>
                                <FolderOpen aria-hidden='true' />
                                {t('manage')}
                            </Link>
                        </DropdownMenuItem>
                    </ScrollFrame>
                </DropdownMenuContent>
            </DropdownMenu>
            <FolderMetaDialog
                open={isCreateOpen}
                title={t('dialogTitle')}
                description={t('dialogDescription', { chart: chartLabel })}
                submitLabel={t('dialogSubmit')}
                initialValue={EMPTY_META}
                serverError={createFolder.error ? getFolderErrorMessage(createFolder.error) : undefined}
                onSubmit={handleCreate}
                onOpenChange={setIsCreateOpen}
            />
        </>
    )
}
