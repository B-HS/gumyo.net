'use client'

import { Ellipsis, Pencil, SquarePen, Trash2 } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import type { TripSummary } from '@entities/trip/trip/trip.type'
import { Link } from '@shared/i18n/navigation'
import { TRIPS_PATH } from '@shared/trip/constants/route'
import { ActionMenu, type ActionMenuItem } from '@shared/ui/action-menu'
import { BarIconButton } from '@shared/ui/bar-icon-button'

export type TripRowMenuProps = { trip: Pick<TripSummary, 'id' | 'title' | 'role'>; onDelete: () => void }

export const TripRowMenu: FC<TripRowMenuProps> = ({ trip: { id, title, role }, onDelete }) => {
    const t = useTranslations('trips.card')
    const tripPath = `${TRIPS_PATH}/${id}`

    const openItem: ActionMenuItem = { key: 'open', label: t('open'), icon: <SquarePen />, href: tripPath }
    const editItem: ActionMenuItem = { key: 'edit', label: t('edit'), icon: <Pencil />, href: `${tripPath}/edit` }
    const deleteItem: ActionMenuItem = { key: 'delete', label: t('delete'), icon: <Trash2 />, isDestructive: true, onSelect: onDelete }

    return (
        <ActionMenu
            linkComponent={Link}
            items={[openItem, ...(role === 'viewer' ? [] : [editItem]), ...(role === 'owner' ? [deleteItem] : [])]}
            trigger={
                <BarIconButton label={t('menuAria', { title })} line='none' hasTooltip={false} className='relative z-10 self-stretch'>
                    <Ellipsis aria-hidden='true' />
                </BarIconButton>
            }
        />
    )
}
