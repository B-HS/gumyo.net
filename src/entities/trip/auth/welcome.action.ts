'use server'

import { z } from 'zod'
import { welcomeSchema, type WelcomeInput } from '@entities/trip/auth/welcome.validate'
import { runTripAction } from '@entities/trip/trip/run-trip-action'

/** Makes the profile of a newcomer with their consent. The hub also accepts the invites that waited for them. */
export const welcomeAction = async (input: WelcomeInput) =>
    runTripAction({
        createRequest: () => ({ method: 'POST', path: '/me/welcome', body: welcomeSchema.parse(input) }),
        schema: z.object({ username: z.string().nullable() }),
    })
