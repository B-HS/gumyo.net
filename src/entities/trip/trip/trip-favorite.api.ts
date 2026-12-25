import { z } from 'zod'
import type { TripSummary } from '@entities/trip/trip/trip.type'
import { countSchema, createApiDataSchema, isoDateStringSchema } from '@shared/api/api-envelope'
import { clientFetch } from '@shared/api/client-fetch'
import { FLIGHT_DIRECTIONS, MEMBER_ROLES } from '@shared/trip/constants/trip'

const FAVORITE_TRIPS_PATH = '/api/trips/favorites'

const tripSummarySchema = z.object({
    id: z.string(),
    title: z.string(),
    eyebrow: z.string().nullable(),
    destination: z.string(),
    departureAirportCode: z.string().nullable(),
    startDate: z.string(),
    endDate: z.string(),
    customNights: z.number().nullable(),
    customDays: z.number().nullable(),
    periodNote: z.string().nullable(),
    role: z.enum(MEMBER_ROLES),
    dayCount: countSchema,
    scheduleCount: countSchema,
    bookingCount: countSchema,
    updatedAt: isoDateStringSchema,
    isFavorite: z.boolean(),
    destinations: z.array(z.object({ countryCode: z.string(), city: z.string().nullable() })),
    flights: z.array(z.object({ direction: z.enum(FLIGHT_DIRECTIONS), departCode: z.string(), arriveCode: z.string() })),
}) satisfies z.ZodType<TripSummary>

/** Body of the routes that answer with trip summaries. */
export const tripSummaryListApiSchema = createApiDataSchema(z.array(tripSummarySchema))

export const fetchFavoriteTrips = () => clientFetch(FAVORITE_TRIPS_PATH, tripSummaryListApiSchema)
