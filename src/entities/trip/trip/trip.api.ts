import { tripDetailSchema, tripLikeSchema, tripMembersSchema, tripSummaryListSchema } from '@entities/trip/trip/trip.schema'
import { createApiDataSchema } from '@shared/api/api-envelope'
import { clientFetch } from '@shared/api/client-fetch'

const TRIPS_PATH = '/api/trips'

const createTripPath = (tripId: string) => `${TRIPS_PATH}/${encodeURIComponent(tripId)}`

export const fetchTripList = async () => clientFetch(TRIPS_PATH, createApiDataSchema(tripSummaryListSchema))

export const fetchTripDetail = async (tripId: string) => clientFetch(createTripPath(tripId), createApiDataSchema(tripDetailSchema))

export const fetchTripMembers = async (tripId: string) => clientFetch(`${createTripPath(tripId)}/members`, createApiDataSchema(tripMembersSchema))

export const fetchTripLike = async (tripId: string) => clientFetch(`${createTripPath(tripId)}/like`, createApiDataSchema(tripLikeSchema))
