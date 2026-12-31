'use client'

import { useTranslations } from 'next-intl'
import { type FC, useId, useState } from 'react'
import { Input } from '@sharpening/core/components/input'
import {
    findPosition,
    getPlaceId,
    locateOnMap,
    parsePosition,
    type Position,
    roundPosition,
    type Spot,
    writePosition,
} from '@entities/memo/database/map'
import type { MemoPlace } from '@entities/memo/database/value.schema'
import type { FoundPlace } from '@entities/memo/maps/apple-maps.query'
import { MapCanvas } from '@features/memo/map/map-canvas'
import { MapPin } from '@features/memo/map/map-pin'
import { PlaceNameField } from '@features/memo/map/place-name-field'
import { useFoundPlaces } from '@features/memo/map/use-found-places'
import { FormField } from '@shared/ui/form-field'

/** A place that may still miss where it is. `askedName` is what the user looked for, which a found place is called when it has no other name. */
export type PlaceDraft = { name: string; address: string; spot: Spot | null; askedName: string }

type PlaceFieldsProps = { draft: PlaceDraft; hasAddress?: boolean; onChange: (draft: PlaceDraft) => void }

const ADDRESS_MAX_LENGTH = 500

export const createPlaceDraft = (place: MemoPlace | null): PlaceDraft => {
    if (place === null) return { name: '', address: '', spot: null, askedName: '' }
    const { name } = place
    if ('placeId' in place) return { name, address: '', spot: { placeId: place.placeId }, askedName: name }
    return { name, address: place.address, spot: { latitude: place.latitude, longitude: place.longitude }, askedName: '' }
}

/** `null` as long as nobody knows where it is. Without a name it is called after what was looked for, its address or where it is. */
export const readPlaceDraft = ({ name, address, spot, askedName }: PlaceDraft): MemoPlace | null => {
    if (spot === null) return null
    if ('placeId' in spot) return { name: name.trim() || askedName, ...spot }
    return { name: name.trim() || address.trim() || writePosition(spot), address: address.trim(), ...spot }
}

/** What a place is called and where it is. The user looks for its name, presses the map, or pastes the address of a map that they have found it on. */
export const PlaceFields: FC<PlaceFieldsProps> = ({ draft, hasAddress = true, onChange }) => {
    const placeId = getPlaceId(draft.spot)
    const { places, lostIds } = useFoundPlaces([placeId])
    const found = placeId === null ? undefined : places.get(placeId)
    const position = draft.spot === null ? null : findPosition(draft.spot, places)
    /** A place that was written starts the map anew, so that it shows it. */
    const [writtenCount, setWrittenCount] = useState(0)
    const [written, setWritten] = useState(position === null || placeId !== null ? '' : writePosition(position))

    const id = useId()
    const t = useTranslations('memo.map')
    const isWrong = written.trim() !== '' && parsePosition(written) === null

    const handleWrite = (text: string) => {
        setWritten(text)
        const next = parsePosition(text)
        if (next !== null) setWrittenCount(writtenCount + 1)
        if (next !== null || text.trim() === '') onChange({ ...draft, spot: next === null ? null : roundPosition(next) })
    }

    /** Only what the user has written stays beside the id. */
    const handleFind = ({ id: foundId }: FoundPlace, askedName: string) => {
        setWritten('')
        setWrittenCount(writtenCount + 1)
        onChange({ name: draft.name.trim() || askedName, address: '', spot: { placeId: foundId }, askedName })
    }

    const handlePress = (pressed: Position) => {
        const next = roundPosition(pressed)
        setWritten(writePosition(next))
        onChange({ ...draft, spot: next })
    }

    return (
        <div className='flex flex-col gap-3'>
            <PlaceNameField id={`${id}-name`} name={draft.name} onChange={(name) => onChange({ ...draft, name })} onFind={handleFind} />
            {placeId === null ? null : (
                <div role='status' className='flex flex-col gap-1 border border-border px-3 py-2 text-xs'>
                    {found === undefined ? null : (
                        <>
                            <span className='leading-normal'>{found.name || found.address}</span>
                            <span className='leading-normal text-muted-foreground'>{found.address}</span>
                        </>
                    )}
                    <span className='text-2xs leading-4 text-muted-foreground'>{t(lostIds.has(placeId) ? 'lost' : 'foundHint')}</span>
                </div>
            )}
            {hasAddress && placeId === null ? (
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
