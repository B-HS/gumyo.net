'use client'

import { useRouter } from 'next/navigation'
import { useTransition } from 'react'

export const useSearchNavigation = () => {
    const [isPending, startTransition] = useTransition()

    const router = useRouter()

    const navigate = (href: string) => startTransition(() => router.push(href, { scroll: false }))

    return { isPending, navigate }
}
