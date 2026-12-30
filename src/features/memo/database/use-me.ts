'use client'

import { useQuery } from '@tanstack/react-query'
import { use } from 'react'
import { sessionQueryOptions } from '@entities/auth/session.query'
import { VisitorContext } from '@features/memo/visitor/visitor-context'

/** The id of the user, for the properties that hold people. `null` until the session is known, and for visitors. */
export const useMe = () => {
    const isVisitor = use(VisitorContext)
    const { data } = useQuery({ ...sessionQueryOptions(), enabled: !isVisitor })
    return data?.user.id ?? null
}
