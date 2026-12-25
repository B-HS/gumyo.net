'use client'

import { useQueryClient } from '@tanstack/react-query'
import { useRouter } from 'next/navigation'
import { createLoginHref } from '@shared/lib/login-path'
import { QUERY_KEY } from '@shared/query/query-key'

/** Sends a visitor whose login has ended to the login page, which returns to the address that was open. */
export const useGoToLogin = () => {
    const router = useRouter()
    const queryClient = useQueryClient()

    return () => {
        const { pathname, search } = window.location
        void queryClient.invalidateQueries({ queryKey: QUERY_KEY.AUTH.SESSION })
        router.replace(createLoginHref(`${pathname}${search}`))
    }
}
