'use client'

import type { FC } from 'react'
import { useSaveInfoSections } from '@entities/trip/trip/trip.query'
import type { InfoSectionValues } from '@entities/trip/trip/trip.validate'
import { InfoSectionsForm } from '@features/trip/info-sections-form/info-sections-form'
import { toInfoSectionDefaults, toSavedInfoSections } from '@widgets/trip/trip-editor/trip-editor.mapper'
import type { TripEditorTabProps } from '@widgets/trip/trip-editor/trip-editor.type'

export const InfoTab: FC<TripEditorTabProps> = ({ tripId, detail }) => {
    const { mutateAsync } = useSaveInfoSections(tripId)

    const handleSubmit = async (sections: InfoSectionValues[]) => toSavedInfoSections(sections, await mutateAsync(sections))

    return <InfoSectionsForm defaultValues={toInfoSectionDefaults(detail)} onSubmit={handleSubmit} />
}
