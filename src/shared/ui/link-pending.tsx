'use client'

import { useLinkStatus } from 'next/link'
import type { FC } from 'react'

export const LinkPending: FC = () => {
    const { pending } = useLinkStatus()

    return <span data-slot='link-pending' data-nav-pending={pending || undefined} aria-hidden='true' className='hidden' />
}
