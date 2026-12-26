'use client'

import { ArrowDown, ArrowUp, ChevronsDown, ChevronsUp, Ellipsis, StickyNote, X } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Badge } from '@sharpening/core/components/badge'
import type { FolderItem } from '@entities/rbms/folder/folder.schema'
import { formatHash } from '@shared/rbms/lib/format'
import { ActionMenu } from '@shared/ui/action-menu'
import { BarIconButton } from '@shared/ui/bar-icon-button'
import { ListRow } from '@shared/ui/list-row'

export type FolderChartMove = 'up' | 'down' | 'top' | 'bottom'

export type FolderChartRowProps = {
    item: FolderItem
    position: number
    levelLabel?: string
    isNew: boolean
    isFirst: boolean
    isLast: boolean
    onMove: (move: FolderChartMove) => void
    onEditNote: () => void
    onRemove: () => void
}

const NO_LEVEL = '—'
const ACTION_CLASS_NAME = 'max-sm:w-8'

/** One chart of the folder that is edited. Its buttons are found by `data-md5` and `data-action`, and have no tooltip because a folder can hold 2,000 rows. */
export const FolderChartRow: FC<FolderChartRowProps> = ({ item, position, levelLabel, isNew, isFirst, isLast, onMove, onEditNote, onRemove }) => {
    const t = useTranslations('pages.folder.chartRow')
    const tShared = useTranslations('pages.shared')

    const { md5, artist, note, download_url: downloadUrl } = item
    const title = item.title.trim() || tShared('untitledWithHash', { hash: formatHash(md5) })
    const moves = [
        { move: 'up', label: t('moveUp', { title }), icon: <ArrowUp />, isBlocked: isFirst },
        { move: 'down', label: t('moveDown', { title }), icon: <ArrowDown />, isBlocked: isLast },
    ] as const

    return (
        <ListRow
            leading={
                <span className='flex items-center gap-2 font-mono text-2xs tabular-nums'>
                    <span className='min-w-7 text-end text-muted-foreground'>{position}</span>
                    {levelLabel === undefined ? (
                        <span className='w-9 text-muted-foreground'>{NO_LEVEL}</span>
                    ) : (
                        <span className='w-9 font-semibold text-(--rbms-difficulty-insane)'>{levelLabel}</span>
                    )}
                </span>
            }
            title={
                <span className='flex min-w-0 items-center gap-1.5'>
                    <span title={title} className='truncate'>
                        {title}
                    </span>
                    {isNew ? (
                        <Badge variant='outline' className='shrink-0'>
                            {t('new')}
                        </Badge>
                    ) : null}
                </span>
            }
            description={
                <>
                    {artist || tShared('artistMissing')}
                    {note ? <span className='text-foreground'> · {t('note', { note })}</span> : null}
                </>
            }
            trailing={<span className='w-20 font-mono max-lg:hidden'>{formatHash(md5)}</span>}
            action={
                <>
                    {downloadUrl === undefined ? null : (
                        <BarIconButton
                            label={t('download', { title })}
                            text={t('downloadText')}
                            hasTooltip={false}
                            href={downloadUrl}
                            download
                            linkComponent='a'
                            className='w-auto px-2.5'
                        />
                    )}
                    {moves.map(({ move, label, icon, isBlocked }) => (
                        <BarIconButton
                            key={move}
                            label={label}
                            hasTooltip={false}
                            data-md5={md5}
                            data-action={move}
                            aria-disabled={isBlocked || undefined}
                            onClick={isBlocked ? undefined : () => onMove(move)}
                            className={ACTION_CLASS_NAME}>
                            {icon}
                        </BarIconButton>
                    ))}
                    <ActionMenu
                        trigger={
                            <BarIconButton
                                label={t('menu', { title })}
                                hasTooltip={false}
                                data-md5={md5}
                                data-action='menu'
                                className={ACTION_CLASS_NAME}>
                                <Ellipsis aria-hidden='true' />
                            </BarIconButton>
                        }
                        items={[
                            { key: 'top', label: t('moveTop'), icon: <ChevronsUp />, isDisabled: isFirst, onSelect: () => onMove('top') },
                            { key: 'bottom', label: t('moveBottom'), icon: <ChevronsDown />, isDisabled: isLast, onSelect: () => onMove('bottom') },
                            { key: 'note', label: t('editNote'), icon: <StickyNote />, onSelect: onEditNote },
                        ]}
                    />
                    <BarIconButton
                        label={t('remove', { title })}
                        hasTooltip={false}
                        data-md5={md5}
                        data-action='remove'
                        onClick={onRemove}
                        className={ACTION_CLASS_NAME}>
                        <X aria-hidden='true' />
                    </BarIconButton>
                </>
            }
        />
    )
}
