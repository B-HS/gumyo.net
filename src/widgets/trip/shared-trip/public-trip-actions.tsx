'use client'

import { Copy } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import type { PublicTrip } from '@entities/trip/trip/trip.type'
import { PostAuthor } from '@features/trip/post-author/post-author'
import { copyText } from '@shared/lib/copy-text'
import { BarButton } from '@shared/ui/bar-button'
import { TripLikeButton, type TripLikeButtonProps } from '@widgets/trip/shared-trip/trip-like-button'

export type PublicTripActionsProps = Pick<TripLikeButtonProps, 'sharePath' | 'isSignedIn'> & {
    trip: Pick<PublicTrip, 'id' | 'owner'>
    /** Complete address of the trip in the current language, without the query of the screen. */
    shareUrl: string
}

/**
 * Row above a shared trip with its owner, the like and the copy of the address.
 * Call `prefetchTripLike` in the page, so that the count comes from the server.
 */
export const PublicTripActions: FC<PublicTripActionsProps> = ({ trip, sharePath, shareUrl, isSignedIn }) => {
    const t = useTranslations()

    const handleCopy = () => copyText(shareUrl, { success: t('tripEditor.share.copySuccess'), error: t('tripEditor.share.copyFailed') })

    return (
        <div className='flex h-9 min-w-0 items-stretch border-b border-border bg-card'>
            <div className='flex min-w-0 items-center border-e border-border px-3.5 text-xs text-muted-foreground'>
                <PostAuthor author={trip.owner} />
            </div>
            <TripLikeButton tripId={trip.id} sharePath={sharePath} isSignedIn={isSignedIn} />
            <BarButton icon={<Copy />} label={t('tripViewer.copyShareLink')} line='end' onClick={handleCopy} />
        </div>
    )
}
