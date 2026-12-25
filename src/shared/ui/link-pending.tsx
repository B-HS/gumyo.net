'use client'

import { useLinkStatus } from 'next/link'
import type { FC } from 'react'
import { cn } from '@sharpening/core/lib/cn'

export type LinkPendingProps = { className?: string }

export const LinkPending: FC<LinkPendingProps> = ({ className }) => {
    const { pending } = useLinkStatus()

    return <span data-slot='link-pending' data-nav-pending={pending || undefined} aria-hidden='true' className={cn('hidden', className)} />
}
