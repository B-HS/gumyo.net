'use client'

import { Check, Plus } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Badge } from '@sharpening/core/components/badge'
import { formatHash } from '@shared/rbms/lib/format'
import { BarButton } from '@shared/ui/bar-button'
import { listNearControls } from '@shared/ui/list-near-controls'
import { ListRow } from '@shared/ui/list-row'
import { useFocusHandoff } from '@shared/ui/use-focus-handoff'

export type ChartSearchResultRowProps = {
    md5: string
    title: string
    artist: string
    levelLabel?: string
    isKnownToServer: boolean
    isAdded: boolean
    isAddDisabled: boolean
    onAdd: () => void
}

const ADD_BUTTON_SELECTOR = '[data-action=add]'

/** One chart that was found. The keyboard focus moves to the nearest chart that can still be added once its own button is gone. */
export const ChartSearchResultRow: FC<ChartSearchResultRowProps> = ({
    md5,
    title,
    artist,
    levelLabel,
    isKnownToServer,
    isAdded,
    isAddDisabled,
    onAdd,
}) => {
    const t = useTranslations('pages.folder.searchResult')
    const tShared = useTranslations('pages.shared')
    const handoffRef = useFocusHandoff((button) => {
        const nearButtons = listNearControls(button, ADD_BUTTON_SELECTOR)
        return () => nearButtons.find((nearButton) => nearButton.isConnected)
    })

    const displayTitle = title.trim() || tShared('untitledWithHash', { hash: formatHash(md5) })

    return (
        <ListRow
            title={displayTitle}
            description={
                <span className='flex min-w-0 items-center gap-1.5'>
                    {levelLabel === undefined ? null : (
                        <span className='shrink-0 font-mono font-semibold text-(--rbms-difficulty-insane)'>{levelLabel}</span>
                    )}
                    {isKnownToServer ? (
                        <Badge variant='outline' className='h-4 shrink-0 px-1'>
                            IR
                        </Badge>
                    ) : null}
                    <span className='truncate'>{artist || tShared('artistMissing')}</span>
                </span>
            }
            trailing={
                isAdded ? (
                    <span className='flex items-center gap-1'>
                        <Check aria-hidden='true' className='size-3' />
                        {t('added')}
                    </span>
                ) : undefined
            }
            action={
                isAdded ? undefined : (
                    <BarButton
                        ref={handoffRef}
                        data-action='add'
                        icon={<Plus />}
                        label={t('add')}
                        aria-label={t('addAria', { title: displayTitle })}
                        disabled={isAddDisabled}
                        onClick={onAdd}
                    />
                )
            }
        />
    )
}
