'use client'

import { useQueries } from '@tanstack/react-query'
import { useLocale } from 'next-intl'
import { foundPlaceQueryOptions, type FoundPlace } from '@entities/memo/maps/apple-maps.query'
import { useAppleMaps } from '@features/memo/map/use-apple-maps'

/** Looks up the places that are only known by their ids. `lostIds` are those that Apple Maps did not give, and `isWaiting` is over once every place has its answer. */
export const useFoundPlaces = (placeIds: readonly (string | null)[], { isWanted = true }: { isWanted?: boolean } = {}) => {
    const ids = [...new Set(placeIds.flatMap((placeId) => placeId ?? []))]
    const locale = useLocale()
    const maps = useAppleMaps({ isWanted: isWanted && ids.length > 0 })
    const answers = useQueries({ queries: ids.map((placeId) => foundPlaceQueryOptions(maps ?? null, placeId, locale)) })

    const places: ReadonlyMap<string, FoundPlace> = new Map(answers.flatMap(({ data }) => (data === undefined ? [] : [[data.id, data]])))
    const lostIds: ReadonlySet<string> = new Set(ids.filter((_, index) => answers[index]?.isError))
    return { places, lostIds, isWaiting: maps !== null && places.size + lostIds.size < ids.length }
}
