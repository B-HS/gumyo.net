import { queryOptions } from '@tanstack/react-query'
import { z } from 'zod'
import type { AppleMaps } from '@entities/memo/maps/apple-maps.type'
import { loadAppleMaps } from '@entities/memo/maps/load-apple-maps'
import { createApiDataSchema } from '@shared/api/api-envelope'
import { clientFetch } from '@shared/api/client-fetch'
import { createHubUrl } from '@shared/api/hub-url'
import { MEMO_QUERY_KEY } from '@shared/memo/query/query-key'

const FOUND_COUNT = 5
const TIMEOUT_MS = 10_000

/** Without a token the hub has none yet. */
const tokenSchema = createApiDataSchema(z.object({ token: z.string().nullable() }))

const readToken = async (signal: AbortSignal) => {
    const { token } = await clientFetch(createHubUrl('/api/memo/maps/token'), tokenSchema, { signal })
    return token
}

/** The maps of Apple, which the hub only opens for admins. `null` where the user gets none. */
export const appleMapsQueryOptions = (locale: string) =>
    queryOptions({
        queryKey: MEMO_QUERY_KEY.APPLE_MAPS,
        queryFn: async ({ client, signal }): Promise<AppleMaps | null> => {
            const token = await readToken(signal)
            if (token === null) return null
            return loadAppleMaps({ token, language: locale, onRefuse: () => client.setQueryData(MEMO_QUERY_KEY.APPLE_MAPS, null) })
        },
        staleTime: Number.POSITIVE_INFINITY,
        gcTime: Number.POSITIVE_INFINITY,
        structuralSharing: false,
        retry: false,
    })

export type FoundPlace = { id: string; name: string; address: string; latitude: number; longitude: number }

const findPlaces = async (maps: AppleMaps, name: string, locale: string, signal: AbortSignal): Promise<readonly FoundPlace[]> => {
    const search = new maps.Search({ language: locale, getsUserLocation: false })
    const { places } = await search.search(name, { signal: AbortSignal.any([signal, AbortSignal.timeout(TIMEOUT_MS)]) })
    return places
        .flatMap(({ id, name: title, formattedAddress, coordinate }) =>
            coordinate === null
                ? []
                : [
                      {
                          id: id ?? `${coordinate.latitude},${coordinate.longitude}`,
                          name: title ?? '',
                          address: formattedAddress ?? '',
                          latitude: coordinate.latitude,
                          longitude: coordinate.longitude,
                      },
                  ],
        )
        .slice(0, FOUND_COUNT)
}

/** Looks for places by name, once for every name. */
export const placeSearchQueryOptions = (maps: AppleMaps | null, name: string, locale: string) =>
    queryOptions({
        queryKey: MEMO_QUERY_KEY.PLACES_CALLED(name, locale),
        queryFn: ({ signal }) => (maps === null ? [] : findPlaces(maps, name, locale, signal)),
        enabled: maps !== null && name !== '',
        staleTime: Number.POSITIVE_INFINITY,
        retry: false,
        refetchOnWindowFocus: false,
        refetchOnReconnect: false,
    })
