'use client'

import { SlidersHorizontal } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import {
    DropdownMenu,
    DropdownMenuCheckboxItem,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@sharpening/core/components/dropdown-menu'
import { createSort, type MemoListOrder } from '@entities/memo/page/page-order'
import type { MemoSort } from '@entities/memo/page/page.schema'
import { MEMO_SORT_FIELDS } from '@entities/memo/settings/settings.schema'
import { BarIconButton } from '@shared/ui/bar-icon-button'
import { RadioMenuGroup } from '@shared/ui/radio-menu-group'

type SortMenuProps = {
    order: MemoListOrder
    /** Without it the list only has the direction that belongs to its field, as the settings know no other. */
    onDirectionChange?: (sort: MemoSort) => void
    onFieldChange: (sort: MemoSort) => void
    onGroupedChange: (isGrouped: boolean) => void
    isGallery: boolean
    onGalleryChange: (isGallery: boolean) => void
    /** Goes back to the order of the settings. Leave it out where the list has no order of its own. */
    onReset?: () => void
}

/** How a list is sorted, and whether it is grouped by date. */
export const SortMenu: FC<SortMenuProps> = ({
    order: { sort, isGrouped },
    isGallery,
    onDirectionChange,
    onFieldChange,
    onGroupedChange,
    onGalleryChange,
    onReset,
}) => {
    const t = useTranslations('memo')
    const isByTitle = sort.field === 'title'

    const directions = isByTitle
        ? ([
              { value: 'asc', label: t('sortFirstLetter') },
              { value: 'desc', label: t('sortLastLetter') },
          ] as const)
        : ([
              { value: 'desc', label: t('sortNewest') },
              { value: 'asc', label: t('sortOldest') },
          ] as const)

    return (
        <DropdownMenu modal={false}>
            <DropdownMenuTrigger asChild>
                <BarIconButton label={t('sort')}>
                    <SlidersHorizontal aria-hidden='true' />
                </BarIconButton>
            </DropdownMenuTrigger>
            <DropdownMenuContent align='end' data-slot='sort-menu' className='w-48'>
                <DropdownMenuLabel>{t('sort')}</DropdownMenuLabel>
                <RadioMenuGroup
                    aria-label={t('sort')}
                    value={sort.field}
                    options={MEMO_SORT_FIELDS.map((field) => ({ value: field, label: t(`sortField.${field}`) }))}
                    onChange={(field) => onFieldChange(createSort(field))}
                />
                {onDirectionChange ? (
                    <>
                        <DropdownMenuSeparator />
                        <RadioMenuGroup
                            aria-label={t('sortDirection')}
                            value={sort.direction}
                            options={directions}
                            onChange={(direction) => onDirectionChange({ ...sort, direction })}
                        />
                    </>
                ) : null}
                <DropdownMenuSeparator />
                <DropdownMenuCheckboxItem checked={isGrouped && !isByTitle} disabled={isByTitle} onCheckedChange={onGroupedChange}>
                    {t('sortGroups')}
                </DropdownMenuCheckboxItem>
                <DropdownMenuCheckboxItem checked={isGallery} onCheckedChange={onGalleryChange}>
                    {t('look.gallery')}
                </DropdownMenuCheckboxItem>
                {onReset ? (
                    <>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem onSelect={onReset}>{t('sortDefault')}</DropdownMenuItem>
                    </>
                ) : null}
            </DropdownMenuContent>
        </DropdownMenu>
    )
}
