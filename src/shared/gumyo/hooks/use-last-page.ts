'use client'

import { useRouter } from 'next/navigation'
import { useEffect } from 'react'
import { clampPage } from '@shared/lib/pagination'

type LastPageOptions = { page: number; totalPages: number | undefined; getHref: (page: number) => string }

/**
 * Replaces an address whose page lies behind the end of the list with the last page, also after the last row of a page was deleted.
 * Pass `undefined` as `totalPages` while the result of an earlier address is still shown.
 * @returns whether the address is being replaced, so the empty page need not be shown
 */
export const useLastPage = ({ page, totalPages, getHref }: LastPageOptions) => {
    const router = useRouter()

    const lastPage = totalPages === undefined ? page : clampPage(page, totalPages)
    const isPastEnd = lastPage !== page
    const lastHref = isPastEnd ? getHref(lastPage) : null

    useEffect(() => {
        if (lastHref !== null) router.replace(lastHref, { scroll: false })
    }, [lastHref, router])

    return isPastEnd
}
