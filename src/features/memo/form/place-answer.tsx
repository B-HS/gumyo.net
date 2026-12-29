'use client'

import { type FC, useState } from 'react'
import type { MemoValue } from '@entities/memo/database/value.schema'
import { createPlaceDraft, type PlaceDraft, PlaceFields, readPlaceDraft } from '@features/memo/map/place-fields'

type PlaceAnswerProps = { labelId: string; value: MemoValue | undefined; onChange: (value: MemoValue | null) => void }

/** Answers a question with a place. It only counts once somebody has said where it is. */
export const PlaceAnswer: FC<PlaceAnswerProps> = ({ labelId, value, onChange }) => {
    const [draft, setDraft] = useState(() => createPlaceDraft(value !== undefined && 'place' in value ? value.place : null))

    const handleChange = (next: PlaceDraft) => {
        setDraft(next)
        const place = readPlaceDraft(next)
        if (place !== null || value !== undefined) onChange(place === null ? null : { place })
    }

    return (
        <div role='group' aria-labelledby={labelId}>
            <PlaceFields draft={draft} onChange={handleChange} />
        </div>
    )
}
