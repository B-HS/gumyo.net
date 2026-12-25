'use client'

import type { FC } from 'react'
import { useSaveSidebar } from '@entities/trip/trip/trip.query'
import type { SidebarValues } from '@entities/trip/trip/trip.validate'
import { SidebarForm } from '@features/trip/sidebar-form/sidebar-form'
import { toSidebarDefaults, withSavedIds } from '@widgets/trip/trip-editor/trip-editor.mapper'
import type { TripEditorTabProps } from '@widgets/trip/trip-editor/trip-editor.type'

export const SidebarTab: FC<TripEditorTabProps> = ({ tripId, detail }) => {
    const { mutateAsync: saveSidebar } = useSaveSidebar(tripId)

    const handleSubmit = async (values: SidebarValues) => {
        const { ids } = await saveSidebar(values)

        return { ...values, links: withSavedIds(values.links, ids) }
    }

    return <SidebarForm defaultValues={toSidebarDefaults(detail)} onSubmit={handleSubmit} />
}
