'use client'

import { useTransition } from 'react'
import type { Locale } from '@shared/i18n/locale'
import { usePathname, useRouter } from '@shared/i18n/navigation'

const readSearchQuery = () => {
    const searchParams = new URLSearchParams(window.location.search)
    return Object.fromEntries([...searchParams.keys()].map((name) => [name, searchParams.getAll(name)]))
}

export const useSwitchLocale = () => {
    const [isPending, startTransition] = useTransition()

    const router = useRouter()
    const pathname = usePathname()

    const switchLocale = (locale: Locale) => startTransition(() => router.replace({ pathname, query: readSearchQuery() }, { locale }))

    return { isPending, switchLocale }
}
