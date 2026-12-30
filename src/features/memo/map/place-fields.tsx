'use client'

import { useTranslations } from 'next-intl'
import { type FC, useId, useState } from 'react'
import { Input } from '@sharpening/core/components/input'
import { locateOnMap, parsePosition, type Position, roundPosition, writePosition } from '@entities/memo/database/map'
import type { MemoPlace } from '@entities/memo/database/value.schema'
import type { FoundPlace } from '@entities/memo/place/place-search.query'
import { MapCanvas } from '@features/memo/map/map-canvas'
import { MapPin } from '@features/memo/map/map-pin'
import { PlaceNameField } from '@features/memo/map/place-name-field'
import { FormField } from '@shared/ui/form-field'

/** A place that may still miss where it is. */
export type PlaceDraft = Omit<MemoPlace, keyof Position> & { position: Position | null }

type PlaceFieldsProps = { draft: PlaceDraft; hasAddress?: boolean; onChange: (draft: PlaceDraft) => void }

const ADDRESS_MAX_LENGTH = 500

export const createPlaceDraft = (place: MemoPlace | null): PlaceDraft =>
    place === null
        ? { name: '', address: '', position: null }
        : { name: place.name, address: place.address, position: { latitude: place.latitude, longitude: place.longitude } }

/** `null` as long as nobody knows where it is. Without a name it is called after its address or where it is. */
export const readPlaceDraft = ({ name, address, position }: PlaceDraft): MemoPlace | null =>
    position === null ? null : { name: name.trim() || address.trim() || writePosition(position), address: address.trim(), ...position }

/** What a place is called and where it is. The user looks for its name, presses the map, or pastes the address of a map that they have found it on. */
export const PlaceFields: FC<PlaceFieldsProps> = ({ draft, hasAddress = true, onChange }) => {
    const { position } = draft
    /** A place that was written starts the map anew, so that it shows it. */
    const [writtenCount, setWrittenCount] = useState(0)
    const [written, setWritten] = useState(position === null ? '' : writePosition(position))

    const id = useId()
    const t = useTranslations('memo.map')
    const isWrong = written.trim() !== '' && parsePosition(written) === null

    const handleWrite = (text: string) => {
        setWritten(text)
        const next = parsePosition(text)
        if (next !== null) setWrittenCount(writtenCount + 1)
        if (next !== null || text.trim() === '') onChange({ ...draft, position: next === null ? null : roundPosition(next) })
    }

    const handleFind = ({ name, address, ...found }: FoundPlace) => {
        const next = roundPosition(found)
        setWritten(writePosition(next))
        setWrittenCount(writtenCount + 1)
        onChange({ name: name || draft.name, address: address.slice(0, ADDRESS_MAX_LENGTH), position: next })
    }

    const handlePress = (pressed: Position) => {
        const next = roundPosition(pressed)
        setWritten(writePosition(next))
        onChange({ ...draft, position: next })
    }

    return (
        <div className='flex flex-col gap-3'>
            <PlaceNameField id={`${id}-name`} name={draft.name} onChange={(name) => onChange({ ...draft, name })} onFind={handleFind} />
            {hasAddress ? (
                <FormField label={t('address')} htmlFor={`${id}-address`}>
                    <Input
                        id={`${id}-address`}
                        value={draft.address}
                        maxLength={ADDRESS_MAX_LENGTH}
                        onChange={({ target }) => onChange({ ...draft, address: target.value })}
                    />
                </FormField>
            ) : null}
            <FormField label={t('position')} htmlFor={`${id}-position`} hint={t('positionHint')} error={isWrong ? t('positionWrong') : undefined}>
                <Input
                    id={`${id}-position`}
                    value={written}
                    placeholder='37.5665, 126.9780'
                    aria-invalid={isWrong}
                    aria-describedby={`${id}-position-hint`}
                    onChange={({ target }) => handleWrite(target.value)}
                    className='font-mono tabular-nums'
                />
            </FormField>
            <MapCanvas
                key={writtenCount}
                label={t('choose')}
                positions={position === null ? [] : [position]}
                isWheelFree
                onPress={handlePress}
                className='h-48 border border-border'
                renderPins={(view) => (position === null ? null : <MapPin {...locateOnMap(position, view)} />)}
            />
        </div>
    )
}
