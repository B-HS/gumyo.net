'use client'

import { Funnel } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from '@sharpening/core/components/dropdown-menu'
import type { DriveKind } from '@entities/drive/drive.type'
import { getValueCellClass, WIDE_TEXT_CLASS } from '@features/storage/view-toolbar/value-cell-class'
import { BarIconButton } from '@shared/ui/bar-icon-button'
import { RadioMenuGroup } from '@shared/ui/radio-menu-group'

export type KindFilterMenuProps = {
    kindFilter: DriveKind | null
    isTextHidden: boolean
    onKindFilterChange: (kindFilter: DriveKind | null) => void
}

const ALL_KINDS = 'all'
const FILTERS = [ALL_KINDS, 'image', 'document', 'video', 'audio', 'archive', 'other'] as const
const FILTER_LABEL_KEY = {
    all: 'filterAll',
    image: 'filterImages',
    document: 'filterDocuments',
    video: 'filterVideo',
    audio: 'filterAudio',
    archive: 'filterArchives',
    other: 'filterOthers',
} as const satisfies Record<DriveKind | typeof ALL_KINDS, string>

export const KindFilterMenu: FC<KindFilterMenuProps> = ({ kindFilter, isTextHidden, onKindFilterChange }) => {
    const t = useTranslations()

    const kindLabel = kindFilter === null ? null : t(FILTER_LABEL_KEY[kindFilter])

    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <BarIconButton
                    label={kindLabel === null ? t('filter') : t('filterLabel', { kind: kindLabel })}
                    text={isTextHidden ? undefined : <span className={WIDE_TEXT_CLASS}>{kindLabel ?? t('filter')}</span>}
                    hasTooltip={false}
                    className={getValueCellClass({ isTextHidden, isChanged: kindFilter !== null })}>
                    <Funnel aria-hidden='true' />
                </BarIconButton>
            </DropdownMenuTrigger>
            <DropdownMenuContent align='end'>
                <RadioMenuGroup
                    value={kindFilter ?? ALL_KINDS}
                    options={FILTERS.map((value) => ({ value, label: t(FILTER_LABEL_KEY[value]) }))}
                    onChange={(value) => onKindFilterChange(value === ALL_KINDS ? null : value)}
                />
            </DropdownMenuContent>
        </DropdownMenu>
    )
}
