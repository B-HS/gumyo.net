'use client'

import { ArrowDownWideNarrow, ArrowUpNarrowWide } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { DropdownMenu, DropdownMenuContent, DropdownMenuSeparator, DropdownMenuTrigger } from '@sharpening/core/components/dropdown-menu'
import type { DriveSortField, DriveSortOrder } from '@entities/drive/drive.type'
import { getValueCellClass, WIDE_TEXT_CLASS } from '@features/storage/view-toolbar/value-cell-class'
import { BarIconButton } from '@shared/ui/bar-icon-button'
import { RadioMenuGroup } from '@shared/ui/radio-menu-group'

export type SortMenuProps = {
    sortField: DriveSortField
    sortOrder: DriveSortOrder
    isTextHidden: boolean
    onSortChange: (sortField: DriveSortField, sortOrder: DriveSortOrder) => void
}

const SORT_FIELDS = ['name', 'created', 'updated', 'size'] as const
const FIELD_LABEL_KEY = { name: 'sortByName', created: 'sortByCreated', updated: 'sortByUpdated', size: 'sortBySize' } as const
const ORDER_LABEL_KEY = { asc: 'ascending', desc: 'descending' } as const
const SORT_ORDERS = ['asc', 'desc'] as const
const DEFAULT_SORT_FIELD: DriveSortField = 'created'
const DEFAULT_SORT_ORDER: DriveSortOrder = 'desc'

export const SortMenu: FC<SortMenuProps> = ({ sortField, sortOrder, isTextHidden, onSortChange }) => {
    const t = useTranslations()

    const fieldLabel = t(FIELD_LABEL_KEY[sortField])
    const isChanged = sortField !== DEFAULT_SORT_FIELD || sortOrder !== DEFAULT_SORT_ORDER
    const OrderIcon = sortOrder === 'asc' ? ArrowUpNarrowWide : ArrowDownWideNarrow

    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <BarIconButton
                    label={t('sortLabel', { field: fieldLabel, order: t(ORDER_LABEL_KEY[sortOrder]) })}
                    text={isTextHidden ? undefined : <span className={WIDE_TEXT_CLASS}>{fieldLabel}</span>}
                    hasTooltip={false}
                    className={getValueCellClass({ isTextHidden, isChanged })}>
                    <OrderIcon aria-hidden='true' />
                </BarIconButton>
            </DropdownMenuTrigger>
            <DropdownMenuContent align='end'>
                <RadioMenuGroup
                    value={sortField}
                    options={SORT_FIELDS.map((value) => ({ value, label: t(FIELD_LABEL_KEY[value]) }))}
                    onChange={(nextField) => onSortChange(nextField, sortOrder)}
                />
                <DropdownMenuSeparator />
                <RadioMenuGroup
                    value={sortOrder}
                    options={SORT_ORDERS.map((value) => ({ value, label: t(ORDER_LABEL_KEY[value]) }))}
                    onChange={(nextOrder) => onSortChange(sortField, nextOrder)}
                />
            </DropdownMenuContent>
        </DropdownMenu>
    )
}
