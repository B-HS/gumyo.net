'use client'

import { useQuery } from '@tanstack/react-query'
import { sessionQueryOptions } from '@entities/auth/session.query'

/** The id of the user, for the properties that hold people. `null` until the session is known. */
export const useMe = () => {
    const { data } = useQuery(sessionQueryOptions())
    return data?.user.id ?? null
}
