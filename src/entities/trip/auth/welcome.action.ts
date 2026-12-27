'use server'

import { z } from 'zod'
import { consentSchema, type ConsentInput, welcomeSchema, type WelcomeInput } from '@entities/trip/auth/welcome.validate'
import { runTripAction } from '@entities/trip/trip/run-trip-action'

/** Makes the profile of a newcomer with their consent. The hub also accepts the invites that waited for them. */
export const welcomeAction = async (input: WelcomeInput) =>
    runTripAction({
        createRequest: () => ({ method: 'POST', path: '/me/welcome', body: welcomeSchema.parse(input) }),
        schema: z.object({ username: z.string().nullable() }),
    })

/** Records that somebody with a profile has agreed to the documents again after they changed. */
export const renewConsentAction = async (input: ConsentInput) =>
    runTripAction({
        createRequest: () => ({ method: 'PUT', path: '/me/consent', body: consentSchema.parse(input) }),
        schema: z.object({ hasAgreed: z.boolean() }),
    })
