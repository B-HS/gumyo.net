import { queryOptions } from '@tanstack/react-query'
import { z } from 'zod'
import { getPlaceSearchUrl } from '@shared/api/place-search-url'
import { ApiError, toNetworkError } from '@shared/api/api-error'

const FOUND_COUNT = 5
/** The service answers one request a second. */
const INTERVAL_MS = 1000
const TIMEOUT_MS = 10_000

const foundPlacesSchema = z.array(
    z
        .object({ place_id: z.number(), name: z.string().default(''), display_name: z.string(), lat: z.coerce.number(), lon: z.coerce.number() })
        .transform(({ place_id: id, name, display_name: address, lat: latitude, lon: longitude }) => ({ id, name, address, latitude, longitude })),
)

export type FoundPlace = z.infer<typeof foundPlacesSchema>[number]

const pace = { nextAt: 0 }

const waitForTurn = async () => {
    const waitMs = Math.max(pace.nextAt - Date.now(), 0)
    pace.nextAt = Date.now() + waitMs + INTERVAL_MS
    if (waitMs > 0) await new Promise((resolve) => setTimeout(resolve, waitMs))
}

const findPlaces = async (name: string, locale: string): Promise<readonly FoundPlace[]> => {
    const address = getPlaceSearchUrl()
    if (address === null) return []
    await waitForTurn()

    const url = new URL(address)
    const query = { 'q': name, 'format': 'jsonv2', 'limit': `${FOUND_COUNT}`, 'accept-language': locale }
    Object.entries(query).forEach(([key, value]) => url.searchParams.set(key, value))
    const response = await fetch(url, {
        credentials: 'omit',
        referrerPolicy: 'strict-origin-when-cross-origin',
        signal: AbortSignal.timeout(TIMEOUT_MS),
    }).catch((error: unknown) => {
        throw toNetworkError(error)
    })
    if (!response.ok) throw new ApiError('PLACE_SEARCH_REFUSED', undefined, { status: response.status })
    const { data } = foundPlacesSchema.safeParse(await response.json().catch(() => null))
    if (data === undefined) throw new ApiError('INVALID_RESPONSE')
    return data
}

/** Looks for places by name at a service outside, once for every name. Only a press of the user may start it, and never their typing. */
export const placeSearchQueryOptions = (name: string, locale: string) =>
    queryOptions({
        queryKey: ['memo', 'place-search', locale, name],
        queryFn: () => findPlaces(name, locale),
        enabled: name !== '',
        staleTime: Number.POSITIVE_INFINITY,
        gcTime: Number.POSITIVE_INFINITY,
        retry: false,
        refetchOnWindowFocus: false,
        refetchOnReconnect: false,
    })
