'use client'

import { Heart } from 'lucide-react'
import { useLocale, useTranslations } from 'next-intl'
import type { FC } from 'react'
import { useToggleTripLike, useTripLike } from '@entities/trip/trip/trip.query'
import { ReactionToggle } from '@features/reaction-toggle/reaction-toggle'
import { getPathname, Link } from '@shared/i18n/navigation'
import { createLoginHref } from '@shared/lib/login-path'
import { LOGIN_PATH } from '@shared/trip/constants/route'

export type TripLikeButtonProps = {
    tripId: string
    /** Path of the shared trip without the locale. A guest comes back to it after signing in. */
    sharePath: string
    isSignedIn: boolean
}

const FALLBACK_LIKE_COUNT = 0

export const TripLikeButton: FC<TripLikeButtonProps> = ({ tripId, sharePath, isSignedIn }) => {
    const locale = useLocale()
    const t = useTranslations()
    const { data: like } = useTripLike(tripId)
    const toggleTripLike = useToggleTripLike(tripId)

    const isLiked = like?.liked ?? false
    const cellProps = { icon: <Heart />, count: like?.count ?? FALLBACK_LIKE_COUNT, line: 'end' } as const

    if (!isSignedIn)
        return (
            <ReactionToggle
                {...cellProps}
                label={t('tripViewer.sharedSignIn')}
                href={createLoginHref(getPathname({ href: sharePath, locale }), { loginPath: LOGIN_PATH })}
                linkComponent={Link}
            />
        )

    return (
        <ReactionToggle
            {...cellProps}
            label={t('community.counts.like')}
            isActive={isLiked}
            isPending={toggleTripLike.isPending}
            onToggle={() => toggleTripLike.mutate(!isLiked)}
        />
    )
}
