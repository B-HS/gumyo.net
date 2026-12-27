import 'server-only'
import { z } from 'zod'
import { redirectToLogin, redirectToWelcome } from '@entities/trip/auth/session.server'
import { tripIdSchema } from '@entities/trip/trip/trip.validate'
import { createApiDataSchema } from '@shared/api/api-envelope'
import { isApiError } from '@shared/api/api-error'
import type { ApiRequestInit } from '@shared/api/create-request-init'
import { parseApiResponse } from '@shared/api/parse-api-response'
import { runAction } from '@shared/api/run-action'
import { HTTP_STATUS } from '@shared/constants/http-status'
import { requestTripChange } from '@shared/trip/server/hub'

type TripRequest = Pick<ApiRequestInit, 'method' | 'body'> & { path: string }

type TripActionOptions<Schema extends z.ZodType> = {
    /** Checks the input and describes the request. What it throws becomes the failure of the action. */
    createRequest: () => TripRequest | Promise<TripRequest>
    schema: Schema
    /** Runs after the change was saved, for example to drop the pages that show it. */
    onSaved?: (data: z.output<Schema>) => void
}

const WELCOME_CODES: readonly string[] = ['PROFILE_REQUIRED', 'CONSENT_REQUIRED']

const leaveToWelcome = (error: unknown) => {
    if (isApiError(error) && WELCOME_CODES.includes(error.code)) return redirectToWelcome()
    throw error
}

/** Runs a Server Action that the hub carries out. The hub checks the role. A visitor who is not signed in goes to the login page, and one without a profile or a current consent to the welcome page. */
export const runTripAction = <Schema extends z.ZodType>({ createRequest, schema, onSaved }: TripActionOptions<Schema>) =>
    runAction(async () => {
        const { path, ...init } = await createRequest()
        const response = await requestTripChange(path, init)
        if (response.status === HTTP_STATUS.UNAUTHORIZED) return redirectToLogin()

        const data = await parseApiResponse(response, createApiDataSchema(schema)).catch(leaveToWelcome)
        onSaved?.(data)
        return data
    })

/** Checks the ID of a trip and returns its path in the trip API, with checked IDs of what is below it. */
export const createTripPath = (tripId: string, ...segments: string[]) =>
    ['/trips', ...[tripIdSchema.parse(tripId), ...segments].map(encodeURIComponent)].join('/')
