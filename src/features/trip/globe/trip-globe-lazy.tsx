'use client'

import dynamic from 'next/dynamic'
import type { ComponentType, FC } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import { GLOBE_VARIANT_CONFIG, type GlobeVariant } from '@features/trip/globe/globe-variant'
import { Skeleton } from '@sharpening/core/components/skeleton'
import type { TripGlobeProps } from '@features/trip/globe/trip-globe'

const createLazyGlobe = (variant: GlobeVariant) => {
    const GlobePlaceholder = () => (
        <Skeleton className={cn('w-full rounded-[var(--sp-radius-control)]', GLOBE_VARIANT_CONFIG[variant].heightClassName)} />
    )
    return dynamic(() => import('@features/trip/globe/trip-globe').then((module) => module.TripGlobe), { ssr: false, loading: GlobePlaceholder })
}

const LAZY_GLOBE_BY_VARIANT = {
    hero: createLazyGlobe('hero'),
    panel: createLazyGlobe('panel'),
    mini: createLazyGlobe('mini'),
} as const satisfies Record<GlobeVariant, ComponentType<TripGlobeProps>>

export const TripGlobeLazy: FC<TripGlobeProps> = ({ variant = 'hero', ...props }) => {
    const LazyGlobe = LAZY_GLOBE_BY_VARIANT[variant]
    return <LazyGlobe variant={variant} {...props} />
}
