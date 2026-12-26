'use client'

import { ArrowDown, ArrowUp, Ellipsis, Pencil, Trash2 } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import type { FolderSummary } from '@entities/rbms/folder/folder.schema'
import { formatFolderTime } from '@features/rbms/folder/format-folder-time'
import { Link } from '@shared/i18n/navigation'
import { ActionMenu } from '@shared/ui/action-menu'
import { BarIconButton } from '@shared/ui/bar-icon-button'
import { ListRow } from '@shared/ui/list-row'

export type FolderMove = 'up' | 'down'

export type FolderListItemProps = {
    folder: FolderSummary
    href: string
    isFirst: boolean
    isLast: boolean
    onMove: (move: FolderMove) => void
    onEdit: () => void
    onDelete: () => void
}

/** One folder of the list. The move buttons keep the focus at both ends and are found by `data-folder-id` and `data-action`. */
export const FolderListItem: FC<FolderListItemProps> = ({ folder, href, isFirst, isLast, onMove, onEdit, onDelete }) => {
    const t = useTranslations('pages.folder.listItem')
    const tShared = useTranslations('pages.shared')

    const { id, name, description, item_count: itemCount, updated_at: updatedAt } = folder
    const moves = [
        { move: 'up', label: t('moveUp', { name }), icon: <ArrowUp />, isBlocked: isFirst },
        { move: 'down', label: t('moveDown', { name }), icon: <ArrowDown />, isBlocked: isLast },
    ] as const
    const countText = tShared('songCount', { count: itemCount })
    const updatedText = t('updated', { date: formatFolderTime(updatedAt) })

    return (
        <ListRow
            href={href}
            linkComponent={Link}
            isWrapped
            title={name}
            description={
                <>
                    <span className='block truncate'>{description || t('noDescription')}</span>
                    <span className='block tabular-nums sm:hidden'>
                        {countText} · {updatedText}
                    </span>
                </>
            }
            trailing={
                <span className='flex items-center gap-4 pe-3.5 tabular-nums max-sm:hidden'>
                    <span>{countText}</span>
                    <span className='max-md:hidden'>{updatedText}</span>
                </span>
            }
            action={
                <>
                    {moves.map(({ move, label, icon, isBlocked }) => (
                        <BarIconButton
                            key={move}
                            label={label}
                            data-folder-id={id}
                            data-action={move}
                            aria-disabled={isBlocked || undefined}
                            onClick={isBlocked ? undefined : () => onMove(move)}>
                            {icon}
                        </BarIconButton>
                    ))}
                    <ActionMenu
                        trigger={
                            <BarIconButton label={t('menu', { name })} hasTooltip={false}>
                                <Ellipsis aria-hidden='true' />
                            </BarIconButton>
                        }
                        items={[
                            { key: 'edit', label: t('editMeta'), icon: <Pencil />, onSelect: onEdit },
                            { key: 'delete', label: t('delete'), icon: <Trash2 />, isDestructive: true, onSelect: onDelete },
                        ]}
                    />
                </>
            }
        />
    )
}
