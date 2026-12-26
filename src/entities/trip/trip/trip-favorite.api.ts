import { tripSummaryListSchema } from '@entities/trip/trip/trip.schema'
import { createApiDataSchema } from '@shared/api/api-envelope'
import { clientFetch } from '@shared/api/client-fetch'

const FAVORITE_TRIPS_PATH = '/api/trips/favorites'

export const fetchFavoriteTrips = () => clientFetch(FAVORITE_TRIPS_PATH, createApiDataSchema(tripSummaryListSchema))
