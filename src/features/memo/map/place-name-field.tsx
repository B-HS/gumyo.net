'use client'

import { useQuery } from '@tanstack/react-query'
import { Search } from 'lucide-react'
import { useLocale, useTranslations } from 'next-intl'
import { type FC, type KeyboardEvent, useState } from 'react'
import { Button } from '@sharpening/core/components/button'
import { Input } from '@sharpening/core/components/input'
import { type FoundPlace, placeSearchQueryOptions } from '@entities/memo/maps/apple-maps.query'
import { useAppleMaps } from '@features/memo/map/use-apple-maps'
import { FormField } from '@shared/ui/form-field'

type PlaceNameFieldProps = { id: string; name: string; onChange: (name: string) => void; onFind: (place: FoundPlace, askedName: string) => void }

const NAME_MAX_LENGTH = 200

/** What a place is called. A press looks for that name on Apple Maps, for those who have them. */
export const PlaceNameField: FC<PlaceNameFieldProps> = ({ id, name, onChange, onFind }) => {
    const [asked, setAsked] = useState('')

    const locale = useLocale()
    const t = useTranslations('memo.map')
    const maps = useAppleMaps() ?? null
    const { data: places, isError, isFetching, refetch } = useQuery(placeSearchQueryOptions(maps, asked, locale))
    const canSearch = maps !== null
    const wanted = name.trim()

    const search = () => {
        if (wanted === '' || isFetching) return
        if (wanted === asked && isError) void refetch()
        setAsked(wanted)
    }

    const handleKeyDown = (event: KeyboardEvent) => {
        if (!canSearch || event.key !== 'Enter' || event.nativeEvent.isComposing) return
        event.preventDefault()
        search()
    }

    const choose = (place: FoundPlace) => {
        setAsked('')
        onFind(place, asked)
    }

    return (
        <FormField label={t('name')} htmlFor={id} hint={canSearch ? t('searchHint') : undefined} error={isError ? t('searchFailed') : undefined}>
            <div className='flex gap-2'>
                <Input
                    id={id}
                    value={name}
                    maxLength={NAME_MAX_LENGTH}
                    aria-describedby={canSearch ? `${id}-hint` : undefined}
                    onChange={({ target }) => onChange(target.value)}
                    onKeyDown={handleKeyDown}
                    className='min-w-0 flex-1'
                />
                {canSearch ? (
                    <Button type='button' variant='outline' disabled={wanted === '' || isFetching} onClick={search} className='shrink-0'>
                        <Search aria-hidden='true' />
                        {t('search')}
                    </Button>
                ) : null}
            </div>
            {places === undefined || asked === '' ? null : (
                <ul aria-label={t('found')} className='flex flex-col border border-border'>
                    {places.length === 0 ? <li className='px-3 py-2 text-xs text-muted-foreground'>{t('foundNothing')}</li> : null}
                    {places.map((place) => (
                        <li key={place.id} className='border-b border-border last:border-b-0'>
                            <button
                                type='button'
                                onClick={() => choose(place)}
                                className='flex w-full min-w-0 flex-col gap-1 px-3 py-2 text-start text-xs outline-none hover:bg-muted focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-ring'>
                                <span className='max-w-full truncate leading-normal'>{place.name || place.address}</span>
                                <span className='max-w-full truncate leading-normal text-muted-foreground'>{place.address}</span>
                            </button>
                        </li>
                    ))}
                </ul>
            )}
        </FormField>
    )
}
